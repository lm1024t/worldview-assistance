"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  Globe,
  Users,
  Clock,
  ListChecks,
  Bookmark,
  Sparkles,
  MessageSquare,
  FileText,
  type LucideIcon,
} from "lucide-react";
import { useUIStore, useChatStore, useContentStore, useProjectStore, type TabKey } from "@/store";

interface SearchResult {
  type: string;
  icon: LucideIcon;
  tab: TabKey | null;
  title: string;
  subtitle: string;
}

export function SearchModal() {
  const showSearch = useUIStore((s) => s.showSearch);
  const closeSearch = useUIStore((s) => s.closeSearch);
  const setActiveTab = useUIStore((s) => s.setActiveTab);
  const messages = useChatStore((s) => s.messages);
  const items = useContentStore((s) => s.items);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);

  const [searchText, setSearchText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Auto-focus when opened & reset on close
  useEffect(() => {
    if (showSearch) {
      setSearchText("");
      setActiveIndex(0);
      // Defer focus to next tick to ensure input is mounted
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [showSearch]);

  // Escape key closes modal
  useEffect(() => {
    if (!showSearch) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSearch();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSearch, closeSearch]);

  const results = useMemo<SearchResult[]>(() => {
    const projectId = currentProjectId;
    const query = searchText.trim().toLowerCase();
    if (!query || !projectId) return [];

    const out: SearchResult[] = [];

    // Search chat messages
    messages
      .filter((m) => m.projectId === projectId && m.content.toLowerCase().includes(query))
      .forEach((m) => {
        out.push({
          type: "对话",
          icon: MessageSquare,
          tab: null,
          title: m.content.slice(0, 60),
          subtitle: m.identity === "character" ? m.characterName ?? "角色" : "旁白",
        });
      });

    // Search content items
    const typeMap: Record<string, { label: string; icon: LucideIcon }> = {
      worldview: { label: "世界观", icon: Globe },
      characters: { label: "人物", icon: Users },
      timeline: { label: "时间线", icon: Clock },
      outline: { label: "大纲", icon: ListChecks },
      excerpts: { label: "摘录", icon: Bookmark },
      prompts: { label: "提示词", icon: Sparkles },
    };

    items
      .filter(
        (i) =>
          i.projectId === projectId &&
          (i.title.toLowerCase().includes(query) || i.content.toLowerCase().includes(query))
      )
      .forEach((i) => {
        const meta = typeMap[i.category];
        if (meta) {
          out.push({
            type: meta.label,
            icon: meta.icon,
            tab: i.category as TabKey,
            title: i.title,
            subtitle: i.content.slice(0, 60),
          });
        }
      });

    return out.slice(0, 20);
  }, [searchText, currentProjectId, messages, items]);

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [searchText]);

  const handleResultClick = (result: SearchResult) => {
    if (result.tab) setActiveTab(result.tab);
    closeSearch();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((idx) => Math.min(idx + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((idx) => Math.max(idx - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) handleResultClick(target);
    }
  };

  // Scroll active item into view
  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const el = container.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (!showSearch) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="全局搜索"
      onClick={closeSearch}
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--wa-scrim)",
        zIndex: 200,
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <div
        className="wa-anim-fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 640,
          marginTop: "15vh",
          marginInline: 16,
          background: "var(--wa-card-solid)",
          border: "1px solid var(--wa-border)",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Search input row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "4px 8px 4px 16px",
            borderBottom: "1px solid var(--wa-border)",
          }}
        >
          <Search size={18} color="var(--wa-muted-foreground)" />
          <input
            ref={inputRef}
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="搜索对话、世界观、人物、时间线、大纲、摘录、提示词…"
            aria-label="搜索"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              background: "transparent",
              color: "var(--wa-foreground)",
              fontSize: 16,
              padding: "16px 0",
            }}
          />
          <button
            onClick={closeSearch}
            aria-label="关闭"
            title="关闭 (Esc)"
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
        </div>

        {/* Results */}
        <div
          ref={listRef}
          style={{
            maxHeight: 400,
            overflowY: "auto",
            padding: 8,
          }}
        >
          {searchText.trim() === "" ? (
            <EmptyHint
              icon={Search}
              text="输入关键词以搜索当前项目下的全部内容"
            />
          ) : results.length === 0 ? (
            <EmptyHint icon={FileText} text="未找到结果" />
          ) : (
            results.map((r, idx) => {
              const Icon = r.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={`${r.type}-${idx}`}
                  data-idx={idx}
                  onClick={() => handleResultClick(r)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    border: "none",
                    borderRadius: 10,
                    background: active ? "var(--wa-muted)" : "transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "background 120ms ease",
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: "var(--wa-muted)",
                      color: "var(--wa-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={16} />
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--wa-foreground)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {r.title || "（无标题）"}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: "var(--wa-muted-foreground)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {r.subtitle}
                    </span>
                  </span>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 12,
                      color: "var(--wa-primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: "var(--wa-primary-50)",
                    }}
                  >
                    {r.type}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyHint({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div
      style={{
        padding: "32px 16px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        color: "var(--wa-muted-foreground)",
      }}
    >
      <Icon size={24} />
      <span style={{ fontSize: 14 }}>{text}</span>
    </div>
  );
}
