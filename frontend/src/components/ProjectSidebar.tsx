"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Settings, FolderOpen, Check, X, Trash2, Pencil } from "lucide-react";
import { useProjectStore, useUIStore, type Project } from "@/store";

function formatTime(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;
  return new Date(ts).toLocaleDateString("zh");
}

function ProjectEmpty() {
  const { addProject, setCurrentProject } = useProjectStore();
  const { openWorldviewInit } = useUIStore();

  const handleFirst = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: "我的第一个项目",
      updatedAt: Date.now(),
    };
    addProject(newProject);
    setCurrentProject(newProject.id);
    openWorldviewInit();
  };

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: "var(--wa-muted)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 10,
        }}
      >
        <FolderOpen size={24} style={{ color: "var(--wa-muted-foreground)" }} />
      </div>
      <p className="wa-text-sm wa-muted" style={{ marginBottom: 12, lineHeight: 1.5 }}>
        还没有项目
      </p>
      <button className="wa-btn wa-btn-primary" style={{ fontSize: 13 }} onClick={handleFirst}>
        <Plus size={14} />
        创建第一个项目
      </button>
    </div>
  );
}

// 可编辑项目名的小组件
function ProjectName({
  project,
  active,
  onActivate,
}: {
  project: Project;
  active: boolean;
  onActivate: () => void;
}) {
  const { renameProject, deleteProject, setCurrentProject } = useProjectStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [showMenu, setShowMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  useEffect(() => {
    if (!showMenu) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showMenu]);

  const commit = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== project.name) {
      renameProject(project.id, trimmed);
    } else {
      setName(project.name);
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <div
        style={{
          padding: 12,
          borderRadius: 8,
          borderLeft: "3px solid var(--wa-primary)",
          background: "var(--wa-primary-50)",
          display: "flex",
          alignItems: "center",
          gap: 4,
        }}
      >
        <input
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setName(project.name);
              setEditing(false);
            }
          }}
          onBlur={commit}
          style={{
            flex: 1,
            border: "1px solid var(--wa-primary)",
            borderRadius: 4,
            padding: "4px 8px",
            fontSize: 14,
            fontWeight: 600,
            background: "var(--wa-background)",
            color: "var(--wa-foreground)",
            outline: "none",
          }}
        />
        <button
          className="wa-icon-btn"
          style={{ width: 24, height: 24 }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={commit}
        >
          <Check size={14} />
        </button>
        <button
          className="wa-icon-btn"
          style={{ width: 24, height: 24 }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setName(project.name);
            setEditing(false);
          }}
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={onActivate}
      onDoubleClick={() => setEditing(true)}
      style={{
        padding: 12,
        borderRadius: 8,
        cursor: "pointer",
        transition: "background 150ms ease",
        borderLeft: active ? "3px solid var(--wa-primary)" : "3px solid transparent",
        background: active ? "var(--wa-primary-50)" : "transparent",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.background = "var(--wa-muted)";
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.background = "transparent";
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: active ? 700 : 600,
          color: active ? "var(--wa-foreground)" : "var(--wa-muted-foreground)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {project.name}
        </span>
        <button
          className="wa-icon-btn"
          style={{ width: 20, height: 20, opacity: 0.5, flexShrink: 0 }}
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          aria-label="更多操作"
        >
          <Settings size={12} />
        </button>
      </div>
      <div className="wa-text-xs wa-muted" style={{ marginTop: 2 }}>
        更新于{formatTime(project.updatedAt)}
      </div>

      {/* 右键菜单 */}
      {showMenu && (
        <div
          ref={menuRef}
          className="wa-anim-fade-in"
          style={{
            position: "absolute",
            right: 4,
            top: 36,
            zIndex: 100,
            background: "var(--wa-card-solid)",
            border: "1px solid var(--wa-border)",
            borderRadius: 8,
            boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
            padding: 4,
            minWidth: 100,
          }}
        >
          <button
            className="wa-btn wa-btn-ghost"
            style={{ width: "100%", height: 30, fontSize: 12, justifyContent: "flex-start" }}
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(false);
              setEditing(true);
            }}
          >
            <Pencil size={12} /> 重命名
          </button>
          <button
            className="wa-btn wa-btn-ghost"
            style={{ width: "100%", height: 30, fontSize: 12, justifyContent: "flex-start", color: "var(--state-error)" }}
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(false);
              if (confirm(`确认删除项目「${project.name}」？该项目下所有内容将一并删除。`)) {
                deleteProject(project.id);
              }
            }}
          >
            <Trash2 size={12} /> 删除
          </button>
        </div>
      )}
    </div>
  );
}

export function ProjectSidebar() {
  const router = useRouter();
  const { projects, currentProjectId, addProject, setCurrentProject } = useProjectStore();
  const { openWorldviewInit } = useUIStore();

  const currentId = currentProjectId || projects[0]?.id;

  const handleNew = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name: `新项目 ${projects.length + 1}`,
      updatedAt: Date.now(),
    };
    addProject(newProject);
    setCurrentProject(newProject.id);
    openWorldviewInit(); // 新建项目后弹出世界观初始化弹窗
  };

  return (
    <aside
      style={{
        width: 200,
        flexShrink: 0,
        background: "var(--wa-sidebar-bg)",
        borderRight: "1px solid var(--wa-border)",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
      }}
      className="wa-project-sidebar"
    >
      {/* New project */}
      <div style={{ padding: 12, borderBottom: "1px solid var(--wa-border)", flexShrink: 0 }}>
        <button className="wa-btn wa-btn-secondary" style={{ width: "100%" }} onClick={handleNew}>
          <Plus size={16} />
          新建项目
        </button>
      </div>

      {/* Project list */}
      {projects.length === 0 ? (
        <ProjectEmpty />
      ) : (
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 8,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {projects.map((p) => (
            <ProjectName
              key={p.id}
              project={p}
              active={p.id === currentId}
              onActivate={() => setCurrentProject(p.id)}
            />
          ))}
        </div>
      )}

      {/* Settings */}
      <div style={{ padding: 12, borderTop: "1px solid var(--wa-border)", flexShrink: 0 }}>
        <button
          className="wa-btn wa-btn-ghost"
          style={{ width: "100%" }}
          onClick={() => router.push("/settings")}
        >
          <Settings size={16} />
          设置
        </button>
      </div>
    </aside>
  );
}
