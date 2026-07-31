"use client";

import { useState, useRef } from "react";
import { Sparkles, X, Loader2, Check, AlertCircle, Globe } from "lucide-react";
import { useUIStore, useProjectStore, useContentStore, type ContentItem, type TabKey, type ExcerptTag } from "@/store";
import { streamChat, buildInitPrompt, parseAIResponse, parseAIActions, isApiConfigured, type AIAction } from "@/lib/llm";

type Phase = "input" | "streaming" | "done" | "error";

const CATEGORY_LABELS: Record<string, string> = {
  worldview: "世界观",
  characters: "人物",
  timeline: "时间线",
  outline: "大纲",
  excerpts: "摘录",
  prompts: "提示词",
};

const EXAMPLE_PROMPTS: { label: string; text: string }[] = [
  {
    label: "奇幻世界",
    text: "一个有魔法的古代世界，主角叫沈墨白，是个年轻法师，有个反派叫夜寒。大陆由三大帝国分治，魔石是珍贵的能量来源。",
  },
  {
    label: "科幻未来",
    text: "22世纪人类殖民太阳系，主角是星际探险家林晓，发现了一个外星文明遗迹。各殖民地之间有政治博弈。",
  },
  {
    label: "都市悬疑",
    text: "现代都市背景，主角程越是私家侦探，有轻微通灵能力。城市里接连发生离奇失踪案，似乎和一个神秘组织有关。",
  },
];

