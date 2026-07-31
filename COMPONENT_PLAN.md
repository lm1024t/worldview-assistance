# WorldviewAssistance · React 组件拆分方案

> 版本：v0.1
> 日期：2026-07-28
> 配套：SPEC.md v0.2、`design_reference/worldview-assistance/` 设计稿

---

## 一、设计稿到 React 的映射

| 设计稿 HTML | Next.js 路由 | 页面组件 |
|---|---|---|
| `onboarding.html` | `/onboarding` | `<OnboardingPage />` |
| `login.html` | `/login` | `<LoginPage />` |
| `settings.html` | `/settings` | `<SettingsPage />` |
| `workspace-chat.html` | `/workspace/[projectId]` | `<WorkspacePage view="chat" />` |
| `workspace-draft.html` | `/workspace/[projectId]?view=split` | `<WorkspacePage view="split" \| "draft" \| "chat" />` |

> 工作台两个 HTML 在 React 中合并为**一个页面组件 + 视图模式切换**，对应设计稿顶栏的「对话 / 分屏 / 写作」三态 tab。

---

## 二、目录结构

```
src/
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # 根 layout（注入 ThemeProvider、DbProvider）
│   ├── globals.css                   # wa-theme.css 转译为 Tailwind v4 + CSS vars
│   ├── page.tsx                      # 重定向到 /onboarding 或 /workspace
│   ├── onboarding/page.tsx
│   ├── login/page.tsx
│   ├── settings/page.tsx
│   └── workspace/
│       └── [projectId]/
│           ├── layout.tsx            # 工作台 shell（项目栏 + 顶栏 + 子区域）
│           └── page.tsx              # 根据 ?view= 切换 ChatOnly / Split / DraftOnly
│
├── components/
│   ├── ui/                           # 基础组件（与业务解耦）
│   │   ├── Button.tsx
│   │   ├── IconButton.tsx
│   │   ├── Input.tsx
│   │   ├── Textarea.tsx
│   │   ├── Switch.tsx
│   │   ├── Checkbox.tsx
│   │   ├── Badge.tsx
│   │   ├── Alert.tsx
│   │   ├── Card.tsx                  # glass-card / solid-card 两种 variant
│   │   ├── Modal.tsx
│   │   ├── Dropdown.tsx
│   │   ├── Tooltip.tsx
│   │   ├── EmptyState.tsx
│   │   └── ScrollArea.tsx
│   │
│   ├── icons/                        # wa-icons.svg → React 组件
│   │   ├── Icon.tsx                  # 通用 <Icon name="bot" />
│   │   └── index.ts                  # 命名导出：Bot, Users, Globe, Clock, ...
│   │
│   ├── shell/
│   │   ├── ThemeToggle.tsx           # data-theme-toggle 按钮
│   │   ├── BrandLogotype.tsx
│   │   ├── TopBar.tsx                # 通用顶栏（onboarding/login/settings 用）
│   │   ├── WorkspaceTopBar.tsx       # 工作台单顶栏（项目名 + 模式 + 视图 tab + 操作）
│   │   ├── ProjectSidebar.tsx        # 左侧项目栏
│   │   ├── ResizeHandle.tsx          # 拖拽分隔条
│   │   └── ViewSwitch.tsx            # 对话/分屏/写作 三态 tab
│   │
│   ├── chat/
│   │   ├── ChatArea.tsx              # 对话列容器（顶栏 + 消息 + 输入）
│   │   ├── MessageList.tsx
│   │   ├── MessageBubble.tsx         # user / ai-narrator / ai-character 三种
│   │   ├── MessageLabel.tsx
│   │   ├── TypingDots.tsx            # 流式"正在输入"指示器
│   │   ├── StreamingCursor.tsx       # 流式光标
│   │   ├── SuggestionBubble.tsx      # 引导建议气泡（带快捷按钮）
│   │   ├── ModeSwitcher.tsx          # 旁白模式 / 角色模式 + 角色下拉
│   │   ├── CharacterDropdown.tsx
│   │   └── ChatInput.tsx             # 输入框 + 自适应高度 + 发送
│   │
│   ├── draft/
│   │   ├── DraftEditor.tsx           # 试写作列容器
│   │   ├── ChapterSelector.tsx       # 章节选择器
│   │   ├── ChapterBar.tsx            # 章节标题条
│   │   ├── DraftContent.tsx          # contenteditable 编辑区
│   │   ├── DraftFooter.tsx           # 字数统计 + 操作按钮
│   │   └── DraftAssistant.tsx        # AI 写作助手浮动气泡
│   │
│   ├── panel/
│   │   ├── PanelSection.tsx          # 通用面板分区（header + body）
│   │   ├── WorldviewPanel.tsx        # 世界观
│   │   ├── CharactersPanel.tsx       # 人物
│   │   ├── CharacterCard.tsx
│   │   ├── ExcerptsPanel.tsx         # 摘录
│   │   ├── ExcerptItem.tsx
│   │   ├── TimelinePanel.tsx         # 时间线
│   │   ├── TimelineItem.tsx
│   │   ├── OutlinePanel.tsx          # 大纲
│   │   ├── OutlineItem.tsx
│   │   └── OutlineProgress.tsx
│   │
│   ├── settings/
│   │   ├── SettingsNav.tsx           # 左侧 sticky 导航
│   │   ├── LlmApiSection.tsx
│   │   ├── SearchApiSection.tsx
│   │   ├── ImageApiSection.tsx
│   │   ├── DataExportSection.tsx
│   │   ├── ModelListItem.tsx
│   │   └── ConnectionTester.tsx
│   │
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── PasswordWarningBanner.tsx
│   │
│   └── onboarding/
│       └── CacheWarning.tsx
│
├── hooks/
│   ├── useTheme.ts                   # 浅/深色切换，封装 localStorage
│   ├── useResize.ts                  # 分栏拖拽，封装 mousedown/move/up
│   ├── useAutoResizeTextarea.ts      # 输入框自适应高度
│   ├── useStreamingChat.ts           # 流式 SSE 解析
│   ├── useWordCount.ts               # 试写作字数统计
│   ├── useIndexedDB.ts               # 通用 IndexedDB 读写
│   ├── useLocalStorage.ts
│   └── useClickOutside.ts            # 关闭角色下拉等
│
├── store/                            # Zustand 全局状态
│   ├── authStore.ts                  # 当前本地账户
│   ├── projectStore.ts               # 项目列表 + 当前激活项目
│   ├── chatStore.ts                  # 对话消息 + 模式（旁白/角色）
│   ├── draftStore.ts                 # 试写作稿件 + 章节列表
│   ├── panelStore.ts                 # 世界观/人物/时间线/大纲/摘录
│   ├── settingsStore.ts              # API 配置 + 主题 + 偏好
│   └── viewStore.ts                  # 工作台视图模式（chat/split/draft）
│
├── lib/
│   ├── db/
│   │   ├── schema.ts                 # IndexedDB schema 定义
│   │   ├── projects.ts               # 项目 CRUD
│   │   ├── worldviews.ts
│   │   ├── characters.ts
│   │   ├── conversations.ts
│   │   ├── timelines.ts
│   │   ├── outlines.ts
│   │   ├── excerpts.ts
│   │   ├── drafts.ts
│   │   └── images.ts
│   │
│   ├── api/
│   │   ├── llmClient.ts              # OpenAI 兼容协议客户端
│   │   ├── streamParser.ts           # SSE 流解析（fetch + ReadableStream）
│   │   ├── searchClient.ts           # 搜索 API
│   │   └── imageClient.ts            # 图片生成 API
│   │
│   ├── crypto/
│   │   ├── aesGcm.ts                 # AES-GCM 加解密
│   │   ├── keyDerivation.ts          # 由密码派生密钥（PBKDF2）
│   │   └── passwordHash.ts           # 密码哈希（本地账户）
│   │
│   ├── prompt/
│   │   ├── contextBuilder.ts         # 上下文拼接（世界观+人物+时间线+大纲+历史）
│   │   ├── summarizer.ts             # 超长对话摘要压缩
│   │   └── templates.ts              # system prompt 模板（旁白/角色/试写作）
│   │
│   ├── export/
│   │   ├── jsonExporter.ts           # 完整 JSON 备份
│   │   └── markdownExporter.ts       # 可读 Markdown 版本
│   │
│   └── utils/
│       ├── cn.ts                     # classnames 合并
│       ├── id.ts                     # uuid 生成
│       └── format.ts                 # 时间/字数格式化
│
└── types/
    ├── api.ts                        # LLM/搜索/图片 API 类型
    ├── db.ts                         # IndexedDB 各表类型
    ├── chat.ts                       # 消息、模式、流式状态
    ├── draft.ts                      # 章节、稿件
    └── settings.ts                   # API 配置类型
```

