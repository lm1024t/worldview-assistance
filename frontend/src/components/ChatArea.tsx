"use client";

import { useState, useRef, useEffect } from "react";
import { Search, Sun, Moon, FileText, Send, Bot, Bookmark, Copy, RefreshCw, Link2, AlertCircle } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useRouter } from "next/navigation";
import { useProjectStore, useChatStore, useContentStore, useUIStore, type Message, type ContentItem } from "@/store";
import { streamChat, buildSystemPrompt, buildChatMessages, parseAIResponse, autoDetectTag, isApiConfigured, parseAIActions, type AIAction } from "@/lib/llm";

function formatTime(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 60000) return "刚刚";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  return `${Math.floor(diff / 3600000)}小时前`;
}

export function ChatArea() {
  const router = useRouter();
  const { theme, toggle, mounted } = useTheme();
  const { projects, currentProjectId } = useProjectStore();
  const { messages, isStreaming, addMessage, updateMessage, setStreaming } = useChatStore();
  const { items, addItem, updateItem, deleteItem } = useContentStore();
  const { openSearch } = useUIStore();

  const currentProject = projects.find((p) => p.id === currentProjectId);
  const projectName = currentProject?.name || "未命名项目";

  const projectMessages = messages.filter((m) => m.projectId === currentProjectId);

  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamingContentRef = useRef("");

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [projectMessages, isStreaming, streamingContent]);

  // textarea 自适应高度
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
    }
  }, [input]);

  // 短暂显示反馈提示
  const showToast = (text: string) => {
    const id = Date.now().toString();
    setToast({ id, text });
    setTimeout(() => {
      setToast((cur) => (cur && cur.id === id ? null : cur));
    }, 1500);
  };

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      identity: null,
      content: input.trim(),
      timestamp: Date.now(),
      projectId: currentProjectId || undefined,
    };
    addMessage(userMsg);
    setInput("");

    const aiMsgId = (Date.now() + 1).toString();
    const aiMsg: Message = {
      id: aiMsgId,
      role: "assistant",
      identity: "narrator",
      content: "",
      timestamp: Date.now(),
      projectId: currentProjectId || undefined,
    };
    addMessage(aiMsg);

    setStreaming(true);
    setStreamingContent("");
    streamingContentRef.current = "";

    const systemPrompt = buildSystemPrompt(currentProjectId || "", items, [...projectMessages, userMsg]);
    const chatMessages = buildChatMessages(systemPrompt, [...projectMessages, userMsg]);

    streamChat(
      chatMessages,
      (chunk) => {
        streamingContentRef.current += chunk;
        const acc = streamingContentRef.current;
        setStreamingContent(acc);
        updateMessage(aiMsgId, { content: acc });
      },
      (fullContent) => {
        // 解析 AI 操作指令（create/update/delete）
        const { actions, cleanedContent } = parseAIActions(fullContent);
        // 对移除操作行后的干净内容再做身份/建议解析
        const reParsed = parseAIResponse(cleanedContent);

        // 执行操作
        let createdCount = 0;
        let updatedCount = 0;
        let deletedCount = 0;
        // 闭包中的 items 可能已过期，使用 store getter 拿到最新值
        const latestItems = useContentStore.getState().items;

        for (const action of actions) {
          if (action.type === "create") {
            const newItem: ContentItem = {
              id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
              projectId: currentProjectId || "",
              title: action.title || "未命名",
              content: action.content || "",
              category: action.category,
              tag: action.tag,
              timeLabel: action.timeLabel,
              status: action.status,
              source: "AI 对话生成",
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            addItem(newItem);
            createdCount++;
          } else if (action.type === "update" && action.targetTitle) {
            const target = latestItems.find(
              (i) =>
                i.projectId === currentProjectId &&
                i.category === action.category &&
                i.title === action.targetTitle
            );
            if (target) {
              const patch: Partial<ContentItem> = {};
              if (action.title) patch.title = action.title;
              if (action.content) patch.content = action.content;
              if (action.tag) patch.tag = action.tag;
              if (action.timeLabel) patch.timeLabel = action.timeLabel;
              if (action.status) patch.status = action.status;
              updateItem(target.id, patch);
              updatedCount++;
            }
          } else if (action.type === "delete" && action.targetTitle) {
            const target = latestItems.find(
              (i) =>
                i.projectId === currentProjectId &&
                i.category === action.category &&
                i.title === action.targetTitle
            );
            if (target) {
              deleteItem(target.id);
              deletedCount++;
            }
          }
        }

        // 反馈提示
        const parts: string[] = [];
        if (createdCount > 0) parts.push(`创建了 ${createdCount} 个条目`);
        if (updatedCount > 0) parts.push(`更新了 ${updatedCount} 个条目`);
        if (deletedCount > 0) parts.push(`删除了 ${deletedCount} 个条目`);
        if (parts.length > 0) {
          showToast(`AI ${parts.join("，")}`);
        }

        // 用移除操作行后的干净内容更新消息
        updateMessage(aiMsgId, {
          identity: reParsed.identity || "narrator",
          characterName: reParsed.characterName,
          content: reParsed.cleanedContent,
          suggestions: reParsed.suggestions.length > 0 ? reParsed.suggestions : undefined,
        });
        setStreaming(false);
        setStreamingContent("");
        streamingContentRef.current = "";
      },
      (err) => {
        updateMessage(aiMsgId, { content: "错误: " + err.message });
        setStreaming(false);
        setStreamingContent("");
        streamingContentRef.current = "";
      }
    );
  };

  const handleSuggestion = (suggestion: string) => {
    setInput(suggestion);
    textareaRef.current?.focus();
  };

  const handleBookmark = (msg: Message) => {
    const excerpt: ContentItem = {
      id: Date.now().toString(),
      projectId: currentProjectId || "",
      title: msg.content.slice(0, 30) + (msg.content.length > 30 ? "..." : ""),
      content: msg.content,
      category: "excerpts",
      tag: autoDetectTag(msg.content, msg.identity || "narrator"),
      source: "对话收录",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    addItem(excerpt);
    showToast("已收录");
  };

  const handleCopy = (msg: Message) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(msg.content).catch(() => {});
    }
    showToast("已复制");
  };

  const handleRewrite = (msg: Message) => {
    if (isStreaming) return;
    // 找到该 AI 消息之前的最近一条用户消息，重新生成
    const idx = projectMessages.findIndex((m) => m.id === msg.id);
    let prevUser: Message | undefined;
    for (let i = idx - 1; i >= 0; i--) {
      if (projectMessages[i].role === "user") {
        prevUser = projectMessages[i];
        break;
      }
    }
    if (!prevUser) return;
    updateMessage(msg.id, { content: "", suggestions: undefined });
    setStreaming(true);
    setStreamingContent("");
    streamingContentRef.current = "";

    const historyBefore = projectMessages.slice(0, idx);
    const systemPrompt = buildSystemPrompt(currentProjectId || "", items, [...historyBefore, prevUser]);
    const chatMessages = buildChatMessages(systemPrompt, [...historyBefore, prevUser]);

    streamChat(
      chatMessages,
      (chunk) => {
        streamingContentRef.current += chunk;
        const acc = streamingContentRef.current;
        setStreamingContent(acc);
        updateMessage(msg.id, { content: acc });
      },
      (fullContent) => {
        const parsed = parseAIResponse(fullContent);
        updateMessage(msg.id, {
          identity: parsed.identity || "narrator",
          characterName: parsed.characterName,
          content: parsed.cleanedContent,
          suggestions: parsed.suggestions.length > 0 ? parsed.suggestions : undefined,
        });
        setStreaming(false);
        setStreamingContent("");
        streamingContentRef.current = "";
      },
      (err) => {
        updateMessage(msg.id, { content: "错误: " + err.message });
        setStreaming(false);
        setStreamingContent("");
        streamingContentRef.current = "";
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const apiConfigured = isApiConfigured();

  return (
    <section
      style={{
        flex: "1 1 0%",
        minWidth: 360,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        position: "relative",
      }}
      className="wa-chat-area"
    >
      {/* Topbar */}
      <header
        style={{
          height: 52,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          borderBottom: "1px solid var(--wa-border)",
          background: "var(--wa-glass-bg)",
          backdropFilter: "blur(12px) saturate(150%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <h1 style={{ fontSize: 16, fontWeight: 700 }}>{projectName}</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button className="wa-icon-btn" onClick={openSearch} aria-label="搜索">
            <Search size={18} />
          </button>
          {mounted && (
            <button className="wa-icon-btn" onClick={toggle} aria-label="切换主题">
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          )}
          <button
            className="wa-btn wa-btn-secondary"
            onClick={() => router.push("/workspace/draft")}
          >
            <FileText size={16} />
            <span className="wa-draft-btn-label">试写作</span>
          </button>
        </div>
      </header>

      {/* API 未配置警告条 */}
      {!apiConfigured && (
        <button
          onClick={() => router.push("/settings")}
          className="wa-anim-fade-in"
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 16px",
            background: "rgba(245, 158, 11, 0.12)",
            borderBottom: "1px solid rgba(245, 158, 11, 0.4)",
            color: "#b45309",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
            border: "none",
            textAlign: "left",
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0 }} />
          <span>未配置 LLM API，AI 功能不可用。去设置 →</span>
        </button>
      )}

      {/* Message list */}
      <div
        ref={listRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {projectMessages.length === 0 ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ textAlign: "center" }}>
              <Bot size={48} style={{ color: "var(--wa-muted-foreground)", marginBottom: 12 }} />
              <p className="wa-muted" style={{ marginBottom: 8 }}>开始你的第一次对话</p>
              <p className="wa-text-sm wa-muted">
                你可以直接问世界观问题，也可以 @角色 让它以人物身份回应
              </p>
            </div>
          </div>
        ) : (
          projectMessages.map((msg) => (
            <div key={msg.id} className="wa-anim-fade-up">
              {/* User message */}
              {msg.role === "user" && (
                <div
                  style={{
                    maxWidth: "70%",
                    marginLeft: "auto",
                    background: "var(--wa-user-bubble)",
                    borderRadius: "12px 12px 4px 12px",
                    padding: "12px 16px",
                  }}
                >
                  <div className="wa-text-xs wa-muted" style={{ marginBottom: 4 }}>
                    用户 · {formatTime(msg.timestamp)}
                  </div>
                  <div className="wa-text-base">{msg.content}</div>
                </div>
              )}

              {/* AI message */}
              {msg.role === "assistant" && (
                <div
                  style={{
                    maxWidth: "70%",
                    background: "var(--wa-card-solid)",
                    border: "1px solid var(--wa-border)",
                    borderLeft: msg.identity === "character" ? "3px solid var(--wa-primary)" : "1px solid var(--wa-border)",
                    borderRadius: msg.identity === "character" ? "12px 12px 12px 4px" : "12px 12px 12px 4px",
                    padding: 16,
                    position: "relative",
                  }}
                >
                  {/* Header */}
                  <div className="wa-text-xs wa-muted" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    {msg.identity === "character" ? (
                      <>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            background: "var(--wa-primary)",
                            color: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {msg.characterName?.[0] || "?"}
                        </div>
                        <span>{msg.characterName} · {formatTime(msg.timestamp)}</span>
                      </>
                    ) : (
                      <>
                        <Bot size={14} />
                        <span>旁白 · {formatTime(msg.timestamp)}</span>
                      </>
                    )}
                  </div>

                  {/* Body */}
                  {msg.content ? (
                    <div className="wa-text-base" style={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                      {msg.content}
                    </div>
                  ) : (
                    isStreaming && (
                      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0" }}>
                        <span className="wa-typing-dot" />
                        <span className="wa-typing-dot" />
                        <span className="wa-typing-dot" />
                      </div>
                    )
                  )}

                  {/* Citations */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 12,
                        background: "var(--wa-muted)",
                        borderRadius: 8,
                        border: "1px solid var(--wa-border)",
                      }}
                    >
                      <div
                        className="wa-text-sm"
                        style={{ fontWeight: 600, color: "var(--wa-muted-foreground)", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}
                      >
                        <Link2 size={14} />
                        参考了 {msg.citations.length} 条历史对话
                      </div>
                      {msg.citations.map((c, i) => (
                        <div
                          key={i}
                          className="wa-text-sm"
                          style={{
                            display: "flex",
                            gap: 6,
                            padding: "8px 0",
                            borderBottom: i < msg.citations!.length - 1 ? "1px solid var(--wa-border)" : "none",
                            lineHeight: 1.5,
                            color: "var(--wa-foreground)",
                            cursor: "pointer",
                          }}
                        >
                          <span style={{ color: "var(--wa-primary)", fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Suggestions */}
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                      {msg.suggestions.map((s, i) => (
                        <button
                          key={i}
                          className="wa-pill"
                          onClick={() => handleSuggestion(s)}
                          style={{ cursor: "pointer" }}
                          title="点击填入输入框"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Hover actions */}
                  <div
                    style={{
                      display: "flex",
                      gap: 4,
                      transition: "opacity 150ms ease",
                      marginTop: 10,
                    }}
                    className="wa-hover-actions"
                  >
                    <button
                      className="wa-icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => handleBookmark(msg)}
                      aria-label="收录摘录"
                      title="收录为摘录"
                      disabled={isStreaming}
                    >
                      <Bookmark size={14} />
                    </button>
                    <button
                      className="wa-icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => handleCopy(msg)}
                      aria-label="复制"
                      title="复制内容"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      className="wa-icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => handleRewrite(msg)}
                      aria-label="重新生成"
                      title="重新生成"
                      disabled={isStreaming}
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>

                  {/* Disclaimer */}
                  <div
                    className="wa-text-xs"
                    style={{ color: "var(--wa-muted-foreground)", textAlign: "right", marginTop: 8, fontSize: 10 }}
                  >
                    AI 生成内容仅供参考
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Input area */}
      <div
        style={{
          flexShrink: 0,
          padding: "12px 16px",
          borderTop: "1px solid var(--wa-border)",
          background: "var(--wa-background)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 8,
            background: "var(--wa-card-solid)",
            border: "1px solid var(--wa-border)",
            borderRadius: 12,
            padding: "6px 6px 6px 14px",
            transition: "border-color 150ms ease, box-shadow 150ms ease",
          }}
          className="wa-input-wrapper"
        >
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder="有什么想聊的？你可以直接问世界观问题，也可以 @角色 让它以人物身份回应"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              padding: "6px 0",
              minHeight: 28,
              maxHeight: 120,
              resize: "none",
              color: "var(--wa-foreground)",
              fontSize: 14,
              fontFamily: "inherit",
              lineHeight: 1.6,
              outline: "none",
            }}
          />
          <button
            className="wa-btn wa-btn-primary"
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            style={{ width: 36, height: 36, padding: 0, flexShrink: 0 }}
            aria-label="发送"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="wa-text-xs wa-muted" style={{ marginTop: 6, textAlign: "right" }}>
          Enter 发送 · Shift+Enter 换行
        </div>
      </div>

      {/* 反馈提示 toast */}
      {toast && (
        <div
          className="wa-anim-fade-in"
          style={{
            position: "absolute",
            bottom: 92,
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--wa-foreground)",
            color: "var(--wa-background)",
            padding: "6px 14px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 500,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Hover actions style */}
      <style>{`
        .wa-chat-area .wa-input-wrapper:focus-within {
          border-color: var(--wa-primary);
          box-shadow: 0 0 0 3px rgba(59, 130, 252, 0.15);
        }
        .wa-chat-area .chat-input::placeholder {
          color: var(--wa-neutral-400);
        }
        .wa-chat-area .wa-hover-actions {
          opacity: 0;
        }
        .wa-chat-area > div > div:hover .wa-hover-actions {
          opacity: 1;
        }
      `}</style>
    </section>
  );
}
