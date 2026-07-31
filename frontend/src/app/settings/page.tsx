"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Sun, Moon, Monitor, Download, Trash2, Shield,
  Loader2, Check, X, Search, Image, ChevronDown, ChevronRight,
} from "lucide-react";
import { useAuthStore } from "@/store";

type ThemePref = "light" | "dark" | "system";

// 安全读取 localStorage（SSR 安全）
const ls = (key: string, fallback: string): string => {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(key) || fallback;
};

// 服务商预设
const LLM_PRESETS: Record<string, { label: string; base: string; model: string }> = {
  deepseek: { label: "DeepSeek", base: "https://api.deepseek.com", model: "deepseek-chat" },
  openai: { label: "OpenAI", base: "https://api.openai.com", model: "gpt-4o-mini" },
  claude: { label: "Claude (兼容)", base: "https://api.anthropic.com", model: "claude-sonnet-4-20250514" },
  qwen: { label: "通义千问", base: "https://dashscope.aliyuncs.com/compatible-mode", model: "qwen-turbo" },
  moonshot: { label: "Moonshot", base: "https://api.moonshot.cn", model: "moonshot-v1-8k" },
  custom: { label: "自定义", base: "", model: "" },
};

// 搜索引擎预设
const SEARCH_PRESETS: Record<string, { label: string; base: string }> = {
  tavily: { label: "Tavily", base: "https://api.tavily.com" },
  bing: { label: "Bing Search API", base: "https://api.bing.microsoft.com" },
  serpapi: { label: "SerpAPI", base: "https://serpapi.com" },
  custom: { label: "自定义", base: "" },
};

// 图片 API 预设
const IMAGE_PRESETS: Record<string, { label: string; base: string; model: string }> = {
  openai_dalle: { label: "OpenAI DALL·E", base: "https://api.openai.com", model: "dall-e-3" },
  stability: { label: "Stability AI", base: "https://api.stability.ai", model: "stable-diffusion-xl" },
  custom: { label: "自定义", base: "", model: "" },
};