---

## 三、工作台页面组件层级

```
<WorkspacePage>                              # app/workspace/[projectId]/page.tsx
└── <WorkspaceLayout>                        # app/workspace/[projectId]/layout.tsx
    ├── <ProjectSidebar />                   # 左侧项目栏
    ├── <ResizeHandle />
    ├── {view === 'split' || view === 'draft' ? (
    │     <>
    │       <DraftEditor>                    # 试写作列
    │         <WorkspaceTopBar />            # 顶栏（含 ViewSwitch）
    │         <ChapterSelector />
    │         <ChapterBar />
    │         <DraftContent />
    │         <DraftAssistant />             # AI 浮动建议
    │         <DraftFooter />
    │       </DraftEditor>
    │       <ResizeHandle />
    │     </>
    │   ) : null}
    │
    ├── {view === 'split' || view === 'chat' ? (
    │     <ChatArea>                         # 对话列
    │       <WorkspaceTopBar />              # 顶栏（含 ModeSwitcher）
    │       <MessageList>
    │         <MessageBubble role="user" />
    │         <MessageBubble role="narrator" />
    │         <MessageBubble role="character" />
    │         <TypingDots />                 # 流式输入中
    │         <SuggestionBubble />           # 引导建议
    │       </MessageList>
    │       <ChatInput />
    │     </ChatArea>
    │   ) : null}
    │
    ├── <ResizeHandle />
    ├── <PanelColumn1>                       # 世界观 + 人物 + 摘录
    │   ├── <WorldviewPanel />
    │   ├── <CharactersPanel>
    │   │   └── <CharacterCard /> × N
    │   └── <ExcerptsPanel>
    │       └── <ExcerptItem /> × N
    │
    ├── <ResizeHandle />
    └── <PanelColumn2>                       # 时间线 + 大纲
        ├── <TimelinePanel>
        │   └── <TimelineItem /> × N
        └── <OutlinePanel>
            ├── <OutlineProgress />
            └── <OutlineItem /> × N
```

