"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, useUIStore } from "@/store";
import { ProjectSidebar } from "@/components/ProjectSidebar";
import { ChatArea } from "@/components/ChatArea";
import { IconSidebar } from "@/components/IconSidebar";
import { ContentPanel } from "@/components/ContentPanel";
import { Onboarding } from "@/components/Onboarding";
import { SearchModal } from "@/components/SearchModal";
import { WorldviewInit } from "@/components/WorldviewInit";

export default function WorkspacePage() {
  const router = useRouter();
  const { isLogin, username } = useAuthStore();
  const { showOnboarding, reopenOnboarding, openSearch } = useUIStore();

  useEffect(() => {
    // 检查条款同意
    if (!localStorage.getItem("wa-legal-agreed")) {
      router.replace("/legal");
      return;
    }
    // 检查登录
    const stored = localStorage.getItem("wa-username");
    if (!stored) {
      router.replace("/login");
      return;
    }
    if (!isLogin) {
      // 恢复登录状态
      useAuthStore.setState({ username: stored, isLogin: true });
    }
    // 首次进入显示新手引导
    const seen = localStorage.getItem("wa-onboarding-seen");
    if (!seen) {
      reopenOnboarding();
    }
  }, [router, isLogin, username, reopenOnboarding]);

  // ⌘K / Ctrl+K 全局搜索快捷键
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [openSearch]);

  if (!isLogin) return null;

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flex: "1 1 0%", overflow: "hidden", minHeight: 0 }}>
        <ProjectSidebar />
        <ChatArea />
        <IconSidebar />
        <ContentPanel />
      </div>

      {showOnboarding && <Onboarding />}
      <SearchModal />
      <WorldviewInit />
    </div>
  );
}
