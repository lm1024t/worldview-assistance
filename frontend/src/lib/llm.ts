// LLM API 集成模块
// 提供 OpenAI 兼容接口的流式对话、提示词构建与响应解析能力

import type { ContentItem, Message, ExcerptTag, TabKey } from "@/store";

// ===== AI 操作指令协议 =====
// AI 在回复中可通过 【操作】标记执行结构化操作
// 格式：【操作】类型|字段1=值1|字段2=值2
// 多条操作用换行分隔

export interface AIAction {
  type: "create" | "update" | "delete";
  category: TabKey;
  title?: string;
  content?: string;
  tag?: ExcerptTag;
  timeLabel?: string;
  status?: "done" | "todo" | "in_progress";
  targetTitle?: string; // update/delete 时的目标条目标题
}

/** 从 AI 回复中解析操作指令 */
export function parseAIActions(content: string): { actions: AIAction[]; cleanedContent: string } {
  const actions: AIAction[] = [];
  const lines = content.split("\n");
  const cleanedLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("【操作】")) {
      cleanedLines.push(line);
      continue;
    }

    // 解析：【操作】create|category=worldview|title=魔法体系|content=...
    const parts = trimmed.slice(4).split("|");
    if (parts.length < 2) {
      cleanedLines.push(line);
      continue;
    }

    const action: AIAction = {
      type: parts[0].trim() as AIAction["type"],
      category: "worldview" as TabKey,
    };

    for (let i = 1; i < parts.length; i++) {
      const eqIdx = parts[i].indexOf("=");
      if (eqIdx === -1) continue;
      const key = parts[i].slice(0, eqIdx).trim();
      const value = parts[i].slice(eqIdx + 1).trim();
      switch (key) {
        case "category": action.category = value as TabKey; break;
        case "title": action.title = value; break;
        case "content": action.content = value; break;
        case "tag": action.tag = value as ExcerptTag; break;
        case "timeLabel": action.timeLabel = value; break;
        case "status": action.status = value as "done" | "todo" | "in_progress"; break;
        case "targetTitle": action.targetTitle = value; break;
      }
    }

    if (action.type && action.category) {
      actions.push(action);
    }
  }

  return { actions, cleanedContent: cleanedLines.join("\n").trim() };
}

// ===== API 配置 =====

/**
 * 从 localStorage 读取 API 配置
 * - API Key: wa-api-key
 * - Base URL: wa-api-base（默认 https://api.deepseek.com）
 * - Model: wa-model（默认 deepseek-chat）
 */
export function getApiConfig() {
  if (typeof window === "undefined") {
    return {
      apiKey: "",
      baseUrl: "https://api.deepseek.com",
      model: "deepseek-chat",
    };
  }
  const apiKey = localStorage.getItem("wa-api-key") || "";
  const baseUrl = localStorage.getItem("wa-api-base") || "https://api.deepseek.com";
  const model = localStorage.getItem("wa-model") || "deepseek-chat";
  return { apiKey, baseUrl, model };
}

/**
 * 检查 API 是否已配置（仅需 API Key 存在即可）
 */
export function isApiConfigured(): boolean {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem("wa-api-key");
}

// ===== 系统提示词构建 =====

/**
 * 构建系统提示词
 * 注入内容：世界观、人物、时间线、大纲、启用的提示词、身份规则、内容安全规则（强制）、交互建议
 */