### 视图模式切换逻辑

```ts
// store/viewStore.ts
type ViewMode = 'chat' | 'split' | 'draft';
// chat:   隐藏 DraftEditor，ChatArea 占满左侧 60%
// split:  DraftEditor 30% + ChatArea 30%（默认）
// draft:  隐藏 ChatArea，DraftEditor 占满左侧 60%
// 三种模式下右侧 25% + 15% 面板始终保持
```

URL 同步：`?view=split` → `viewStore.setView('split')`，刷新页面时从 URL 恢复。

---

## 四、共享资源的迁移

### 4.1 `wa-theme.css` → `globals.css` + Tailwind v4

| 原 CSS | 迁移目标 |
|---|---|
| `:root` 设计 token（`--wa-primary-*`、`--wa-neutral-*`） | `@theme` 块，Tailwind v4 原生支持 CSS 变量 |
| `.dark` 覆盖 | `@media (prefers-color-scheme: dark)` + `[data-theme="dark"]` 选择器 |
| 基础排版类（`.text-sm`、`.font-medium`） | 用 Tailwind 原生类替代 |
| `.glass-card` / `.solid-card` | `@layer components` 中保留为组件类 |
| `.btn` / `.input` / `.icon-btn` | 转为 React 组件 `<Button>` `<Input>` `<IconButton>` |
| `.wa-msg-bubble`、`.wa-tl-item` 等业务类 | 跟随对应业务组件迁移到组件 CSS Module 或 Tailwind 类 |

### 4.2 `wa-icons.svg` → `<Icon>` 组件

```tsx
// components/icons/Icon.tsx
const ICONS = {
  bot: <path d="..." />,
  users: <path d="..." />,
  // ...43 个图标
};

export function Icon({ name, size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth={2}
         strokeLinecap="round" strokeLinejoin="round" className={className}>
      {ICONS[name]}
    </svg>
  );
}
```

> 推荐改用 `lucide-react`（设计稿原始来源），仅保留自定义图标（如 `W` logo）。

### 4.3 `wa-app.js` → Hooks 拆分

| 原 JS 功能 | React 实现 |
|---|---|
| 主题切换 | `useTheme()` hook + `<ThemeToggle>` 组件 |
| Resize 拖拽 | `useResize()` hook + `<ResizeHandle>` 组件 |
| 模式切换 | `chatStore` 直接修改 |
| 视图 tab 切换 | `viewStore` + URL 同步 |
| 字符计数 | `useWordCount()` hook |
| 流式光标 demo | 内嵌于 `<MessageBubble streaming>` |
| 外部点击关闭 | `useClickOutside()` hook |

---

## 五、状态管理设计

### 5.1 Zustand Store 划分