export default function SettingsPage() {
  const router = useRouter();
  const { logout, username } = useAuthStore();

  // ===== LLM API =====
  const [llmProvider, setLlmProvider] = useState(ls("wa-llm-provider", "deepseek"));
  const [apiKey, setApiKey] = useState(ls("wa-api-key", ""));
  const [apiBase, setApiBase] = useState(ls("wa-api-base", LLM_PRESETS.deepseek.base));
  const [model, setModel] = useState(ls("wa-model", LLM_PRESETS.deepseek.model));
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"none" | "success" | "fail">("none");
  const [testError, setTestError] = useState("");

  // ===== 搜索引擎 API =====
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchProvider, setSearchProvider] = useState(ls("wa-search-provider", "tavily"));
  const [searchKey, setSearchKey] = useState(ls("wa-search-key", ""));
  const [searchBase, setSearchBase] = useState(ls("wa-search-base", SEARCH_PRESETS.tavily.base));
  const [showSearchKey, setShowSearchKey] = useState(false);

  // ===== 图片生成 API =====
  const [imageExpanded, setImageExpanded] = useState(false);
  const [imageProvider, setImageProvider] = useState(ls("wa-image-provider", "openai_dalle"));
  const [imageKey, setImageKey] = useState(ls("wa-image-key", ""));
  const [imageBase, setImageBase] = useState(ls("wa-image-base", IMAGE_PRESETS.openai_dalle.base));
  const [imageModel, setImageModel] = useState(ls("wa-image-model", IMAGE_PRESETS.openai_dalle.model));
  const [showImageKey, setShowImageKey] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [themePref, setThemePref] = useState<ThemePref>(
    (ls("wa-theme-pref", "system") as ThemePref)
  );

  // 服务商切换时自动填充
  const handleLlmProviderChange = (key: string) => {
    setLlmProvider(key);
    const preset = LLM_PRESETS[key];
    if (preset && key !== "custom") {
      setApiBase(preset.base);
      setModel(preset.model);
    }
  };
  const handleSearchProviderChange = (key: string) => {
    setSearchProvider(key);
    const preset = SEARCH_PRESETS[key];
    if (preset && key !== "custom") setSearchBase(preset.base);
  };
  const handleImageProviderChange = (key: string) => {
    setImageProvider(key);
    const preset = IMAGE_PRESETS[key];
    if (preset && key !== "custom") {
      setImageBase(preset.base);
      setImageModel(preset.model);
    }
  };

  const applyTheme = (pref: ThemePref) => {
    setThemePref(pref);
    localStorage.setItem("wa-theme-pref", pref);
    let actual: "light" | "dark";
    if (pref === "system") {
      actual = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      localStorage.removeItem("wa-theme");
    } else {
      actual = pref;
      localStorage.setItem("wa-theme", pref);
    }
    document.documentElement.classList.toggle("dark", actual === "dark");
  };

  const handleTest = async () => {
    if (!apiKey || !apiBase) return;
    setTesting(true);
    setTestResult("none");
    setTestError("");
    try {
      const res = await fetch(`${apiBase}/v1/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "测试" }],
          max_tokens: 5,
        }),
      });
      if (res.ok) {
        setTestResult("success");
      } else {
        const data = await res.json().catch(() => ({}));
        setTestResult("fail");
        setTestError(data?.error?.message || `HTTP ${res.status}`);
      }
    } catch (err: unknown) {
      setTestResult("fail");
      setTestError(err instanceof Error ? err.message : "网络错误");
    } finally {
      setTesting(false);
    }
  };

  const handleSaveLlm = () => {
    localStorage.setItem("wa-llm-provider", llmProvider);
    localStorage.setItem("wa-api-key", apiKey);
    localStorage.setItem("wa-api-base", apiBase);
    localStorage.setItem("wa-model", model);
  };

  const handleSaveSearch = () => {
    localStorage.setItem("wa-search-provider", searchProvider);
    localStorage.setItem("wa-search-key", searchKey);
    localStorage.setItem("wa-search-base", searchBase);
  };

  const handleSaveImage = () => {
    localStorage.setItem("wa-image-provider", imageProvider);
    localStorage.setItem("wa-image-key", imageKey);
    localStorage.setItem("wa-image-base", imageBase);
    localStorage.setItem("wa-image-model", imageModel);
  };

  const handleDelete = () => {
    if (username) localStorage.removeItem(`wa-user-${username}`);
    localStorage.removeItem("wa-username");
    localStorage.removeItem("wa-llm-provider");
    localStorage.removeItem("wa-api-key");
    localStorage.removeItem("wa-api-base");
    localStorage.removeItem("wa-model");
    localStorage.removeItem("wa-search-provider");
    localStorage.removeItem("wa-search-key");
    localStorage.removeItem("wa-search-base");
    localStorage.removeItem("wa-image-provider");
    localStorage.removeItem("wa-image-key");
    localStorage.removeItem("wa-image-base");
    localStorage.removeItem("wa-image-model");
    logout();
    router.push("/login");
  };

  const themeOptions: { key: ThemePref; label: string; icon: typeof Sun }[] = [
    { key: "light", label: "浅色", icon: Sun },
    { key: "dark", label: "深色", icon: Moon },
    { key: "system", label: "跟随系统", icon: Monitor },
  ];

  // 通用密码输入框组件
  function KeyInput({
    value, onChange, show, toggle, placeholder,
  }: {
    value: string; onChange: (v: string) => void;
    show: boolean; toggle: () => void; placeholder: string;
  }) {
    return (
      <div style={{ position: "relative" }}>
        <input
          className="wa-input"
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ paddingRight: 40 }}
        />
        <button
          type="button"
          onClick={toggle}
          style={{
            position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
            border: "none", background: "transparent", cursor: "pointer",
            color: "var(--wa-muted-foreground)", display: "flex", padding: 4,
          }}
          aria-label="显示/隐藏"
        >
          {show ? <X size={16} /> : <Check size={16} />}
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--wa-background)" }}>
      {/* Header */}
      <header
        style={{
          height: 52, display: "flex", alignItems: "center", gap: 8,
          padding: "0 16px", borderBottom: "1px solid var(--wa-border)",
          background: "var(--wa-glass-bg)", backdropFilter: "blur(12px) saturate(150%)",
        }}
      >
        <button className="wa-icon-btn" onClick={() => router.back()} aria-label="返回">
          <ArrowLeft size={18} />
        </button>
        <h1 style={{ fontSize: 16, fontWeight: 700 }}>设置</h1>
      </header>

      {/* Content */}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "24px 16px" }}>
        {/* ===== LLM API 配置 ===== */}
        <div className="wa-card-elevated" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>LLM 大模型 API</h2>
          <p className="wa-text-sm wa-muted" style={{ marginBottom: 16 }}>
            必填。用于对话、扮演、试写作、摘要，支持 OpenAI 兼容协议。
          </p>

          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>服务商</label>
            <select className="wa-select" value={llmProvider} onChange={(e) => handleLlmProviderChange(e.target.value)}>
              {Object.entries(LLM_PRESETS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API 地址</label>
            <input className="wa-input" type="text" value={apiBase} onChange={(e) => setApiBase(e.target.value)} placeholder="https://api.deepseek.com" />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API Key</label>
            <KeyInput value={apiKey} onChange={setApiKey} show={showKey} toggle={() => setShowKey(!showKey)} placeholder="sk-..." />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>模型名</label>
            <input className="wa-input" type="text" value={model} onChange={(e) => setModel(e.target.value)} placeholder="deepseek-chat" />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button className="wa-btn wa-btn-secondary" onClick={handleTest} disabled={testing || !apiKey}>
              {testing && <Loader2 size={16} className="animate-spin" />}
              {testing ? "测试中..." : "测试连通性"}
            </button>
            <button className="wa-btn wa-btn-primary" onClick={handleSaveLlm}>保存</button>
            {testResult === "success" && (
              <span className="wa-text-sm" style={{ color: "var(--state-success)", display: "flex", alignItems: "center", gap: 4 }}>
                <Check size={14} /> 连接成功
              </span>
            )}
            {testResult === "fail" && (
              <span className="wa-text-sm" style={{ color: "var(--state-error)", display: "flex", alignItems: "center", gap: 4 }}>
                <X size={14} /> {testError || "连接失败"}
              </span>
            )}
          </div>
        </div>

        {/* ===== 搜索引擎 API（可选） ===== */}
        <div className="wa-card-elevated" style={{ padding: 0, marginBottom: 16, overflow: "hidden" }}>
          {/* 折叠头 */}
          <button
            onClick={() => setSearchExpanded(!searchExpanded)}
            style={{
              width: "100%", padding: "16px 24px", border: "none",
              background: "transparent", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              color: "var(--wa-foreground)", fontSize: 16, fontWeight: 700,
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Search size={18} style={{ color: "var(--wa-muted-foreground)" }} />
              搜索引擎 API
              <span className="wa-text-xs wa-muted" style={{ fontWeight: 400 }}>（可选）</span>
              {searchKey && <span style={{ fontSize: 12, color: "var(--state-success)", fontWeight: 600 }}>已配置</span>}
            </span>
            {searchExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>

          {searchExpanded && (
            <div className="wa-anim-fade-in" style={{ padding: "0 24px 24px" }}>
              <p className="wa-text-sm wa-muted" style={{ marginBottom: 16 }}>
                可选。用于 AI 联网查资料、考证，增强知识广度。
              </p>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>服务商</label>
                <select className="wa-select" value={searchProvider} onChange={(e) => handleSearchProviderChange(e.target.value)}>
                  {Object.entries(SEARCH_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API 地址</label>
                <input className="wa-input" type="text" value={searchBase} onChange={(e) => setSearchBase(e.target.value)} placeholder="https://api.tavily.com" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API Key</label>
                <KeyInput value={searchKey} onChange={setSearchKey} show={showSearchKey} toggle={() => setShowSearchKey(!showSearchKey)} placeholder="tvly-..." />
              </div>

              <button className="wa-btn wa-btn-primary" onClick={handleSaveSearch}>保存</button>
            </div>
          )}
        </div>

        {/* ===== 图片生成 API（可选） ===== */}
        <div className="wa-card-elevated" style={{ padding: 0, marginBottom: 16, overflow: "hidden" }}>
          {/* 折叠头 */}
          <button
            onClick={() => setImageExpanded(!imageExpanded)}
            style={{
              width: "100%", padding: "16px 24px", border: "none",
              background: "transparent", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              color: "var(--wa-foreground)", fontSize: 16, fontWeight: 700,
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Image size={18} style={{ color: "var(--wa-muted-foreground)" }} />
              图片生成 API
              <span className="wa-text-xs wa-muted" style={{ fontWeight: 400 }}>（可选）</span>
              {imageKey && <span style={{ fontSize: 12, color: "var(--state-success)", fontWeight: 600 }}>已配置</span>}
            </span>
            {imageExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>

          {imageExpanded && (
            <div className="wa-anim-fade-in" style={{ padding: "0 24px 24px" }}>
              <p className="wa-text-sm wa-muted" style={{ marginBottom: 16 }}>
                可选。用于生成人物立绘、场景图。
              </p>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>服务商</label>
                <select className="wa-select" value={imageProvider} onChange={(e) => handleImageProviderChange(e.target.value)}>
                  {Object.entries(IMAGE_PRESETS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API 地址</label>
                <input className="wa-input" type="text" value={imageBase} onChange={(e) => setImageBase(e.target.value)} placeholder="https://api.openai.com" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>API Key</label>
                <KeyInput value={imageKey} onChange={setImageKey} show={showImageKey} toggle={() => setShowImageKey(!showImageKey)} placeholder="sk-..." />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>模型名</label>
                <input className="wa-input" type="text" value={imageModel} onChange={(e) => setImageModel(e.target.value)} placeholder="dall-e-3" />
              </div>

              <button className="wa-btn wa-btn-primary" onClick={handleSaveImage}>保存</button>
            </div>
          )}
        </div>

        {/* ===== 外观 ===== */}
        <div className="wa-card-elevated" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>外观</h2>
          <div style={{ display: "flex", gap: 8 }}>
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = themePref === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => applyTheme(opt.key)}
                  className="wa-btn"
                  style={{
                    background: active ? "var(--wa-primary)" : "transparent",
                    color: active ? "#FFFFFF" : "var(--wa-foreground)",
                    border: active ? "none" : "1px solid var(--wa-border)",
                  }}
                >
                  <Icon size={16} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ===== 数据管理 ===== */}
        <div className="wa-card-elevated" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>数据管理</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="wa-btn wa-btn-secondary"
              onClick={() => {
                const data = JSON.stringify(localStorage, null, 2);
                const blob = new Blob([data], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "worldview-backup.json";
                a.click();
              }}
            >
              <Download size={16} />
              下载数据备份 (JSON)
            </button>
            <button
              className="wa-btn wa-btn-secondary"
              onClick={() => {
                const md = "# WorldviewAssistance 备份\n\n> 导出时间: " + new Date().toLocaleString("zh");
                const blob = new Blob([md], { type: "text/markdown" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "worldview-backup.md";
                a.click();
              }}
            >
              <Download size={16} />
              下载可读版本 (Markdown)
            </button>
            <button className="wa-btn wa-btn-danger" onClick={() => setShowDeleteConfirm(true)}>
              <Trash2 size={16} />
              删除当前账户
            </button>
          </div>
        </div>

        {/* ===== 法律 ===== */}
        <div className="wa-card-elevated" style={{ padding: 24, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>法律</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="wa-btn wa-btn-ghost" onClick={() => router.push("/legal")}>
              <Shield size={16} />
              查看使用条款
            </button>
          </div>
        </div>
      </div>

      {/* Delete confirm modal */}
      {showDeleteConfirm && (
        <div
          style={{
            position: "fixed", inset: 0, background: "var(--wa-scrim)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
          }}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="wa-card-elevated wa-anim-fade-up"
            style={{ maxWidth: 400, width: "90%", padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: "var(--state-error)" }}>
              确认删除账户？
            </h3>
            <p className="wa-text-sm" style={{ marginBottom: 20, lineHeight: 1.6 }}>
              此操作不可撤销，将永久删除你的本地账户和所有创作数据。
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className="wa-btn wa-btn-secondary" onClick={() => setShowDeleteConfirm(false)}>取消</button>
              <button className="wa-btn wa-btn-danger" onClick={handleDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
