/* ============================================================
   WorldviewAssistance · 共享交互脚本
   依赖：wa-theme.css
   功能：主题切换、SVG 图标渲染、resize 拖拽、模式切换
   ============================================================ */

(function () {
  'use strict';

  // ============================================================
  // 主题切换（浅色/深色）
  // ============================================================
  const THEME_KEY = 'wa-theme';

  function getStoredTheme() {
    return localStorage.getItem(THEME_KEY) || 'light';
  }

  function applyTheme(theme) {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
    // 更新所有主题切换按钮的状态
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      const sunIcon = btn.querySelector('.icon-sun');
      const moonIcon = btn.querySelector('.icon-moon');
      if (sunIcon && moonIcon) {
        sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
        moonIcon.style.display = theme === 'dark' ? 'none' : 'block';
      }
    });
  }

  function toggleTheme() {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(next);
  }

  // 初始化主题（防止 FOUC，放在 <head> 内联执行更佳）
  applyTheme(getStoredTheme());

  // 绑定所有主题切换按钮
  document.addEventListener('click', e => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) {
      e.preventDefault();
      toggleTheme();
    }
  });

  // ============================================================
  // Resize Handle 拖拽
  // ============================================================
  // 用法：<div class="resize-handle" data-resize-target="prev,prev"></div>
  // data-resize-target: "prev,prev" 表示分隔条左侧和右侧均使用 flex-basis 调整宽度
  // 实际策略：将 prev 和 next sibling 设置为 flex: 0 0 <width>，拖拽时增减宽度

  function initResizeHandles() {
    document.querySelectorAll('.resize-handle[data-resize-target]').forEach(handle => {
      const targets = handle.dataset.resizeTarget.split(',');
      const prevEl = handle.previousElementSibling;
      const nextEl = handle.nextElementSibling;

      if (!prevEl || !nextEl) return;

      let startX = 0;
      let startPrevW = 0;
      let startNextW = 0;
      let dragging = false;

      const onMouseDown = e => {
        dragging = true;
        startX = e.clientX;
        startPrevW = prevEl.getBoundingClientRect().width;
        startNextW = nextEl.getBoundingClientRect().width;
        handle.classList.add('active');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        e.preventDefault();

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      };

      const onMouseMove = e => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        // 调整 prev 宽度（next 自适应）
        const newPrevW = Math.max(160, startPrevW + dx);
        const newNextW = Math.max(200, startNextW - dx);
        if (startPrevW + dx >= 160 && startNextW - dx >= 200) {
          prevEl.style.flex = `0 0 ${newPrevW}px`;
          nextEl.style.flex = `0 0 ${newNextW}px`;
        }
      };

      const onMouseUp = () => {
        dragging = false;
        handle.classList.remove('active');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        // 触发自定义事件，便于持久化
        prevEl.dispatchEvent(new CustomEvent('wa:resized', { bubbles: true, detail: { width: prevEl.getBoundingClientRect().width } }));
      };

      handle.addEventListener('mousedown', onMouseDown);
    });
  }

  // ============================================================
  // 模式切换（旁白/角色）
  // ============================================================
  function initModeSwitcher() {
    document.querySelectorAll('[data-mode-btn]').forEach(btn => {
      btn.addEventListener('click', e => {
        const group = btn.closest('[data-mode-group]') || btn.parentElement;
        if (!group) return;
        group.querySelectorAll('[data-mode-btn]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  }

  // ============================================================
  // 视图 Tab 切换（试写作/对话）
  // ============================================================
  function initViewTabs() {
    document.querySelectorAll('[data-view-tabs]').forEach(tabGroup => {
      const tabs = tabGroup.querySelectorAll('[data-view-tab]');
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          tabs.forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const target = tab.dataset.viewTab;
          // 显示对应视图，隐藏其他
          const container = tabGroup.closest('[data-view-container]') || document;
          container.querySelectorAll('[data-view]').forEach(view => {
            view.style.display = view.dataset.view === target ? '' : 'none';
          });
        });
      });
    });
  }

  // ============================================================
  // 流式光标 demo（用于设计稿预览）
  // ============================================================
  function initStreamingDemo() {
    document.querySelectorAll('[data-streaming-demo]').forEach(el => {
      // 在内容末尾追加光标
      const cursor = document.createElement('span');
      cursor.className = 'wa-streaming-cursor';
      el.appendChild(cursor);
    });
  }

  // ============================================================
  // 字符计数器
  // ============================================================
  function initCharCounters() {
    document.querySelectorAll('[data-char-count]').forEach(el => {
      const targetSel = el.dataset.charCount;
      const target = document.querySelector(targetSel);
      if (!target) return;
      const update = () => {
        const len = (target.value || target.innerText || '').length;
        el.textContent = `${len} 字符`;
      };
      target.addEventListener('input', update);
      update();
    });
  }

  // ============================================================
  // 初始化
  // ============================================================
  function init() {
    initResizeHandles();
    initModeSwitcher();
    initViewTabs();
    initStreamingDemo();
    initCharCounters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 导出全局（便于页面调用）
  window.WA = {
    toggleTheme,
    applyTheme,
    getStoredTheme,
  };
})();
