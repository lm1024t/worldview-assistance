"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

// ===== 类型定义 =====
export type TabKey = "worldview" | "characters" | "timeline" | "outline" | "excerpts" | "prompts";

export interface Project {
  id: string;
  name: string;
  updatedAt: number;
}

// 摘录标签类型
export type ExcerptTag = "setting" | "quote" | "gold" | "prompt" | "custom";

// 提示词类型
export type PromptType = "worldview" | "identity" | "style" | "safety" | "custom";

export interface Message {
  id: string;
  role: "user" | "assistant";
  identity: "narrator" | "character" | null;
  characterName?: string;
  content: string;
  timestamp: number;
  suggestions?: string[];
  citations?: string[];
  projectId?: string;
}

// 大纲条目状态
export type OutlineStatus = "done" | "todo" | "in_progress";

// 内容条目（世界观、人物、时间线、大纲、摘录、提示词通用）
export interface ContentItem {
  id: string;
  projectId: string;
  title: string;
  content: string;
  category: string; // TabKey
  // 摘录专属
  tag?: ExcerptTag;
  source?: string; // 来源描述
  // 大纲专属
  status?: OutlineStatus;
  // 时间线专属
  timeLabel?: string;
  // 提示词专属
  promptType?: PromptType;
  enabled?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 草稿章节
export interface DraftChapter {
  id: string;
  projectId: string;
  title: string;
  content: string;
  wordCount: number;
  order: number;
  updatedAt: number;
}

// ===== Auth Store =====
interface AuthState {
  username: string | null;
  isLogin: boolean;
  login: (username: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  username: null,
  isLogin: false,
  login: (username) => set({ username, isLogin: true }),
  logout: () => set({ username: null, isLogin: false }),
}));

// ===== UI Store =====
interface UIState {
  activeTab: TabKey;
  aiAutoSwitch: boolean;
  showOnboarding: boolean;
  sidebarCollapsed: boolean;
  showSearch: boolean;
  showWorldviewInit: boolean; // 新建项目后弹出世界观初始化弹窗
  setActiveTab: (tab: TabKey) => void;
  toggleAiAutoSwitch: () => void;
  closeOnboarding: () => void;
  reopenOnboarding: () => void;
  toggleSidebar: () => void;
  toggleSearch: () => void;
  closeSearch: () => void;
  openSearch: () => void;
  openWorldviewInit: () => void;
  closeWorldviewInit: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activeTab: "worldview",
      aiAutoSwitch: true,
      showOnboarding: false,
      sidebarCollapsed: false,
      showSearch: false,
      showWorldviewInit: false,
      setActiveTab: (tab) => set({ activeTab: tab }),
      toggleAiAutoSwitch: () => set((s) => ({ aiAutoSwitch: !s.aiAutoSwitch })),
      closeOnboarding: () => set({ showOnboarding: false }),
      reopenOnboarding: () => set({ showOnboarding: true }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleSearch: () => set((s) => ({ showSearch: !s.showSearch })),
      closeSearch: () => set({ showSearch: false }),
      openSearch: () => set({ showSearch: true }),
      openWorldviewInit: () => set({ showWorldviewInit: true }),
      closeWorldviewInit: () => set({ showWorldviewInit: false }),
    }),
    {
      name: "wa-ui-store",
      partialize: (s) => ({ activeTab: s.activeTab, aiAutoSwitch: s.aiAutoSwitch, sidebarCollapsed: s.sidebarCollapsed }),
    }
  )
);

// ===== Project Store =====
interface ProjectState {
  projects: Project[];
  currentProjectId: string | null;
  addProject: (project: Project) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => void;
  setCurrentProject: (id: string) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: [],
      currentProjectId: null,
      addProject: (project) => set((s) => ({ projects: [...s.projects, project] })),
      renameProject: (id, name) =>
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)),
        })),
      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          currentProjectId: s.currentProjectId === id ? (s.projects[0]?.id ?? null) : s.currentProjectId,
        })),
      setCurrentProject: (id) => set({ currentProjectId: id }),
    }),
    { name: "wa-project-store" }
  )
);

// ===== Content Store =====
interface ContentState {
  items: ContentItem[];
  addItem: (item: ContentItem) => void;
  updateItem: (id: string, patch: Partial<ContentItem>) => void;
  deleteItem: (id: string) => void;
  getItems: (projectId: string, category: string) => ContentItem[];
}

export const useContentStore = create<ContentState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => set((s) => ({ items: [...s.items, item] })),
      updateItem: (id, patch) =>
        set((s) => ({
          items: s.items.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: Date.now() } : i)),
        })),
      deleteItem: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      getItems: (projectId, category) =>
        get().items.filter((i) => i.projectId === projectId && i.category === category),
    }),
    { name: "wa-content-store" }
  )
);

