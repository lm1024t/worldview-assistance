import Link from "next/link";
import { Home, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "var(--wa-background)",
      }}
    >
      <div className="wa-glass wa-anim-fade-up" style={{ maxWidth: 420, width: "100%", padding: 40, textAlign: "center" }}>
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
          <Compass size={32} style={{ color: "var(--wa-primary)" }} />
        </div>

        <h1 style={{ fontSize: 48, fontWeight: 800, marginBottom: 4, letterSpacing: "-0.02em" }}>
          404
        </h1>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
          这个页面走丢了
        </h2>
        <p className="wa-text-sm wa-muted" style={{ marginBottom: 24, lineHeight: 1.6 }}>
          你可能输入了错误的地址，或者这个页面已被移走。不如回到熟悉的地方继续创作？
        </p>

        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <Link href="/" className="wa-btn wa-btn-primary" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Home size={16} />
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
