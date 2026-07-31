"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { ArrowLeft, Plus, FileText, Save, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useDraftStore,
  useProjectStore,
  useContentStore,
  type DraftChapter,
  type Message,
} from "@/store";
import { streamChat, buildSystemPrompt, buildChatMessages } from "@/lib/llm";

export function DraftEditor() {
  const router = useRouter();
  const { currentProjectId } = useProjectStore();
  const { addChapter, updateChapter, deleteChapter, getProjectChapters } = useDraftStore();
  const { items } = useContentStore();

  const projectChapters = currentProjectId ? getProjectChapters(currentProjectId) : [];

  const [currentChapterId, setCurrentChapterId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentChapter = useMemo(
    () => projectChapters.find((c) => c.id === currentChapterId) || null,
    [projectChapters, currentChapterId]
  );

  // 切换项目时自动选中第一章
  useEffect(() => {
    if (projectChapters.length > 0) {
      const exists = projectChapters.find((c) => c.id === currentChapterId);
      if (!exists) {
        setCurrentChapterId(projectChapters[0].id);
      }
    } else if (currentChapterId !== null) {
      setCurrentChapterId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectChapters]);

  // 章节切换时载入内容
  useEffect(() => {
    if (currentChapter) {
      setContent(currentChapter.content);
    } else {
      setContent("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChapterId]);

  const wordCount = content.length;

  const showToast = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  };

  const handleBack = () => router.push("/workspace");

  const handleNewChapter = () => {
    if (!currentProjectId) return;
    const n = projectChapters.length + 1;
    const order =
      projectChapters.length > 0
        ? projectChapters[projectChapters.length - 1].order + 1
        : 1;
    const newChapter: DraftChapter = {
      id: Date.now().toString(),
      projectId: currentProjectId,
      title: `第${n}章`,
      content: "",
      wordCount: 0,
      order,
      updatedAt: Date.now(),
    };
    addChapter(newChapter);
    setCurrentChapterId(newChapter.id);
  };

  const handleSelectChapter = (id: string) => {
    setCurrentChapterId(id);
  };

  const handleDeleteChapter = () => {
    if (!currentChapterId) return;
    if (typeof window !== "undefined" && !window.confirm("确定删除该章节吗？")) return;
    const remaining = projectChapters.filter((c) => c.id !== currentChapterId);
    deleteChapter(currentChapterId);
    setCurrentChapterId(remaining.length > 0 ? remaining[0].id : null);
  };

  const handleSave = () => {
    if (!currentChapterId) return;
    updateChapter(currentChapterId, { content, wordCount });
    showToast();
  };

  const handleBlurSave = () => {
    if (!currentChapterId || !currentChapter) return;
    if (currentChapter.content !== content) {
      updateChapter(currentChapterId, { content, wordCount });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      handleSave();
    }
  };

  const handleContinue = () => {
    if (!currentProjectId || isStreaming || !content.trim()) return;
    setIsStreaming(true);
    const baseContent = content;
    const separator = baseContent.endsWith("\n") ? "\n" : "\n\n";

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      identity: null,
      content: `请续写以下内容：\n\n${baseContent}`,
      timestamp: Date.now(),
      projectId: currentProjectId || undefined,
    };
    const systemPrompt = buildSystemPrompt(currentProjectId, items, [userMsg]);
    const chatMessages = buildChatMessages(systemPrompt, [userMsg]);

    let acc = "";
    streamChat(
      chatMessages,
      (chunk) => {
        acc += chunk;
        setContent(baseContent + separator + acc);
      },
      (fullContent) => {
        const newContent = baseContent + separator + fullContent;
        setContent(newContent);
        if (currentChapterId) {
          updateChapter(currentChapterId, {
            content: newContent,
            wordCount: newContent.length,
          });
        }
        setIsStreaming(false);
      },
      () => {
        setIsStreaming(false);
      }
    );
  };

  // 空状态：没有章节
  if (projectChapters.length === 0) {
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
      >
        <header
          style={{
            height: 52,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "0 16px",
            borderBottom: "1px solid var(--wa-border)",
            background: "var(--wa-glass-bg)",
            backdropFilter: "blur(12px) saturate(150%)",
          }}
        >
          <button className="wa-icon-btn" onClick={handleBack} aria-label="返回">
            <ArrowLeft size={18} />
          </button>
          <h1 style={{ fontSize: 16, fontWeight: 700 }}>试写作</h1>
        </header>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
          }}
        >
          <FileText size={48} style={{ color: "var(--wa-muted-foreground)" }} />
          <p className="wa-muted">还没有章节</p>
          <button
            className="wa-btn wa-btn-primary"
            onClick={handleNewChapter}
            disabled={!currentProjectId}
          >
            <Plus size={16} />
            <span>创建第一章</span>
          </button>
        </div>
      </section>
    );
  }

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
    >
      {/* 顶栏 */}
      <header
        style={{
          height: 52,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "0 16px",
          borderBottom: "1px solid var(--wa-border)",
          background: "var(--wa-glass-bg)",
          backdropFilter: "blur(12px) saturate(150%)",
        }}
      >
        <button className="wa-icon-btn" onClick={handleBack} aria-label="返回工作区">
          <ArrowLeft size={18} />
        </button>
        <select
          className="wa-select"
          style={{ width: "auto", minWidth: 120, height: 32 }}
          value={currentChapterId || ""}
          onChange={(e) => handleSelectChapter(e.target.value)}
        >
          {projectChapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <button
          className="wa-btn wa-btn-secondary"
          style={{ height: 32, padding: "0 10px" }}
          onClick={handleNewChapter}
        >
          <Plus size={14} />
          <span>新建章节</span>
        </button>
        <button
          className="wa-btn wa-btn-ghost"
          style={{ height: 32, padding: "0 10px", fontSize: 12 }}
          onClick={handleDeleteChapter}
          aria-label="删除当前章节"
          title="删除当前章节"
        >
          删除
        </button>
        <div
          style={{
            marginLeft: "auto",
            fontSize: 13,
            color: "var(--wa-muted-foreground)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          字数：{wordCount}
        </div>
      </header>

      {/* 编辑区 */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        <textarea
          ref={textareaRef}
          placeholder="开始写作..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={handleBlurSave}
          onKeyDown={handleKeyDown}
          style={{
            width: "100%",
            height: "100%",
            border: "none",
            outline: "none",
            resize: "none",
            padding: "32px 48px",
            background: "var(--wa-card-solid)",
            color: "var(--wa-foreground)",
            fontSize: 15,
            lineHeight: 1.9,
            fontFamily: "inherit",
          }}
        />
      </div>

      {/* 底部工具栏 */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 16px",
          borderTop: "1px solid var(--wa-border)",
          background: "var(--wa-glass-bg)",
          backdropFilter: "blur(12px) saturate(150%)",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "2px 10px",
            borderRadius: 999,
            background: "var(--wa-muted)",
            fontSize: 12,
            fontWeight: 600,
            color: "var(--wa-muted-foreground)",
          }}
        >
          旁白
        </span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button
            className="wa-btn wa-btn-secondary"
            onClick={handleContinue}
            disabled={isStreaming || !content.trim()}
          >
            <Sparkles size={16} className={isStreaming ? "wa-draft-spin" : ""} />
            <span>{isStreaming ? "续写中..." : "续写"}</span>
          </button>
          <button
            className="wa-btn wa-btn-primary"
            onClick={handleSave}
            disabled={isStreaming}
          >
            <Save size={16} />
            <span>保存</span>
          </button>
        </div>
      </div>

      {/* 保存提示 */}
      {savedToast && (
        <div
          className="wa-anim-fade-in"
          style={{
            position: "absolute",
            bottom: 64,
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
          已保存
        </div>
      )}

      <style>{`
        .wa-draft-spin { animation: wa-draft-spin-anim 1s linear infinite; }
        @keyframes wa-draft-spin-anim {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </section>
  );
}
