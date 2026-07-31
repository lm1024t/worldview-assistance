"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { useAuthStore } from "@/store";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // 已同意条款？
    if (!localStorage.getItem("wa-legal-agreed")) {
      router.replace("/legal");
      return;
    }
    // 已登录？
    const stored = localStorage.getItem("wa-username");
    if (stored) {
      login(stored);
      router.replace("/workspace");
    }
  }, [router, login]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim()) {
      setError("请输入用户名");
      return;
    }
    if (password.length < 4) {
      setError("密码至少 4 位");
      return;
    }
    if (mode === "register" && password !== confirm) {
      setError("两次密码不一致");
      return;
    }

    // 简单本地账户：存用户名（纯前端，密码不校验，仅隔离数据空间）
    if (mode === "register") {
      // 检查用户名是否已存在
      const existing = localStorage.getItem(`wa-user-${username}`);
      if (existing) {
        setError("用户名已存在");
        return;
      }
      // 存储密码哈希（简单哈希，非安全级别）
      const hash = btoa(password);
      localStorage.setItem(`wa-user-${username}`, JSON.stringify({ hash }));
    } else {
      const stored = localStorage.getItem(`wa-user-${username}`);
      if (!stored) {
        setError("用户名不存在，请先注册");
        return;
      }
      const { hash } = JSON.parse(stored);
      if (btoa(password) !== hash) {
        setError("密码错误");
        return;
      }
    }

    localStorage.setItem("wa-username", username);
    login(username);
    router.push("/workspace");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "var(--wa-background)",
      }}
    >
      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: "var(--wa-primary)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <BookOpen size={28} color="#FFFFFF" />
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>WorldviewAssistance</h1>
        <p className="wa-text-sm wa-muted">小说世界观构建辅助工具</p>
      </div>

      {/* Card */}
      <div className="wa-glass wa-anim-fade-up" style={{ maxWidth: 400, width: "100%", padding: 32 }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 0, marginBottom: 24, borderBottom: "1px solid var(--wa-border)" }}>
          <button
            onClick={() => setMode("login")}
            style={{
              flex: 1,
              padding: "10px 0",
              border: "none",
              background: "transparent",
              fontSize: 14,
              fontWeight: 600,
              color: mode === "login" ? "var(--wa-primary)" : "var(--wa-muted-foreground)",
              borderBottom: mode === "login" ? "2px solid var(--wa-primary)" : "2px solid transparent",
              cursor: "pointer",
            }}
          >
            登录
          </button>
          <button
            onClick={() => setMode("register")}
            style={{
              flex: 1,
              padding: "10px 0",
              border: "none",
              background: "transparent",
              fontSize: 14,
              fontWeight: 600,
              color: mode === "register" ? "var(--wa-primary)" : "var(--wa-muted-foreground)",
              borderBottom: mode === "register" ? "2px solid var(--wa-primary)" : "2px solid transparent",
              cursor: "pointer",
            }}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
              用户名
            </label>
            <input
              className="wa-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              autoComplete="username"
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
              密码
            </label>
            <div style={{ position: "relative" }}>
              <input
                className="wa-input"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                style={{ paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "var(--wa-muted-foreground)",
                  display: "flex",
                  padding: 4,
                }}
                aria-label="显示/隐藏密码"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div style={{ marginBottom: 16 }}>
              <label className="wa-text-sm" style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                确认密码
              </label>
              <input
                className="wa-input"
                type={showPwd ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="请再次输入密码"
                autoComplete="new-password"
              />
            </div>
          )}

          {/* Warning */}
          <div
            style={{
              display: "flex",
              gap: 8,
              padding: "10px 12px",
              background: "rgba(245, 158, 11, 0.1)",
              border: "1px solid rgba(245, 158, 11, 0.3)",
              borderRadius: 8,
              marginBottom: 16,
            }}
          >
            <AlertTriangle size={16} style={{ color: "var(--state-warning)", flexShrink: 0, marginTop: 2 }} />
            <span className="wa-text-sm" style={{ color: "var(--wa-foreground)" }}>
              忘记密码将无法找回数据，请妥善保管并定期备份
            </span>
          </div>

          {error && (
            <p className="wa-text-sm" style={{ color: "var(--state-error)", marginBottom: 12 }}>
              {error}
            </p>
          )}

          <button type="submit" className="wa-btn wa-btn-primary" style={{ width: "100%" }}>
            {mode === "login" ? "登录" : "注册"}
          </button>
        </form>
      </div>

      <p className="wa-text-sm wa-muted" style={{ marginTop: 16 }}>
        首次使用？请先阅读{" "}
        <a href="/legal" style={{ color: "var(--wa-primary)" }}>
          使用条款
        </a>
      </p>
    </div>
  );
}
