"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (!localStorage.getItem("wa-legal-agreed")) {
      router.replace("/legal");
    } else {
      const stored = localStorage.getItem("wa-username");
      if (stored) {
        router.replace("/workspace");
      } else {
        router.replace("/login");
      }
    }
  }, [router]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--wa-background)",
      }}
    >
      <p className="wa-muted">加载中...</p>
    </div>
  );
}