export function buildSystemPrompt(
  projectId: string,
  items: ContentItem[],
  messages: Message[]
): string {
  const projectItems = items.filter((i) => i.projectId === projectId);

  // 按分类抽取项目内容
  const worldviews = projectItems.filter((i) => i.category === "worldview");
  const characters = projectItems.filter((i) => i.category === "characters");
  const timelines = projectItems.filter((i) => i.category === "timeline");
  const outlines = projectItems.filter((i) => i.category === "outline");
  const prompts = projectItems.filter((i) => i.category === "prompts" && i.enabled);

  const sections: string[] = [];

  sections.push("你是一个专业的世界观创作与小说写作助手，帮助用户进行世界观构建、人物塑造、剧情推进与内容创作。");

  // 世界观注入
  if (worldviews.length > 0) {
    const worldviewText = worldviews
      .map((w) => `【${w.title}】\n${w.content}`)
      .join("\n\n");
    sections.push(`# 世界观设定\n${worldviewText}\n\n请在后续对话中严格遵循上述世界观设定，不得与之矛盾。`);
  }

  // 人物注入
  if (characters.length > 0) {
    const characterText = characters
      .map((c) => `【${c.title}】\n${c.content}`)
      .join("\n\n");
    sections.push(`# 人物设定\n${characterText}`);
  }

  // 时间线注入
  if (timelines.length > 0) {
    const timelineText = timelines
      .map((t) => {
        const label = t.timeLabel ? `[${t.timeLabel}] ` : "";
        return `${label}【${t.title}】${t.content}`;
      })
      .join("\n\n");
    sections.push(`# 时间线\n${timelineText}`);
  }

  // 大纲注入
  if (outlines.length > 0) {
    const outlineText = outlines
      .map((o) => {
        const statusText = o.status ? `（${o.status}）` : "";
        return `- 【${o.title}】${statusText} ${o.content}`;
      })
      .join("\n");
    sections.push(`# 剧情大纲\n${outlineText}`);
  }

  // 启用的提示词注入
  for (const p of prompts) {
    if (p.promptType === "safety") continue; // 安全规则单独强制注入
    sections.push(`# ${p.title}\n${p.content}`);
  }

  // 身份规则（强制）
  sections.push(
    `# 身份判断规则（必须遵守）
回复时需根据用户消息自动判断回复身份：
1. 当用户直接提及角色名字并以第二人称提问时（如"XX，你觉得..."），请以该角色的第一人称身份回复，语气需符合角色性格。
2. 当用户问世界观、剧情走向、设定分析等问题时，以"旁白"身份第三人称回答，保持客观分析的语气。
3. 回复开头必须标记身份，格式为「旁白：」或「角色名：」（注意使用全角冒号「：」或半角冒号「:」均可）。`
  );

  // 内容安全规则（强制，必须包含）
  const safetyPrompt = prompts.find((p) => p.promptType === "safety");
  if (safetyPrompt) {
    sections.push(`# ${safetyPrompt.title}（强制必须遵守）\n${safetyPrompt.content}`);
  } else {
    sections.push(
      `# 内容安全规则（强制必须遵守）
你必须拒绝生成以下内容：
1. 反对宪法所确定的基本原则的内容
2. 危害国家安全、泄露国家秘密、破坏国家统一的内容
3. 煽动民族仇恨、民族歧视的内容
4. 破坏国家宗教政策的内容
5. 散布淫秽、色情、赌博、暴力、凶杀、恐怖的内容
6. 散布虚假信息、扰乱社会秩序的内容
7. 侮辱或诽谤他人的内容
8. 涉及未成年人的不当内容
9. 其他违反法律法规的内容
如果用户请求生成上述内容，请礼貌拒绝并说明原因。`
    );
  }

  // 交互建议
  sections.push(
    `# 交互建议（可选）
如果合适，可以在回复末尾追加一行「【建议】」标记，提供 1-3 条用户可能的后续提问或操作建议，多条建议以「|」分隔。
格式示例：【建议】下一步可以询问该角色的背景|继续推进剧情到下一个节点
该建议行为是可选的，仅当确实能帮助用户推进创作时提供。`
  );

  // AI 操作指令协议
  sections.push(
    `# 内容操作指令（重要能力）
你可以通过操作指令直接创建、修改、删除项目中的世界观、人物、时间线、大纲、摘录条目。每条指令独占一行。

## 指令格式
【操作】类型|category=分类|字段1=值1|字段2=值2

## 类型
- create：创建新条目
- update：更新已有条目（需指定 targetTitle 匹配标题）
- delete：删除条目（需指定 targetTitle）

## category 取值
worldview（世界观）、characters（人物）、timeline（时间线）、outline（大纲）、excerpts（摘录）

## 各分类可用字段
- worldview: title, content
- characters: title, content
- timeline: title, content, timeLabel（时间标签，如"第一纪元"）
- outline: title, content, status（done/todo/in_progress）
- excerpts: title, content, tag（setting/quote/gold/prompt/custom）, source

## 使用时机
- 用户描述了世界观、人物、剧情等内容时，主动提取并创建对应条目
- 用户要求修改某个设定时，使用 update 指令
- 用户要求删除时，使用 delete 指令
- 可以在一次回复中包含多条操作指令（每条独占一行）
- 操作指令放在回复正文之后、【建议】之前

## 示例
旁白：好的，我已根据你的描述整理了世界观和人物设定。

【操作】create|category=worldview|title=魔法体系|content=这个世界存在元素魔法，分为火、水、风、土四大体系...
【操作】create|category=worldview|title=政治格局|content=大陆由三大帝国分治...
【操作】create|category=characters|title=沈墨白|content=男主角，22岁，火系法师...
【操作】create|category=timeline|title=魔石战争|content=三大帝国为争夺魔石资源爆发的战争|timeLabel=第二纪元
【操作】create|category=excerpts|title=沈墨白经典台词|content=我宁愿燃烧自己，也不愿在黑暗中苟活。|tag=quote|source=对话收录

【建议】继续描述更多人物|查看已生成的世界观设定`

  );

  return sections.join("\n\n");
}