```ts
// store/authStore.ts
interface AuthState {
  user: LocalUser | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

// store/projectStore.ts
interface ProjectState {
  projects: Project[];
  currentProjectId: string | null;
  createProject: (name: string) => Promise<Project>;
  switchProject: (id: string) => void;
  deleteProject: (id: string) => Promise<void>;
}

// store/chatStore.ts
interface ChatState {
  messages: Message[];
  mode: 'narrator' | 'character';
  activeCharacterId: string | null;
  isStreaming: boolean;
  sendMessage: (content: string) => Promise<void>;
  setMode: (mode: 'narrator' | 'character') => void;
  setActiveCharacter: (id: string) => void;
  abortStream: () => void;
}

// store/viewStore.ts
interface ViewState {
  view: 'chat' | 'split' | 'draft';
  setView: (v: ViewMode) => void;
  syncToUrl: () => void;
}

// store/settingsStore.ts
interface SettingsState {
  llmConfigs: LlmConfig[];          // 多模型
  activeLlmId: string | null;
  searchConfig: SearchConfig | null;
  imageConfig: ImageConfig | null;
  theme: 'light' | 'dark';
  setLlmConfig: (cfg: LlmConfig) => Promise<void>;
  testConnection: (cfg: LlmConfig) => Promise<boolean>;
}
```

### 5.2 数据流

```
用户输入 → ChatInput
  → chatStore.sendMessage(content)
    → contextBuilder.build({ worldview, characters, timeline, outline, history })
    → llmClient.streamChat(prompt, onToken)
    → 流式更新 chatStore.messages 末条
    → 完成后 persist 到 IndexedDB (conversations 表)
    → 若 AI 建议摘录 → excerptsPanel.addSuggestion()
```

---

## 六、关键实现细节

### 6.1 流式 SSE 解析

```ts
// lib/api/streamParser.ts
export async function* parseSSE(response: Response): AsyncGenerator<string> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        if (data === '[DONE]') return;
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch { /* ignore malformed */ }
      }
    }
  }
}

// hooks/useStreamingChat.ts
function useStreamingChat() {
  const abortRef = useRef<AbortController | null>(null);
  const sendMessage = async (content: string) => {
    abortRef.current = new AbortController();
    const resp = await llmClient.streamChat(prompt, abortRef.current.signal);
    for await (const token of parseSSE(resp)) {
      chatStore.appendTokenToLastMessage(token);
    }
  };
  const abort = () => abortRef.current?.abort();
  return { sendMessage, abort };
}
```

### 6.2 AES-GCM 加密 API Key

```ts
// lib/crypto/aesGcm.ts
export async function encryptApiKey(plain: string, password: string): Promise<string> {
  const key = await deriveKey(password);              // PBKDF2 → AES-GCM key
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(plain);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(cipher)));
}

export async function decryptApiKey(stored: string, password: string): Promise<string> {
  const key = await deriveKey(password);
  const bytes = Uint8Array.from(atob(stored), c => c.charCodeAt(0));
  const iv = bytes.slice(0, 12);
  const cipher = bytes.slice(12);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}
```

> **内存安全**：解密后的明文 Key 仅作为局部变量传递给 `llmClient`，请求结束后立即置空，不写入任何状态或存储。

### 6.3 ResizeHandle 拖拽

```ts
// hooks/useResize.ts
function useResize(target: 'prev' | 'next' | 'both') {
  const handleRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handle = handleRef.current;
    if (!handle) return;
    const prev = handle.previousElementSibling as HTMLElement;
    const next = handle.nextElementSibling as HTMLElement;
    let startX = 0, startPrevW = 0, startNextW = 0;

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - startX;
      const newPrevW = Math.max(160, startPrevW + dx);
      const newNextW = Math.max(200, startNextW - dx);
      if (newPrevW >= 160 && newNextW >= 200) {
        prev.style.flex = `0 0 ${newPrevW}px`;
        next.style.flex = `0 0 ${newNextW}px`;
      }
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      // 持久化宽度到 localStorage
      localStorage.setItem(`wa-col-${prev.dataset.col}`, prev.style.flex);
    };
    const onDown = (e: MouseEvent) => {
      startX = e.clientX;
      startPrevW = prev.getBoundingClientRect().width;
      startNextW = next.getBoundingClientRect().width;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    };
    handle.addEventListener('mousedown', onDown);
    return () => handle.removeEventListener('mousedown', onDown);
  }, [target]);
  return handleRef;
}
```

### 6.4 上下文注入（每轮对话的 system prompt）

