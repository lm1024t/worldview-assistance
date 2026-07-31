"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, useUIStore } from "@/store";
import { ProjectSidebar } from "@/components/ProjectSidebar";
import { IconSidebar } from "@/components/IconSidebar";
import { ContentPanel } from "@/components/ContentPanel";
import { DraftEditor } from "@/components/DraftEditor";
import { SearchModal } from "@/components/SearchModal";

export default function DraftPage() {
  const router = useRouter();
  const { isLogin } = useAuthStore();
  const { openSearch } = useUIStore();

  useEffect(() => {
    if (!localStorage.getItem("wa-legal-agreed")) router.replace("/legal");
    const stored = localStorage.getItem("wa-username");
    if (!stored) router.replace("/login");
    else if (!isLogin) useAuthStore.setState({ username: stored, isLogin: true });
  }, [router, isLogin]);

  // ⌘K / Ctrl+K 全局搜索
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
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ display: "flex", flex: "1 1 0%", overflow: "hidden", minHeight: 0 }}>
        <ProjectSidebar />
        <DraftEditor />
        <IconSidebar />
        <ContentPanel />
      </div>
      <SearchModal />
    </div>
  );
}