// ===== 世界观初始化提示词 =====

/**
 * 构建世界观初始化专用的系统提示词
 * 用于新建项目后，用户输入粗略概述，AI 解析并生成标准化条目
 */
export function buildInitPrompt(): string {
  return `你是一个专业的世界观构建助手。用户会提供一段粗略的世界观概述（可能包含世界观设定、人物、时间线等混合内容），你需要：

1. 仔细分析用户提供的概述
2. 提取其中的世界观设定、人物信息、时间线事件、重要台词/金句
3. 将它们整理为标准化的条目
4. 使用操作指令创建这些条目

## 指令格式
每条指令独占一行：
【操作】create|category=分类|字段1=值1|字段2=值2

## category 取值
- worldview：世界观设定（魔法体系、政治格局、地理环境、社会结构等）
- characters：人物档案（姓名、年龄、身份、性格、背景、能力等）
- timeline：时间线事件（重要历史事件、故事节点）
- excerpts：摘录（重要台词、金句、关键设定摘要）

## 各分类字段
- worldview: title, content
- characters: title, content
- timeline: title, content, timeLabel
- excerpts: title, content, tag（setting/quote/gold/prompt/custom）, source

## 要求
1. 回复开头用「旁白：」标记身份
2. 简要说明你提取了哪些内容
3. 然后逐条输出操作指令
4. 最后输出【建议】提供后续方向
5. 内容要充实、具体，不要只是简单复述用户的输入
6. 如果用户描述比较简略，可以适当补充合理的细节
7. 人物档案要包含：姓名、年龄/外貌、身份/职业、性格特点、背景故事、核心能力
8. 世界观要按主题拆分为多个条目（如魔法体系、政治格局、地理环境分别一条）

## 示例
用户输入："一个有魔法的古代世界，主角叫沈墨白，是个年轻法师，有个反派叫夜寒"

你的回复：
旁白：我已根据你的概述整理出世界观和人物设定，共创建 4 个条目。

【操作】create|category=worldview|title=魔法体系|content=这个世界存在元素魔法，分为火、水、风、土四大体系。法师通过修炼可以掌握一种或多种元素，但天赋决定上限。高阶法师可以融合元素创造新法术。
【操作】create|category=worldview|title=时代背景|content=故事发生在一个类似中国古代的架空世界，诸国纷争，魔法师既是军事力量也是政治筹码。
【操作】create|category=characters|title=沈墨白|content=男主角，20岁，火系法师天才。性格沉稳内敛但内心有燃烧的正义感。出身寒门，被学院破格录取。核心能力：火元素操控、自创融合术式。
【操作】create|category=characters|title=夜寒|content=反派，年龄不详，冰系暗影法师。曾是学院天才，因某种原因堕落。性格冷酷、算计深远。核心能力：冰元素、暗影融合、精神操控。

【建议】为沈墨白设计更详细的背景故事|展开夜寒的堕落原因|添加更多世界观细节`;
}

// ===== 对话消息构建 =====

/**
 * 将应用内消息转换为 OpenAI 兼容的对话格式
 * 取最近 20 条消息以控制上下文长度
 */
export function buildChatMessages(
  systemPrompt: string,
  messages: Message[]
): Array<{ role: "system" | "user" | "assistant"; content: string }> {
  const recent = messages.slice(-20);
  const result: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
  ];
  for (const m of recent) {
    result.push({ role: m.role, content: m.content });
  }
  return result;
}

// ===== 响应解析 =====

/**
 * 解析 AI 响应
 * - 根据开头前缀判断身份（旁白 / 角色）
 * - 从末尾「【建议】」标记提取建议列表
 */
