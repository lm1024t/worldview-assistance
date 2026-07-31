"use client";

import { Globe, Users, Clock, ListChecks, Bookmark, Sparkles, Bot } from "lucide-react";
import { useUIStore, type TabKey } from "@/store";

const TABS: { key: TabKey; label: string; icon: typeof Globe }[] = [
  { key: "worldview", label: "世界观", icon: Globe },
  { key: "characters", label: "人物", icon: Users },
  { key: "timeline", label: "时间线", icon: Clock },
  { key: "outline", label: "大纲", icon: ListChecks },
  { key: "excerpts", label: "摘录", icon: Bookmark },
  { key: "prompts", label: "提示词", icon: Sparkles },
];

export function IconSidebar() {
  const { activeTab, aiAutoSwitch, setActiveTab, toggleAiAutoSwitch } = useUIStore();

  return (
    <nav
      aria-label="内容导航"
      style={{
        width: 48,
        flexShrink: 0,
        background: "var(--wa-sidebar-bg)",
        borderLeft: "1px solid var(--wa-border)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "8px 0",
        gap: 4,
      }}
      className="wa-icon-sidebar"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            title={tab.label}
            aria-label={tab.label}
            style={{
              width: 38,
              height: 38,
              border: "none",
              borderRadius: 8,
              background: active ? "var(--wa-primary-50)" : "transparent",
              color: active ? "var(--wa-primary)" : "var(--wa-muted-foreground)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "background 150ms ease, color 150ms ease",
              position: "relative",
            }}
          >
            <Icon size={18} />
          </button>
        );
      })}

      {/* Divider */}
      <div style={{ width: 24, height: 1, background: "var(--wa-border)", margin: "4px 0" }} />

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* AI auto-switch toggle */}
      <button
        onClick={toggleAiAutoSwitch}
        title="AI 自动切换面板"
        aria-label="AI 自动切换面板"
        style={{
          width: 38,
          height: 38,
          border: "none",
          borderRadius: 8,
          background: aiAutoSwitch ? "var(--wa-primary-50)" : "transparent",
          color: aiAutoSwitch ? "var(--wa-primary)" : "var(--wa-muted-foreground)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "background 150ms ease, color 150ms ease",
          position: "relative",
        }}
      >
        <Bot size={18} />
        <span
          style={{
            position: "absolute",
            bottom: 5,
            right: 5,
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: aiAutoSwitch ? "var(--state-success)" : "var(--wa-border-strong)",
            border: "2px solid var(--wa-sidebar-bg)",
          }}
        />
      </button>
    </nav>
  );
}