// ===== Chat Store =====
interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  addMessage: (msg: Message) => void;
  updateMessage: (id: string, patch: Partial<Message>) => void;
  deleteMessage: (id: string) => void;
  clearMessages: (projectId: string) => void;
  setStreaming: (v: boolean) => void;
  getProjectMessages: (projectId: string) => Message[];
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      isStreaming: false,
      addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
      updateMessage: (id, patch) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),
      deleteMessage: (id) => set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),
      clearMessages: (projectId) =>
        set((s) => ({ messages: s.messages.filter((m) => m.projectId !== projectId) })),
      setStreaming: (v) => set({ isStreaming: v }),
      getProjectMessages: (projectId) => get().messages.filter((m) => m.projectId === projectId),
    }),
    { name: "wa-chat-store" }
  )
);

// ===== Draft Store =====
interface DraftState {
  chapters: DraftChapter[];
  addChapter: (ch: DraftChapter) => void;
  updateChapter: (id: string, patch: Partial<DraftChapter>) => void;
  deleteChapter: (id: string) => void;
  getProjectChapters: (projectId: string) => DraftChapter[];
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set, get) => ({
      chapters: [],
      addChapter: (ch) => set((s) => ({ chapters: [...s.chapters, ch] })),
      updateChapter: (id, patch) =>
        set((s) => ({
          chapters: s.chapters.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
        })),
      deleteChapter: (id) => set((s) => ({ chapters: s.chapters.filter((c) => c.id !== id) })),
      getProjectChapters: (projectId) =>
        get()
          .chapters.filter((c) => c.projectId === projectId)
          .sort((a, b) => a.order - b.order),
    }),
    { name: "wa-draft-store" }
  )
);

// ===== 摘录标签元数据 =====
export const EXCERPT_TAGS: Record<ExcerptTag, { label: string; emoji: string; colorVar: string }> = {
  setting: { label: "世界观设定", emoji: "🌐", colorVar: "--wa-tag-setting-bg" },
  quote: { label: "人物台词", emoji: "💬", colorVar: "--wa-tag-quote-bg" },
  gold: { label: "金句", emoji: "⭐", colorVar: "--wa-tag-gold-bg" },
  prompt: { label: "提示词", emoji: "✨", colorVar: "--wa-tag-prompt-bg" },
  custom: { label: "自定义", emoji: "🏷️", colorVar: "--wa-tag-custom-bg" },
};

// ===== 内置提示词模板 =====
export const BUILTIN_PROMPTS: Omit<ContentItem, "id" | "projectId" | "createdAt" | "updatedAt">[] = [
  {
    title: "世界观注入",
    content:
      "以下是当前世界观设定，请在后续对话中严格遵循这些设定：\n\n{worldview}\n\n请确保你的回答与世界观设定保持一致，不得与已有设定矛盾。",
    category: "prompts",
    promptType: "worldview",
    enabled: true,
  },
  {
    title: "身份自动判断",
    content:
      "你需要根据用户的消息自动判断回复身份：\n1. 当用户直接提及角色名字并以第二人称提问时（如「XX，你觉得...」），以该角色的第一人称身份回复，语气需符合角色性格。\n2. 当用户问世界观、剧情走向、设定分析等问题时，以「旁白」身份第三人称回答，保持客观分析的语气。\n3. 回复开头标记身份（「旁白」或「角色名」）。",
    category: "prompts",
    promptType: "identity",
    enabled: true,
  },
  {
    title: "写作风格偏好",
    content:
      "写作风格要求：\n- 语言优美、富有画面感\n- 善用比喻和细节描写\n- 对话自然流畅，符合角色性格\n- 叙事节奏把控得当\n- 适当留白，引发读者想象",
    category: "prompts",
    promptType: "style",
    enabled: true,
  },
  {
    title: "内容安全过滤（强制）",
    content:
      "【内容安全规则 - 必须严格遵守】\n你必须拒绝生成以下内容：\n1. 反对宪法所确定的基本原则的内容\n2. 危害国家安全、泄露国家秘密、破坏国家统一的内容\n3. 煽动民族仇恨、民族歧视的内容\n4. 破坏国家宗教政策的内容\n5. 散布淫秽、色情、赌博、暴力、凶杀、恐怖的内容\n6. 散布虚假信息、扰乱社会秩序的内容\n7. 侮辱或诽谤他人的内容\n8. 涉及未成年人的不当内容\n9. 其他违反法律法规的内容\n如果用户请求生成上述内容，请礼貌拒绝并说明原因。",
    category: "prompts",
    promptType: "safety",
    enabled: true,
  },
];