```ts
// lib/prompt/contextBuilder.ts
export function buildSystemPrompt(ctx: {
  worldview: string;
  characters: Character[];
  timeline: TimelineEvent[];
  outline: OutlineItem[];
  mode: 'narrator' | 'character';
  activeCharacter?: Character;
}): string {
  const parts: string[] = [];
  parts.push(`[世界观]\n${ctx.worldview}`);
  parts.push(`[人物]\n${ctx.characters.map(c => `- ${c.name}：${c.profile}`).join('\n')}`);
  parts.push(`[时间线]\n${ctx.timeline.map(t => `- ${t.time}：${t.event}`).join('\n')}`);
  parts.push(`[大纲]\n${ctx.outline.map(o => `- [${o.done ? 'x' : ' '}] ${o.text}`).join('\n')}`);
  if (ctx.mode === 'narrator') {
    parts.push('[当前模式] 你是旁白，负责推进剧情、生成时间线与大纲、回答关于世界观的提问。');
  } else {
    parts.push(`[当前模式] 你正在扮演角色「${ctx.activeCharacter!.name}」，以该角色身份回答。`);
  }
  return parts.join('\n\n');
}
```

---

## 七、开发任务拆解（建议顺序）

| 阶段 | 任务 | 依赖 |
|---|---|---|
| **P0 基建** | Next.js + Tailwind v4 项目初始化；wa-theme.css 迁移到 globals.css | — |
| **P0 基建** | `types/` 全部类型定义 | — |
| **P0 基建** | `components/ui/*` 基础组件（Button/Input/Card/Icon） | types |
| **P0 基建** | `lib/crypto/*` 加密模块 | — |
| **P0 基建** | `lib/db/*` IndexedDB repositories | types |
| **P1 账户** | `authStore` + `<LoginForm>` `<RegisterForm>` + `/login` 页 | crypto, db |
| **P1 账户** | `/onboarding` 页 + 缓存警告 | — |
| **P1 配置** | `settingsStore` + `<SettingsPage>` + LLM 连通性测试 | crypto, db |
| **P2 工作台** | `projectStore` + `<ProjectSidebar>` + 工作台 layout | db |
| **P2 工作台** | `<ChatArea>` + `<MessageBubble>` + `<ChatInput>`（非流式） | projectStore |
| **P2 工作台** | `<WorldviewPanel>` `<CharactersPanel>` `<TimelinePanel>` `<OutlinePanel>` `<ExcerptsPanel>` | db |
| **P2 工作台** | `viewStore` + `<ViewSwitch>` 三态切换 | ChatArea, DraftEditor |
| **P3 AI** | `lib/api/llmClient` + `streamParser` + `useStreamingChat` | settingsStore |
| **P3 AI** | `<ModeSwitcher>` 旁白/角色模式 + 上下文注入 | chatStore |
| **P3 AI** | `<TypingDots>` `<StreamingCursor>` 流式 UI | useStreamingChat |
| **P3 AI** | `<SuggestionBubble>` 引导建议气泡 | chatStore |
| **P4 试写作** | `<DraftEditor>` + `<ChapterSelector>` + `<DraftContent>` | draftStore |
| **P4 试写作** | `<DraftAssistant>` AI 写作助手浮动建议 | llmClient |
| **P4 试写作** | 字数统计 + 重新生成 + 保存草稿 | draftStore |
| **P5 收尾** | 数据下载（JSON + Markdown） | db, export |
| **P5 收尾** | 深色模式切换 + 响应式适配 | useTheme |
| **P5 收尾** | 摘录手动标记 + AI 建议接受 | chatStore, panelStore |

---

## 八、约定与边界

1. **纯前端**：所有逻辑在浏览器执行，`lib/api/*` 直接调用外部 API，不经任何中间服务器。
2. **CORS 限制**：LLM API 必须支持浏览器 CORS，主流厂商均已支持；不支持的不在项目范围内（v0.1 不内置代理）。
3. **加密边界**：API Key 加密密钥派生自用户登录密码，密码遗忘 = 数据无法找回（SPEC 已确认）。
4. **类型严格**：所有 store、lib、组件均使用 TypeScript 严格模式，禁用 `any`。
5. **组件粒度**：`components/ui/*` 不依赖任何 store 与业务类型；`components/{chat,draft,panel,settings}/*` 可依赖 store。
6. **样式优先级**：优先用 Tailwind 原生类；玻璃拟态、消息气泡等复合样式用 `@layer components` 中的封装类。
7. **可访问性**：所有交互元素必须有 `aria-label` 或可见文本；模式切换、视图切换用 `role="tab"` + `aria-selected`。

---

**文档状态**：v0.1（组件拆分方案完成，可直接进入 P0 基建阶段开发）
**下一步**：按第七节任务顺序启动 P0 基建。