export function WorldviewInit() {
  const showWorldviewInit = useUIStore((s) => s.showWorldviewInit);
  const closeWorldviewInit = useUIStore((s) => s.closeWorldviewInit);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const projects = useProjectStore((s) => s.projects);
  const items = useContentStore((s) => s.items);
  const addItem = useContentStore((s) => s.addItem);

  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("input");
  const [streamingText, setStreamingText] = useState("");
  const [createdCount, setCreatedCount] = useState(0);
  const [error, setError] = useState("");

  const streamingRef = useRef("");
  const createdActionsRef = useRef<AIAction[]>([]);

  if (!showWorldviewInit) return null;

  const executeAction = (action: AIAction) => {
    if (!currentProjectId) return;
    const item: ContentItem = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      projectId: currentProjectId,
      title: action.title || "未命名",
      content: action.content || "",
      category: action.category,
      tag: action.tag,
      timeLabel: action.timeLabel,
      status: action.status,
      source: "AI 初始化生成",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    addItem(item);
  };

  const handleAnalyze = () => {
    if (!input.trim() || !currentProjectId) return;
    if (!isApiConfigured()) {
      setError("未配置 LLM API，请先到设置页配置");
      setPhase("error");
      return;
    }

    setPhase("streaming");
    streamingRef.current = "";
    setStreamingText("");
    createdActionsRef.current = [];

    const messages = [
      { role: "system" as const, content: buildInitPrompt() },
      { role: "user" as const, content: input.trim() },
    ];

    streamChat(
      messages,
      (chunk) => {
        streamingRef.current += chunk;
        setStreamingText(streamingRef.current);
      },
      (fullContent) => {
        const { identity, cleanedContent, suggestions } = parseAIResponse(fullContent);
        const { actions } = parseAIActions(cleanedContent);

        for (const action of actions) {
          if (action.type === "create") {
            executeAction(action);
            createdActionsRef.current.push(action);
          }
        }

        setCreatedCount(createdActionsRef.current.length);
        setPhase("done");
      },
      (err) => {
        setError(err.message || "AI 解析失败，请重试");
        setPhase("error");
      }
    );
  };

  const handleFinish = () => {
    closeWorldviewInit();
    setInput("");
    setStreamingText("");
    streamingRef.current = "";
    setCreatedCount(0);
    createdActionsRef.current = [];
    setError("");
    setPhase("input");
  };

  const handleSkip = () => {
    closeWorldviewInit();
  };

  const handleOverlayClick = () => {
    if (phase === "streaming") return;
    if (phase === "input" || phase === "done") {
      closeWorldviewInit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && phase !== "streaming") {
      e.preventDefault();
      closeWorldviewInit();
    }
  };

  // 按分类汇总已创建条目
  const grouped = createdActionsRef.current.reduce<Record<string, number>>((acc, a) => {
    acc[a.category] = (acc[a.category] || 0) + 1;
    return acc;
  }, {});
  const groupEntries = Object.entries(grouped);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="世界观初始化"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--wa-scrim)",
        zIndex: 150,
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        overflowY: "auto",
      }}
    >
      <div
        className="wa-anim-fade-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 560,
          margin: "10vh auto",
          background: "var(--wa-card-solid)",
          border: "1px solid var(--wa-border)",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header - glass morphism */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "16px 20px",
            background: "var(--wa-glass-bg)",
            backdropFilter: "blur(12px) saturate(150%)",
            WebkitBackdropFilter: "blur(12px) saturate(150%)",
            borderBottom: "1px solid var(--wa-border)",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--wa-primary-50)",
              color: "var(--wa-primary)",
              flexShrink: 0,
            }}
          >
            <Sparkles size={18} />
          </span>
          <h2 style={{ flex: 1, fontSize: 16, fontWeight: 700 }}>世界观初始化</h2>
          {phase !== "streaming" && (
            <button
              onClick={handleSkip}
              aria-label="关闭"
              style={{
                flexShrink: 0,
                width: 32,
                height: 32,
                border: "none",
                borderRadius: 8,
                background: "transparent",
                color: "var(--wa-muted-foreground)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background 150ms ease, color 150ms ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--wa-muted)";
                e.currentTarget.style.color = "var(--wa-foreground)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "var(--wa-muted-foreground)";
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Body */}
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          {phase === "input" && (
            <>
              <p className="wa-text-sm wa-muted" style={{ lineHeight: 1.7 }}>
                输入你对这个世界的粗略想法——可以包含世界观、人物、时间线等任何内容，AI 会帮你整理成标准条目。
              </p>

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="一个有魔法的古代世界，主角叫沈墨白，是个年轻法师，有个反派叫夜寒..."
                aria-label="世界观粗略描述"
                autoFocus
                style={{
                  width: "100%",
                  minHeight: 200,
                  padding: "12px 14px",
                  background: "var(--wa-card-solid)",
                  border: "1px solid var(--wa-border)",
                  borderRadius: 8,
                  color: "var(--wa-foreground)",
                  fontSize: 15,
                  lineHeight: 1.7,
                  fontFamily: "inherit",
                  resize: "vertical",
                  outline: "none",
                  transition: "border-color 150ms ease, box-shadow 150ms ease",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = "var(--wa-primary)";
                  e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59, 130, 252, 0.15)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = "var(--wa-border)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              />

              {!isApiConfigured() && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 12px",
                    background: "rgba(245, 158, 11, 0.1)",
                    border: "1px solid rgba(245, 158, 11, 0.35)",
                    borderRadius: 8,
                    color: "#B45309",
                    fontSize: 13,
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0, color: "var(--state-warning)" }} />
                  <span>未配置 LLM API，AI 解析不可用。去设置 →</span>
                </div>
              )}

              <div>
                <div className="wa-text-sm wa-muted" style={{ marginBottom: 8 }}>
                  示例提示：
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <button
                      key={ex.label}
                      onClick={() => setInput(ex.text)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        height: 28,
                        padding: "0 12px",
                        border: "1px solid var(--wa-border)",
                        borderRadius: 999,
                        background: "var(--wa-muted)",
                        color: "var(--wa-foreground)",
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: "pointer",
                        transition: "background 150ms ease, border-color 150ms ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "var(--wa-primary-50)";
                        e.currentTarget.style.borderColor = "var(--wa-primary-200)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "var(--wa-muted)";
                        e.currentTarget.style.borderColor = "var(--wa-border)";
                      }}
                    >
                      <Globe size={12} />
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {phase === "streaming" && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--wa-primary)" }}>
                <Loader2 size={16} className="animate-spin" />
                <span className="wa-text-base" style={{ fontWeight: 600 }}>AI 正在分析并生成...</span>
              </div>
              <div
                style={{
                  maxHeight: 300,
                  overflowY: "auto",
                  padding: 12,
                  background: "var(--wa-muted)",
                  border: "1px solid var(--wa-border)",
                  borderRadius: 8,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  fontSize: 14,
                  lineHeight: 1.7,
                  color: "var(--wa-foreground)",
                }}
              >
                {streamingText || "（等待 AI 响应...）"}
              </div>
            </>
          )}

          {phase === "done" && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    background: "rgba(16, 185, 129, 0.12)",
                    color: "var(--state-success)",
                    flexShrink: 0,
                  }}
                >
                  <Check size={20} />
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>生成完成！</span>
                  <span className="wa-text-sm wa-muted">共创建 {createdCount} 个条目</span>
                </div>
              </div>

              {groupEntries.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {groupEntries.map(([cat, count]) => (
                    <div
                      key={cat}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "8px 12px",
                        background: "var(--wa-muted)",
                        border: "1px solid var(--wa-border)",
                        borderRadius: 8,
                      }}
                    >
                      <span className="wa-text-base">{CATEGORY_LABELS[cat] || cat}</span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "var(--wa-primary-50)",
                          color: "var(--wa-primary-700)",
                        }}
                      >
                        {count} 个
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {phase === "error" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    background: "rgba(239, 68, 68, 0.12)",
                    color: "var(--state-error)",
                    flexShrink: 0,
                  }}
                >
                  <AlertCircle size={20} />
                </span>
                <div
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    background: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: 8,
                    color: "var(--wa-foreground)",
                    fontSize: 14,
                    lineHeight: 1.6,
                    wordBreak: "break-word",
                  }}
                >
                  {error}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            gap: 8,
            justifyContent: "flex-end",
            padding: "12px 20px",
            borderTop: "1px solid var(--wa-border)",
            background: "var(--wa-muted)",
          }}
        >
          {phase === "input" && (
            <>
              <button className="wa-btn wa-btn-ghost" onClick={handleSkip}>
                跳过
              </button>
              <button
                className="wa-btn wa-btn-primary"
                onClick={handleAnalyze}
                disabled={!input.trim() || !isApiConfigured()}
              >
                <Sparkles size={16} />
                AI 解析生成
              </button>
            </>
          )}

          {phase === "streaming" && (
            <>
              <button className="wa-btn wa-btn-ghost" disabled>
                跳过
              </button>
              <button className="wa-btn wa-btn-primary" disabled>
                <Loader2 size={16} className="animate-spin" />
                AI 解析生成
              </button>
            </>
          )}

          {phase === "done" && (
            <button className="wa-btn wa-btn-primary" onClick={handleFinish}>
              <Check size={16} />
              完成
            </button>
          )}

          {phase === "error" && (
            <>
              <button className="wa-btn wa-btn-ghost" onClick={handleSkip}>
                跳过
              </button>
              <button className="wa-btn wa-btn-primary" onClick={handleAnalyze}>
                <Sparkles size={16} />
                重试
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
