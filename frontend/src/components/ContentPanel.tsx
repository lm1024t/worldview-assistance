"use client";

import { useState, useEffect, type ReactNode } from "react";
import {
  Globe, Users, Clock, ListChecks, Bookmark, Sparkles,
  Plus, Trash2, BookOpen, Check, X, Circle,
} from "lucide-react";
import {
  useUIStore, useProjectStore, useContentStore,
  type TabKey, type ContentItem, type ExcerptTag, type OutlineStatus,
  EXCERPT_TAGS, BUILTIN_PROMPTS,
} from "@/store";

const TAB_META: Record<TabKey, { title: string; icon: typeof Globe; actionLabel?: string; placeholder: string }> = {
  worldview: { title: "世界观", icon: Globe, actionLabel: "开始填写世界观", placeholder: "输入世界观设定标题，如：魔法体系" },
  characters: { title: "人物", icon: Users, actionLabel: "创建人物", placeholder: "输入人物名称" },
  timeline: { title: "时间线", icon: Clock, actionLabel: "添加事件", placeholder: "输入事件名称" },
  outline: { title: "大纲", icon: ListChecks, actionLabel: "添加条目", placeholder: "输入大纲条目" },
  excerpts: { title: "摘录", icon: Bookmark, actionLabel: "添加摘录", placeholder: "输入摘录标题" },
  prompts: { title: "提示词", icon: Sparkles, actionLabel: "新建提示词", placeholder: "输入提示词名称" },
};

