"use client";

import { useState } from "react";
import { X, BookOpen, MessageSquare, Globe, Users, Clock, ListChecks, Bookmark, Sparkles, ArrowRight, Bot } from "lucide-react";
import { useUIStore } from "@/store";

const STEPS = [
  {
    icon: MessageSquare,
    title: "对话区",
    desc: "在这里与 AI 对话。AI 会自动判断身份——你直接问世界观问题时它以旁白身份分析，你 @角色 时它以角色身份回应。",
  },
  {
    icon: Globe,
    title: "图标侧栏",
    desc: "右侧的 6 个图标切换不同面板：世界观、人物、时间线、大纲、摘录、提示词。点击即可查看和编辑。",
  },
  {
    icon: Bot,
    title: "AI 自动切换",
    desc: "侧栏底部的 AI 按钮开启后，AI 回复时会自动切换到相关面板，方便你查看上下文。",
  },
  {
    icon: Bookmark,
    title: "摘录收录",
    desc: "在 AI 消息上 hover 可看到收录按钮，把关键设定、台词或金句保存为摘录，支持分类和编辑。",
  },
  {
    icon: Sparkles,
    title: "提示词管理",
    desc: "在提示词面板创建自定义提示词，控制 AI 的行为和风格。提示词也可存为摘录。",
  },
];

export function Onboarding() {
  const { closeOnboarding } = useUIStore();
  const [step, setStep] = useState(0);
  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];
  const Icon = current.icon;

  const handleFinish = () => {
    localStorage.setItem("wa-onboarding-seen", "true");
    closeOnboarding();
  };

  const handleSkip = () => {
    localStorage.setItem("wa-onboarding-seen", "true");
    closeOnboarding();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--wa-scrim)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
      }}
      onClick={handleSkip}
    >
      <div
        className="wa-glass wa-anim-fade-up"
        style={{
          maxWidth: 440,
          width: "90%",
          padding: 32,
          textAlign: "center",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={handleSkip}
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            color: "var(--wa-muted-foreground)",
          }}
          aria-label="关闭"
        >
          <X size={20} />
        </button>

        {/* Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            background: "var(--wa-primary-50)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <Icon size={32} style={{ color: "var(--wa-primary)" }} />
        </div>

        {/* Step indicator */}
        <div className="wa-text-sm wa-muted" style={{ marginBottom: 8 }}>
          {step + 1} / {STEPS.length}
        </div>

        {/* Title */}
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{current.title}</h2>

        {/* Desc */}
        <p className="wa-text-sm" style={{ color: "var(--wa-foreground)", lineHeight: 1.7, marginBottom: 24 }}>
          {current.desc}
        </p>

        {/* Progress dots */}
        <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 24 }}>
          {STEPS.map((_, i) => (
            <div
              key={i}
              style={{
                width: i === step ? 20 : 6,
                height: 6,
                borderRadius: 3,
                background: i === step ? "var(--wa-primary)" : "var(--wa-border-strong)",
                transition: "width 200ms ease",
              }}
            />
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {step > 0 && (
            <button className="wa-btn wa-btn-secondary" onClick={() => setStep(step - 1)}>
              上一步
            </button>
          )}
          {!isLast ? (
            <button className="wa-btn wa-btn-primary" onClick={() => setStep(step + 1)}>
              下一步
              <ArrowRight size={16} />
            </button>
          ) : (
            <button className="wa-btn wa-btn-primary" onClick={handleFinish}>
              <BookOpen size={16} />
              开始使用
            </button>
          )}
          <button className="wa-btn wa-btn-ghost" onClick={handleSkip}>
            跳过
          </button>
        </div>
      </div>
    </div>
  );
}