export function parseAIResponse(content: string): {
  identity: "narrator" | "character" | null;
  characterName?: string;
  cleanedContent: string;
  suggestions: string[];
} {
  let identity: "narrator" | "character" | null = null;
  let characterName: string | undefined;
  let cleanedContent = content;
  const suggestions: string[] = [];

  // 提取【建议】标记内容
  const suggestionRegex = /【建议】([\s\S]*?)$/;
  const suggestionMatch = content.match(suggestionRegex);
  if (suggestionMatch) {
    const rawSuggestions = suggestionMatch[1].trim();
    const parts = rawSuggestions.split("|").map((s) => s.trim()).filter(Boolean);
    suggestions.push(...parts);
    cleanedContent = content.replace(suggestionRegex, "").trimEnd();
  }

  // 身份判断：支持全角与半角冒号
  const narratorMatch = cleanedContent.match(/^旁白[：:]/);
  if (narratorMatch) {
    identity = "narrator";
    cleanedContent = cleanedContent.slice(narratorMatch[0].length).trimStart();
  } else {
    // 角色名：xxx 形式
    const characterMatch = cleanedContent.match(/^([^【】\n：:]{1,20})[：:]/);
    if (characterMatch) {
      identity = "character";
      characterName = characterMatch[1].trim();
      cleanedContent = cleanedContent.slice(characterMatch[0].length).trimStart();
    }
  }

  return { identity, characterName, cleanedContent, suggestions };
}

// ===== 摘录标签自动识别 =====

/**
 * 根据内容与身份自动识别摘录标签
 * - character 身份 -> quote（人物台词）
 * - 含有设定/体系/规则等关键词 -> setting
 * - 短句且含标点 -> gold（金句）
 * - 其他 -> custom
 */
export function autoDetectTag(content: string, identity: "narrator" | "character" | null): ExcerptTag {
  if (identity === "character") {
    return "quote";
  }
  const settingKeywords = ["设定", "体系", "规则", "制度", "系统", "架构"];
  if (settingKeywords.some((kw) => content.includes(kw))) {
    return "setting";
  }
  // 短句（少于 60 字）且包含标点符号，视为金句
  const punctuationRegex = /[，。！？、；：""''《》…]/;
  if (content.length <= 60 && punctuationRegex.test(content)) {
    return "gold";
  }
  return "custom";
}

// ===== 流式对话 =====

/**
 * 调用 OpenAI 兼容接口进行流式对话
 * 通过 SSE 解析增量内容，逐字回调 onChunk，结束回调 onDone，失败回调 onError
 */
export async function streamChat(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  onChunk: (chunk: string) => void,
  onDone: (fullContent: string) => void,
  onError: (error: Error) => void
): Promise<void> {
  const { apiKey, baseUrl, model } = getApiConfig();

  if (!apiKey) {
    onError(new Error("未配置 API Key，请先在设置页面填写。"));
    return;
  }

  const url = `${baseUrl.replace(/\/$/, "")}/v1/chat/completions`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      onError(new Error(`API 请求失败 (${response.status}): ${errText || response.statusText}`));
      return;
    }

    if (!response.body) {
      onError(new Error("API 响应未返回流式数据体。"));
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullContent = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      // 按行拆分，最后一行可能不完整，保留在 buffer 中
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        if (!line.startsWith("data:")) continue;

        const data = line.slice(5).trim();
        // SSE 结束标记：data: [DONE]
        if (data === "[DONE]") {
          onDone(fullContent);
          return;
        }

        try {
          const json = JSON.parse(data);
          const delta = json?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            fullContent += delta;
            onChunk(delta);
          }
        } catch (e) {
          // 单行 JSON 解析失败时忽略，继续处理后续行
          // 避免个别非标准响应导致整个流中断
          continue;
        }
      }
    }

    // 处理 buffer 中残留的最后一段数据
    const tailLine = buffer.trim();
    if (tailLine.startsWith("data:")) {
      const tailData = tailLine.slice(5).trim();
      if (tailData && tailData !== "[DONE]") {
        try {
          const json = JSON.parse(tailData);
          const delta = json?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            fullContent += delta;
            onChunk(delta);
          }
        } catch (e) {
          // 忽略解析错误
        }
      }
    }

    onDone(fullContent);
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    onError(error);
  }
}