export function ContentPanel() {
  const { activeTab } = useUIStore();
  const meta = TAB_META[activeTab];
  const Icon = meta.icon;
  const { projects, currentProjectId } = useProjectStore();
  const { items, addItem, updateItem, deleteItem } = useContentStore();

  // 编辑状态（通用）
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  // 各类型专属编辑字段
  const [editTimeLabel, setEditTimeLabel] = useState("");
  const [editStatus, setEditStatus] = useState<OutlineStatus>("todo");
  const [editTag, setEditTag] = useState<ExcerptTag>("custom");
  const [editSource, setEditSource] = useState("");

  // 创建状态
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTimeLabel, setNewTimeLabel] = useState("");
  const [newTag, setNewTag] = useState<ExcerptTag>("custom");

  // 摘录标签筛选
  const [tagFilter, setTagFilter] = useState<ExcerptTag | "all">("all");

  // 内置提示词展开（只读查看）
  const [expandedBuiltin, setExpandedBuiltin] = useState<string | null>(null);

  const projectId = currentProjectId || projects[0]?.id || "";
  const tabItems = items.filter((i) => i.projectId === projectId && i.category === activeTab);

  // 切换 tab 时重置临时状态
  useEffect(() => {
    setCreating(false);
    setEditingId(null);
    setNewTitle("");
    setNewContent("");
    setNewTimeLabel("");
    setNewTag("custom");
    setTagFilter("all");
    setExpandedBuiltin(null);
  }, [activeTab]);

  // 内置提示词初始化：首次渲染时若不存在则创建
  useEffect(() => {
    if (!projectId) return;
    const existingPrompts = items.filter((i) => i.projectId === projectId && i.category === "prompts");
    BUILTIN_PROMPTS.forEach((bp, idx) => {
      if (!existingPrompts.some((ep) => ep.promptType === bp.promptType)) {
        addItem({
          id: `builtin-${bp.promptType}-${projectId}`,
          projectId,
          ...bp,
          createdAt: Date.now() - idx,
          updatedAt: Date.now() - idx,
        });
      }
    });
  }, [projectId, items, addItem]);

  // ===== 创建 =====
  const handleCreate = () => {
    if (!newTitle.trim() || !projectId) return;
    const base: ContentItem = {
      id: Date.now().toString(),
      projectId,
      title: newTitle.trim(),
      content: newContent.trim(),
      category: activeTab,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    if (activeTab === "timeline") {
      base.timeLabel = newTimeLabel.trim();
    } else if (activeTab === "excerpts") {
      base.tag = newTag;
      base.source = "";
    } else if (activeTab === "outline") {
      base.status = "todo";
    } else if (activeTab === "prompts") {
      base.promptType = "custom";
      base.enabled = true;
    }
    addItem(base);

    setNewTitle("");
    setNewContent("");
    setNewTimeLabel("");
    setNewTag("custom");
    setCreating(false);

    // 提示词创建后不进入编辑模式（保持列表视图）
    if (activeTab !== "prompts") {
      setEditingId(base.id);
      setEditTitle(base.title);
      setEditContent(base.content);
      if (activeTab === "timeline") setEditTimeLabel(base.timeLabel || "");
      if (activeTab === "outline") setEditStatus(base.status || "todo");
      if (activeTab === "excerpts") {
        setEditTag(base.tag || "custom");
        setEditSource("");
      }
    }
  };

  const startEdit = (item: ContentItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditContent(item.content);
    setEditTimeLabel(item.timeLabel || "");
    setEditStatus(item.status || "todo");
    setEditTag(item.tag || "custom");
    setEditSource(item.source || "");
  };

  const handleSave = (id: string) => {
    const patch: Partial<ContentItem> = {
      title: editTitle.trim() || "未命名",
      content: editContent,
    };
    if (activeTab === "timeline") patch.timeLabel = editTimeLabel.trim();
    if (activeTab === "outline") patch.status = editStatus;
    if (activeTab === "excerpts") {
      patch.tag = editTag;
      patch.source = editSource.trim();
    }
    updateItem(id, patch);
    setEditingId(null);
  };

  return (
    <aside
      style={{
        width: 360,
        flexShrink: 0,
        borderLeft: "1px solid var(--wa-border)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "var(--wa-background)",
      }}
      className="wa-content-panel"
    >
      {/* Header */}
      <header
        style={{
          height: 52,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          borderBottom: "1px solid var(--wa-border)",
          background: "var(--wa-glass-bg)",
          backdropFilter: "blur(12px) saturate(150%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon size={16} style={{ color: "var(--wa-primary)" }} />
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>{meta.title}</h2>
          {tabItems.length > 0 && (
            <span className="wa-text-xs wa-muted" style={{ background: "var(--wa-muted)", padding: "2px 8px", borderRadius: 10 }}>
              {tabItems.length}
            </span>
          )}
        </div>
        {meta.actionLabel && !creating && (
          <button
            className="wa-icon-btn"
            onClick={() => setCreating(true)}
            aria-label={meta.actionLabel}
            title={meta.actionLabel}
          >
            <Plus size={16} />
          </button>
        )}
      </header>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        {/* 创建表单 */}
        {creating && (
          <div className="wa-anim-fade-in" style={{ marginBottom: 12, padding: 12, background: "var(--wa-card-solid)", border: "1px solid var(--wa-primary)", borderRadius: 8 }}>
            {activeTab === "timeline" && (
              <input
                className="wa-input"
                autoFocus
                placeholder="时间标签，如：第一纪元"
                value={newTimeLabel}
                onChange={(e) => setNewTimeLabel(e.target.value)}
                style={{ marginBottom: 8 }}
              />
            )}
            <input
              className="wa-input"
              autoFocus={activeTab !== "timeline"}
              placeholder={meta.placeholder}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && activeTab !== "excerpts" && activeTab !== "prompts") handleCreate();
                if (e.key === "Escape") { setCreating(false); setNewTitle(""); setNewContent(""); setNewTimeLabel(""); }
              }}
              style={{ marginBottom: 8 }}
            />
            {(activeTab === "excerpts" || activeTab === "prompts") && (
              <textarea
                className="wa-input"
                placeholder={activeTab === "excerpts" ? "摘录内容..." : "提示词内容..."}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                rows={4}
                style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
              />
            )}
            {activeTab === "excerpts" && (
              <select
                className="wa-select"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value as ExcerptTag)}
                style={{ marginBottom: 8, height: 36 }}
              >
                {(Object.keys(EXCERPT_TAGS) as ExcerptTag[]).map((t) => (
                  <option key={t} value={t}>
                    {EXCERPT_TAGS[t].emoji} {EXCERPT_TAGS[t].label}
                  </option>
                ))}
              </select>
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button className="wa-btn wa-btn-primary" style={{ height: 30, fontSize: 12 }} onClick={handleCreate}>
                <Check size={14} /> 确认
              </button>
              <button className="wa-btn wa-btn-ghost" style={{ height: 30, fontSize: 12 }} onClick={() => { setCreating(false); setNewTitle(""); setNewContent(""); setNewTimeLabel(""); }}>
                <X size={14} /> 取消
              </button>
            </div>
          </div>
        )}

        {/* 列表区域 */}
        {tabItems.length === 0 && !creating ? (
          <EmptyState
            icon={meta.icon}
            title={getEmptyTitle(activeTab)}
            desc={getEmptyDesc(activeTab)}
            actionLabel={meta.actionLabel}
            onAction={() => setCreating(true)}
          />
        ) : (
          renderList()
        )}
      </div>
    </aside>
  );

  // ===== 按 tab 分发渲染列表 =====
  function renderList() {
    switch (activeTab) {
      case "timeline":
        return <TimelineList />;
      case "outline":
        return <OutlineList />;
      case "excerpts":
        return <ExcerptsList />;
      case "prompts":
        return <PromptsList />;
      default:
        return <SimpleList />;
    }
  }

  // ===== 通用列表（worldview / characters）=====
  function SimpleList() {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {tabItems.map((item) => (
          <div
            key={item.id}
            style={{
              background: "var(--wa-card-solid)",
              border: "1px solid var(--wa-border)",
              borderRadius: 8,
              overflow: "hidden",
            }}
          >
            {editingId === item.id ? (
              <EditModeCommon item={item} />
            ) : (
              <div
                style={{ padding: 12, cursor: "pointer" }}
                onClick={() => startEdit(item)}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--wa-muted)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "var(--wa-foreground)" }}>{item.title}</span>
                  <button
                    className="wa-icon-btn"
                    style={{ width: 24, height: 24, opacity: 0.4 }}
                    onClick={(e) => { e.stopPropagation(); if (confirm("确认删除？")) deleteItem(item.id); }}
                    aria-label="删除"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                {item.content && (
                  <p className="wa-text-sm wa-muted" style={{ lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{item.content}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // ===== 时间线（垂直时间轴）=====
  function TimelineList() {
    return (
      <div style={{ position: "relative", paddingLeft: 24 }}>
        <div style={{ position: "absolute", left: 7, top: 0, bottom: 0, width: 2, background: "var(--wa-border)" }} />
        {tabItems.map((item) => (
          <div key={item.id} style={{ position: "relative", marginBottom: 16 }}>
            <div
              style={{
                position: "absolute",
                left: -24,
                top: 4,
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: "var(--wa-primary)",
                border: "3px solid var(--wa-background)",
              }}
            />
            {editingId === item.id ? (
              <div style={{ background: "var(--wa-card-solid)", border: "1px solid var(--wa-primary)", borderRadius: 8, padding: 12 }}>
                <input
                  className="wa-input"
                  value={editTimeLabel}
                  onChange={(e) => setEditTimeLabel(e.target.value)}
                  placeholder="时间标签，如：第一纪元"
                  style={{ marginBottom: 8, color: "var(--wa-primary)", fontWeight: 600 }}
                />
                <input
                  className="wa-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="事件标题"
                  style={{ marginBottom: 8, fontWeight: 600 }}
                />
                <textarea
                  className="wa-input"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder="详细内容..."
                  rows={4}
                  style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="wa-btn wa-btn-primary" style={{ height: 28, fontSize: 12 }} onClick={() => handleSave(item.id)}>
                    <Check size={14} /> 保存
                  </button>
                  <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={() => setEditingId(null)}>
                    <X size={14} /> 取消
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: "var(--wa-card-solid)",
                  border: "1px solid var(--wa-border)",
                  borderRadius: 8,
                  padding: 12,
                  cursor: "pointer",
                }}
                onClick={() => startEdit(item)}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--wa-primary)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--wa-border)"; }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  {item.timeLabel ? (
                    <span className="wa-text-xs" style={{ color: "var(--wa-primary)", fontWeight: 600 }}>{item.timeLabel}</span>
                  ) : (
                    <span className="wa-text-xs wa-muted">未指定时间</span>
                  )}
                  <button
                    className="wa-icon-btn"
                    style={{ width: 24, height: 24, opacity: 0.4 }}
                    onClick={(e) => { e.stopPropagation(); if (confirm("确认删除？")) deleteItem(item.id); }}
                    aria-label="删除"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>{item.title}</div>
                {item.content && (
                  <p className="wa-text-sm wa-muted" style={{ marginTop: 4, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{item.content}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // ===== 大纲（进度条 + 状态）=====
  function OutlineList() {
    const doneCount = tabItems.filter((i) => i.status === "done").length;
    const progress = tabItems.length > 0 ? Math.round((doneCount / tabItems.length) * 100) : 0;
    return (
      <div>
        {/* 进度条 */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span className="wa-text-sm wa-muted">完成进度</span>
            <span className="wa-text-sm" style={{ fontWeight: 600, color: "var(--state-success)" }}>{progress}%</span>
          </div>
          <div style={{ height: 6, background: "var(--wa-muted)", borderRadius: 3 }}>
            <div style={{ width: `${progress}%`, height: "100%", background: "var(--state-success)", borderRadius: 3, transition: "width 200ms" }} />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tabItems.map((item) => {
            const status = item.status || "todo";
            return (
              <div
                key={item.id}
                style={{
                  background: "var(--wa-card-solid)",
                  border: "1px solid var(--wa-border)",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                {editingId === item.id ? (
                  <div style={{ padding: 12 }}>
                    <input
                      className="wa-input"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="大纲条目标题"
                      style={{ marginBottom: 8, fontWeight: 600 }}
                    />
                    <textarea
                      className="wa-input"
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="详细内容..."
                      rows={4}
                      style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
                    />
                    <label className="wa-text-sm wa-muted" style={{ display: "block", marginBottom: 4 }}>状态</label>
                    <select
                      className="wa-select"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as OutlineStatus)}
                      style={{ marginBottom: 8, height: 36 }}
                    >
                      <option value="todo">未开始</option>
                      <option value="in_progress">进行中</option>
                      <option value="done">已完成</option>
                    </select>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="wa-btn wa-btn-primary" style={{ height: 28, fontSize: 12 }} onClick={() => handleSave(item.id)}>
                        <Check size={14} /> 保存
                      </button>
                      <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={() => setEditingId(null)}>
                        <X size={14} /> 取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{ padding: 12, cursor: "pointer" }}
                    onClick={() => startEdit(item)}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "var(--wa-muted)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                        <StatusIcon status={status} />
                        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--wa-foreground)", textDecoration: status === "done" ? "line-through" : "none", opacity: status === "done" ? 0.7 : 1 }}>
                          {item.title}
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <select
                          className="wa-select"
                          value={status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => { e.stopPropagation(); updateItem(item.id, { status: e.target.value as OutlineStatus }); }}
                          style={{ width: "auto", height: 26, fontSize: 11, padding: "0 6px" }}
                          aria-label="状态"
                        >
                          <option value="todo">未开始</option>
                          <option value="in_progress">进行中</option>
                          <option value="done">已完成</option>
                        </select>
                        <button
                          className="wa-icon-btn"
                          style={{ width: 24, height: 24, opacity: 0.4 }}
                          onClick={(e) => { e.stopPropagation(); if (confirm("确认删除？")) deleteItem(item.id); }}
                          aria-label="删除"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    {item.content && (
                      <p className="wa-text-sm wa-muted" style={{ marginTop: 4, lineHeight: 1.5, whiteSpace: "pre-wrap", paddingLeft: 22 }}>{item.content}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ===== 摘录（标签筛选 + 卡片）=====
  function ExcerptsList() {
    const filtered = tagFilter === "all" ? tabItems : tabItems.filter((i) => i.tag === tagFilter);
    return (
      <div>
        {/* 标签筛选 */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
          <FilterButton active={tagFilter === "all"} onClick={() => setTagFilter("all")}>
            全部
          </FilterButton>
          {(Object.keys(EXCERPT_TAGS) as ExcerptTag[]).map((t) => (
            <FilterButton key={t} active={tagFilter === t} onClick={() => setTagFilter(t)}>
              {EXCERPT_TAGS[t].emoji} {EXCERPT_TAGS[t].label}
            </FilterButton>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="wa-text-sm wa-muted" style={{ textAlign: "center", padding: 24 }}>
            该分类下暂无摘录
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filtered.map((item) => {
              const tag = item.tag || "custom";
              const tagMeta = EXCERPT_TAGS[tag];
              return (
                <div
                  key={item.id}
                  style={{
                    background: "var(--wa-card-solid)",
                    border: "1px solid var(--wa-border)",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {editingId === item.id ? (
                    <div style={{ padding: 12 }}>
                      <input
                        className="wa-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="摘录标题"
                        style={{ marginBottom: 8, fontWeight: 600 }}
                      />
                      <textarea
                        className="wa-input"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="摘录内容..."
                        rows={4}
                        style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
                      />
                      <label className="wa-text-sm wa-muted" style={{ display: "block", marginBottom: 4 }}>标签</label>
                      <select
                        className="wa-select"
                        value={editTag}
                        onChange={(e) => setEditTag(e.target.value as ExcerptTag)}
                        style={{ marginBottom: 8, height: 36 }}
                      >
                        {(Object.keys(EXCERPT_TAGS) as ExcerptTag[]).map((t) => (
                          <option key={t} value={t}>
                            {EXCERPT_TAGS[t].emoji} {EXCERPT_TAGS[t].label}
                          </option>
                        ))}
                      </select>
                      <label className="wa-text-sm wa-muted" style={{ display: "block", marginBottom: 4 }}>来源</label>
                      <input
                        className="wa-input"
                        value={editSource}
                        onChange={(e) => setEditSource(e.target.value)}
                        placeholder="来源描述，如：第3章对话"
                        style={{ marginBottom: 8 }}
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="wa-btn wa-btn-primary" style={{ height: 28, fontSize: 12 }} onClick={() => handleSave(item.id)}>
                          <Check size={14} /> 保存
                        </button>
                        <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={() => setEditingId(null)}>
                          <X size={14} /> 取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{ padding: 12, cursor: "pointer" }}
                      onClick={() => startEdit(item)}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--wa-primary)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--wa-border)"; }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <span
                          className="wa-text-xs"
                          style={{
                            background: `var(${tagMeta.colorVar})`,
                            color: `var(${tagMeta.colorVar.replace("-bg", "-fg")})`,
                            padding: "2px 8px",
                            borderRadius: 10,
                            fontWeight: 600,
                          }}
                        >
                          {tagMeta.emoji} {tagMeta.label}
                        </span>
                        <button
                          className="wa-icon-btn"
                          style={{ width: 24, height: 24, opacity: 0.4 }}
                          onClick={(e) => { e.stopPropagation(); if (confirm("确认删除？")) deleteItem(item.id); }}
                          aria-label="删除"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--wa-foreground)" }}>{item.title}</div>
                      {item.content && (
                        <p className="wa-text-sm wa-muted" style={{ marginTop: 4, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {item.content}
                        </p>
                      )}
                      {item.source && (
                        <p className="wa-text-xs wa-muted" style={{ marginTop: 6 }}>来源：{item.source}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ===== 提示词（内置 + 自定义）=====
  function PromptsList() {
    const builtinItems = tabItems.filter((i) => i.id.startsWith("builtin-"));
    const customItems = tabItems.filter((i) => !i.id.startsWith("builtin-"));

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* 内置提示词 */}
        {builtinItems.length > 0 && (
          <div>
            <div className="wa-text-xs wa-muted" style={{ fontWeight: 700, letterSpacing: "0.05em", marginBottom: 8, textTransform: "uppercase" }}>
              内置模板
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {builtinItems.map((item) => {
                const expanded = expandedBuiltin === item.id;
                return (
                  <div
                    key={item.id}
                    style={{
                      background: "var(--wa-card-solid)",
                      border: "1px solid var(--wa-border)",
                      borderRadius: 8,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{ padding: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                      onClick={() => setExpandedBuiltin(expanded ? null : item.id)}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--wa-muted)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: "var(--wa-foreground)" }}>{item.title}</span>
                        <span
                          className="wa-text-xs"
                          style={{ background: "var(--wa-muted)", color: "var(--wa-muted-foreground)", padding: "1px 6px", borderRadius: 8, fontWeight: 600, flexShrink: 0 }}
                        >
                          内置
                        </span>
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch enabled={!!item.enabled} onToggle={() => updateItem(item.id, { enabled: !item.enabled })} />
                      </div>
                    </div>
                    {expanded && (
                      <div className="wa-anim-fade-in" style={{ padding: "0 12px 12px" }}>
                        <p className="wa-text-sm" style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, color: "var(--wa-foreground)", background: "var(--wa-muted)", padding: 10, borderRadius: 6 }}>
                          {item.content}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 自定义提示词 */}
        <div>
          <div className="wa-text-xs wa-muted" style={{ fontWeight: 700, letterSpacing: "0.05em", marginBottom: 8, textTransform: "uppercase" }}>
            自定义
          </div>
          {customItems.length === 0 && !creating ? (
            <div className="wa-text-sm wa-muted" style={{ textAlign: "center", padding: 16 }}>
              还没有自定义提示词，点击右上角 + 新建
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {customItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: "var(--wa-card-solid)",
                    border: "1px solid var(--wa-border)",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {editingId === item.id ? (
                    <div style={{ padding: 12 }}>
                      <input
                        className="wa-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="提示词名称"
                        style={{ marginBottom: 8, fontWeight: 600 }}
                      />
                      <textarea
                        className="wa-input"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="提示词内容..."
                        rows={5}
                        style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
                      />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="wa-btn wa-btn-primary" style={{ height: 28, fontSize: 12 }} onClick={() => handleSave(item.id)}>
                          <Check size={14} /> 保存
                        </button>
                        <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={() => setEditingId(null)}>
                          <X size={14} /> 取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{ padding: 12, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
                      onClick={() => startEdit(item)}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--wa-muted)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--wa-foreground)" }}>{item.title}</div>
                        {item.content && (
                          <p className="wa-text-sm wa-muted" style={{ marginTop: 2, display: "-webkit-box", WebkitLineClamp: 1, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                            {item.content}
                          </p>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={(e) => e.stopPropagation()}>
                        <ToggleSwitch enabled={!!item.enabled} onToggle={() => updateItem(item.id, { enabled: !item.enabled })} />
                        <button
                          className="wa-icon-btn"
                          style={{ width: 24, height: 24, opacity: 0.4 }}
                          onClick={() => { if (confirm("确认删除？")) deleteItem(item.id); }}
                          aria-label="删除"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===== 通用编辑模式（worldview / characters）=====
  function EditModeCommon({ item }: { item: ContentItem }) {
    return (
      <div style={{ padding: 12 }}>
        <input
          className="wa-input"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          placeholder="标题"
          style={{ marginBottom: 8, fontWeight: 600 }}
        />
        <textarea
          className="wa-input"
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          placeholder="详细内容..."
          rows={4}
          style={{ marginBottom: 8, resize: "vertical", lineHeight: 1.6, height: "auto" }}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <button className="wa-btn wa-btn-primary" style={{ height: 28, fontSize: 12 }} onClick={() => handleSave(item.id)}>
            <Check size={14} /> 保存
          </button>
          <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={() => setEditingId(null)}>
            <X size={14} /> 取消
          </button>
        </div>
      </div>
    );
  }
}

// ===== 大纲状态图标 =====
function StatusIcon({ status }: { status: OutlineStatus }) {
  if (status === "done") return <Check size={14} style={{ color: "var(--state-success)", flexShrink: 0 }} />;
  if (status === "in_progress") return <Circle size={14} style={{ color: "var(--state-info)", flexShrink: 0 }} />;
  return <Circle size={14} style={{ color: "var(--wa-muted-foreground)", flexShrink: 0 }} />;
}

// ===== 摘录筛选按钮 =====
function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        height: 26,
        padding: "0 10px",
        borderRadius: 13,
        fontSize: 11,
        fontWeight: 600,
        border: "1px solid",
        borderColor: active ? "var(--wa-primary)" : "var(--wa-border)",
        background: active ? "var(--wa-primary)" : "transparent",
        color: active ? "#FFFFFF" : "var(--wa-muted-foreground)",
        transition: "all 150ms ease",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </button>
  );
}

// ===== 提示词启用/禁用开关 =====
function ToggleSwitch({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={enabled ? "禁用" : "启用"}
      title={enabled ? "已启用 - 点击禁用" : "已禁用 - 点击启用"}
      style={{
        width: 36,
        height: 20,
        borderRadius: 10,
        background: enabled ? "var(--state-success)" : "var(--wa-border)",
        position: "relative",
        transition: "background 200ms",
        border: "none",
        flexShrink: 0,
        padding: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 2,
          left: enabled ? 18 : 2,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "white",
          transition: "left 200ms",
        }}
      />
    </button>
  );
}

// ===== 空状态 =====
function EmptyState({
  icon: Icon, title, desc, actionLabel, onAction,
}: {
  icon: typeof Globe; title: string; desc: string; actionLabel?: string; onAction?: () => void;
}) {
  const { reopenOnboarding } = useUIStore();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center", padding: 24 }}>
      <div style={{ width: 56, height: 56, borderRadius: 16, background: "var(--wa-muted)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
        <Icon size={28} style={{ color: "var(--wa-muted-foreground)" }} />
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4, color: "var(--wa-foreground)" }}>{title}</h3>
      <p className="wa-text-sm wa-muted" style={{ marginBottom: 16, lineHeight: 1.5 }}>{desc}</p>
      {actionLabel && onAction && (
        <button className="wa-btn wa-btn-primary" style={{ marginBottom: 8 }} onClick={onAction}>
          <Plus size={16} />
          {actionLabel}
        </button>
      )}
      <button className="wa-btn wa-btn-ghost" style={{ height: 28, fontSize: 12 }} onClick={reopenOnboarding}>
        <BookOpen size={14} /> 查看新手引导
      </button>
    </div>
  );
}

function getEmptyTitle(tab: TabKey): string {
  const map: Record<TabKey, string> = {
    worldview: "还没有世界观设定",
    characters: "还没有人物",
    timeline: "还没有时间线",
    outline: "还没有大纲",
    excerpts: "还没有摘录",
    prompts: "还没有自定义提示词",
  };
  return map[tab];
}

function getEmptyDesc(tab: TabKey): string {
  const map: Record<TabKey, string> = {
    worldview: "开始填写世界观，或通过对话让 AI 帮你构建",
    characters: "创建第一个人物，定义性格与背景",
    timeline: "AI 会从对话中自动提取关键事件",
    outline: "规划创作流程，跟踪已完成步骤",
    excerpts: "在对话中收录关键设定、台词或金句",
    prompts: "创建提示词模板，控制 AI 的行为",
  };
  return map[tab];
}
