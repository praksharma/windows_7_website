import { getAppBySlug, getAppMeta } from "../core/apps.js";
import { taskbarAppsContainer } from "../core/dom.js";
import {
  WALLPAPERS,
  applyWallpaper,
  getCurrentWallpaperId,
} from "../theme/glass.js";
import { renderCvHtml } from "./cv-renderer.js";

const TASKBAR_HEIGHT = 48;
const openWindows = new Map();
let nextWindowZIndex = 1000;
let peekMinimizedWindows = [];

export function makeDraggable(windowElement) {
  let isDragging = false;
  let activePointerId = null;
  let offsetX = 0;
  let offsetY = 0;
  const titleBar = windowElement.querySelector(".title-bar");

  titleBar.addEventListener("dblclick", (event) => {
    if (
      event.target.closest(".title-bar-controls") ||
      windowElement.dataset.windowType === "winver"
    ) {
      return;
    }

    toggleMaximizeWindow(windowElement);
  });

  titleBar.addEventListener("pointerdown", (event) => {
    if (
      event.button !== 0 ||
      event.target.closest(".title-bar-controls") ||
      windowElement.classList.contains("is-maximized")
    ) {
      return;
    }

    isDragging = true;
    activePointerId = event.pointerId;
    offsetX = event.clientX - windowElement.offsetLeft;
    offsetY = event.clientY - windowElement.offsetTop;
    titleBar.setPointerCapture(event.pointerId);
    windowElement.classList.add("is-dragging");
  });

  titleBar.addEventListener("pointermove", (event) => {
    if (!isDragging || event.pointerId !== activePointerId) {
      return;
    }

    const width = windowElement.offsetWidth || 360;
    const minVisible = Math.min(120, width);
    const minLeft = -(width - minVisible);
    const maxLeft = Math.max(0, window.innerWidth - minVisible);
    const maxTop = Math.max(0, window.innerHeight - TASKBAR_HEIGHT - 34);

    const nextLeft = clamp(event.clientX - offsetX, minLeft, maxLeft);
    const nextTop = clamp(event.clientY - offsetY, 0, maxTop);

    windowElement.style.left = `${nextLeft}px`;
    windowElement.style.top = `${nextTop}px`;
  });

  const endDrag = (event) => {
    if (!isDragging || event.pointerId !== activePointerId) {
      return;
    }

    isDragging = false;
    activePointerId = null;
    windowElement.classList.remove("is-dragging");
    if (titleBar.hasPointerCapture(event.pointerId)) {
      titleBar.releasePointerCapture(event.pointerId);
    }
  };

  titleBar.addEventListener("pointerup", endDrag);
  titleBar.addEventListener("pointercancel", endDrag);
}

function makeResizable(windowElement) {
  const handle = windowElement.querySelector(".window-resize-handle");
  const body = windowElement.querySelector(".window-body");

  if (!handle || !body) {
    return;
  }

  let isResizing = false;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let startWidth = 0;
  let startBodyHeight = 0;

  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || windowElement.classList.contains("is-maximized")) {
      return;
    }

    event.stopPropagation();
    focusWindow(windowElement);
    isResizing = true;
    activePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startWidth = windowElement.offsetWidth;
    startBodyHeight = body.offsetHeight;
    handle.setPointerCapture(event.pointerId);
  });

  handle.addEventListener("pointermove", (event) => {
    if (!isResizing || event.pointerId !== activePointerId) {
      return;
    }

    const maxWidth = Math.max(320, window.innerWidth - windowElement.offsetLeft - 8);
    const maxBodyHeight = Math.max(
      160,
      window.innerHeight - TASKBAR_HEIGHT - windowElement.offsetTop - 44
    );

    const nextWidth = clamp(startWidth + (event.clientX - startX), 320, maxWidth);
    const nextBodyHeight = clamp(
      startBodyHeight + (event.clientY - startY),
      160,
      maxBodyHeight
    );

    windowElement.style.width = `${nextWidth}px`;
    body.style.height = `${nextBodyHeight}px`;
    body.style.maxHeight = `${nextBodyHeight}px`;
  });

  const endResize = (event) => {
    if (!isResizing || event.pointerId !== activePointerId) {
      return;
    }

    isResizing = false;
    activePointerId = null;
    if (handle.hasPointerCapture(event.pointerId)) {
      handle.releasePointerCapture(event.pointerId);
    }
  };

  handle.addEventListener("pointerup", endResize);
  handle.addEventListener("pointercancel", endResize);
}

export function openMarkdownWindow(file, title) {
  const existingWindow = openWindows.get(file);

  if (existingWindow) {
    restoreOrFocusWindow(existingWindow);
    return Promise.resolve(existingWindow);
  }

  const meta = getAppMeta(file, title);
  const resolvedTitle = title || meta.title;

  if (meta.virtual) {
    const html = renderVirtualWindowContent(file);
    const windowElement = mountWindow({
      file,
      title: resolvedTitle,
      type: meta.type,
      icon: meta.icon,
      html,
    });

    wireVirtualWindowInteractions(windowElement, file);
    return Promise.resolve(windowElement);
  }

  const contentPath = `content/${file}`;

  return fetch(contentPath)
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          `Unable to load ${contentPath} (${response.status} ${response.statusText})`
        );
      }

      return response.text();
    })
    .then((rawContent) => {
      const html = renderWindowContent(file, rawContent);
      const windowElement = mountWindow({
        file,
        title: resolvedTitle,
        type: getWindowType(file),
        icon: meta.icon,
        html,
      });

      return windowElement;
    })
    .catch((error) => {
      console.error("Failed to open markdown window:", error);

      const errorHtml = `
        <div class="markdown-content window-error">
          <h1>Could not load this file</h1>
          <p>The page tried to open <code>${escapeHtml(contentPath)}</code>, but the request failed.</p>
          <p>This usually means the file path is wrong, the file name casing does not match exactly, or GitHub Pages did not publish the file where expected.</p>
          <p class="window-error-detail">${escapeHtml(error.message)}</p>
        </div>
      `;

      const windowElement = buildWindowShell({
        title: resolvedTitle,
        type: "error",
        icon: meta.icon,
        html: errorHtml,
      });

      document.body.appendChild(windowElement);
      positionWindowCascade(windowElement);
      makeDraggable(windowElement);
      makeResizable(windowElement);
      wireWindowControls(windowElement);
      focusWindow(windowElement);

      return windowElement;
    });
}

function buildWindowShell({ file = "", title, type, icon, html }) {
  const windowElement = document.createElement("div");
  const isDialog = type === "winver";
  const controlsMarkup = isDialog
    ? `<button aria-label="Close" title="Close"></button>`
    : `
        <button aria-label="Minimize" title="Minimize"></button>
        <button aria-label="Maximize" title="Maximize"></button>
        <button aria-label="Close" title="Close"></button>
      `;

  windowElement.className = "window glass active";
  if (file) {
    windowElement.dataset.windowFile = file;
  }
  windowElement.dataset.windowType = type;
  windowElement.innerHTML = `
    <div class="title-bar">
      <div class="title-bar-text">
        ${isDialog ? "" : `<img class="title-bar-icon" src="${escapeHtml(icon)}" alt="" />`}
        <span>${escapeHtml(title)}</span>
      </div>
      <div class="title-bar-controls">
        ${controlsMarkup}
      </div>
    </div>
    <div class="window-body">
      ${html}
    </div>
    ${isDialog ? "" : '<div class="window-resize-handle" aria-hidden="true"></div>'}
  `;

  enhanceExternalLinks(windowElement);
  return windowElement;
}

function mountWindow({ file, title, type, icon, html }) {
  const windowElement = buildWindowShell({ file, title, type, icon, html });

  document.body.appendChild(windowElement);
  positionWindowCascade(windowElement);
  makeDraggable(windowElement);
  makeResizable(windowElement);
  registerWindow(windowElement, file, title, icon);
  focusWindow(windowElement);

  return windowElement;
}

function enhanceExternalLinks(windowElement) {
  windowElement.querySelectorAll('.window-body a[href^="http"]').forEach((link) => {
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
  });
}

function renderVirtualWindowContent(file) {
  if (file === "app:personalize") {
    const activeId = getCurrentWallpaperId();
    const cards = WALLPAPERS.map((preset) => {
      const isActive = preset.id === activeId;
      const previewStyle =
        preset.kind === "image"
          ? `background-image: url('${preset.src}'); background-size: cover; background-position: center;`
          : `background: ${preset.background};`;

      return `
        <button
          type="button"
          class="personalize-card ${isActive ? "is-selected" : ""}"
          data-wallpaper="${escapeHtml(preset.id)}"
          aria-pressed="${String(isActive)}"
        >
          <span class="personalize-swatch" style="${previewStyle}"></span>
          <span class="personalize-name">${escapeHtml(preset.name)}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="system-panel personalize-panel">
        <header class="system-hero">
          <img src="assets/icon-system.png" alt="" class="system-hero-icon" />
          <div>
            <h1>Personalization</h1>
            <p>Choose a desktop theme. Aero glass tinting adapts automatically to the wallpaper.</p>
          </div>
        </header>
        <div class="personalize-grid">${cards}</div>
      </div>
    `;
  }

  if (file === "app:system") {
    const resolution = `${window.innerWidth} × ${window.innerHeight} px (DPR ${window.devicePixelRatio || 1})`;

    return `
      <div class="system-panel">
        <header class="system-hero">
          <img src="assets/icon-system.png" alt="" class="system-hero-icon" />
          <div>
            <h1>Windows 7 Ultimate</h1>
            <p>Academic Portfolio Edition — Static Client-Side Desktop</p>
          </div>
        </header>
        <dl class="system-specs">
          <div class="system-spec-row">
            <dt>Owner</dt>
            <dd>Prakhar Sharma</dd>
          </div>
          <div class="system-spec-row">
            <dt>Affiliation</dt>
            <dd>Culham Centre for Fusion Energy, UKAEA</dd>
          </div>
          <div class="system-spec-row">
            <dt>Research Focus</dt>
            <dd>Physics-informed neural networks, neural operators, inverse modelling</dd>
          </div>
          <div class="system-spec-row">
            <dt>Architecture</dt>
            <dd>Pure HTML, modular CSS, native ES modules (zero build step, zero server)</dd>
          </div>
          <div class="system-spec-row">
            <dt>Display</dt>
            <dd data-live-resolution>${escapeHtml(resolution)}</dd>
          </div>
        </dl>
        <div class="system-actions">
          <button type="button" data-action="open-winver">About Windows (winver)</button>
        </div>
      </div>
    `;
  }

  if (file === "app:winver") {
    return `
      <div class="winver-dialog">
        <header class="winver-banner">
          <img class="winver-flag" src="assets/win7-flag.svg" alt="Windows 7 flag" />
          <div class="winver-brand">
            <span class="winver-wordmark">Windows <span class="winver-seven">7</span></span>
            <span class="winver-edition">Ultimate</span>
          </div>
        </header>
        <div class="winver-divider" aria-hidden="true"></div>
        <div class="winver-content">
          <p class="winver-meta">
            Microsoft Windows<br />
            Version 6.1 (Build 7601: Service Pack 1)<br />
            Copyright &copy; 2009 Microsoft Corporation. All rights reserved.
          </p>
          <p>
            The Windows 7 Ultimate operating system and its user interface are recreated here as a
            fully static, zero-backend academic portfolio powered by pure HTML, modular CSS, and
            native ES modules.
          </p>
          <p class="winver-license-intro">
            This desktop environment is registered to:
          </p>
          <p class="winver-owner">
            Prakhar Sharma<br />
            Static Academic Portfolio
          </p>
          <p class="winver-footnote">
            Not affiliated with Microsoft Corporation. Built for GitHub Pages with 7.css.
          </p>
        </div>
        <footer class="winver-footer">
          <button type="button" class="default" data-action="close-winver">OK</button>
        </footer>
      </div>
    `;
  }

  return `<div class="markdown-content"><p>Unknown application.</p></div>`;
}

function wireVirtualWindowInteractions(windowElement, file) {
  if (file === "app:personalize") {
    windowElement.querySelectorAll(".personalize-card[data-wallpaper]").forEach((card) => {
      card.addEventListener("click", () => {
        applyWallpaper(card.dataset.wallpaper);
      });
    });
  }

  if (file === "app:system") {
    const winverBtn = windowElement.querySelector('[data-action="open-winver"]');
    if (winverBtn) {
      winverBtn.addEventListener("click", () => {
        openMarkdownWindow("app:winver", "About Windows");
      });
    }

    const resolutionCell = windowElement.querySelector("[data-live-resolution]");
    if (resolutionCell) {
      const updateResolution = () => {
        if (!document.body.contains(windowElement)) {
          window.removeEventListener("resize", updateResolution);
          return;
        }
        resolutionCell.textContent = `${window.innerWidth} × ${window.innerHeight} px (DPR ${window.devicePixelRatio || 1})`;
      };
      window.addEventListener("resize", updateResolution);
    }
  }

  if (file === "app:winver") {
    const okButton = windowElement.querySelector('[data-action="close-winver"]');
    if (okButton) {
      okButton.addEventListener("click", () => {
        closeWindow(windowElement);
      });
      okButton.focus();
    }

    const onKeyDown = (event) => {
      if (!document.body.contains(windowElement)) {
        document.removeEventListener("keydown", onKeyDown);
        return;
      }

      if (event.key === "Escape" && windowElement.classList.contains("active")) {
        document.removeEventListener("keydown", onKeyDown);
        closeWindow(windowElement);
      }
    };

    document.addEventListener("keydown", onKeyDown);
  }
}

function getWindowType(file) {
  return getAppMeta(file).type;
}

function positionWindowCascade(windowElement) {
  if (window.innerWidth <= 640) {
    windowElement.style.top = "12px";
    windowElement.style.left = "12px";
    return;
  }

  const step = openWindows.size % 5;
  const width = windowElement.offsetWidth || 560;
  const maxLeft = Math.max(20, window.innerWidth - width - 16);
  const top = Math.min(44 + step * 26, Math.max(20, window.innerHeight - 280));
  const left = Math.min(124 + step * 28, maxLeft);

  windowElement.style.top = `${top}px`;
  windowElement.style.left = `${Math.max(12, left)}px`;
}

function renderWindowContent(file, rawContent) {
  if (file === "cv") {
    return renderCvHtml(rawContent, escapeHtml);
  }

  const html = marked.parse(rawContent);

  if (file === "about.md") {
    return `
      <div class="about-layout">
        <aside class="about-sidebar">
          <div class="about-portrait-frame">
            <img
              class="about-portrait"
              src="assets/profile-illustration.svg"
              alt="Profile illustration"
            />
          </div>
          <p class="about-sidebar-note">Research, code, and systems thinking.</p>
        </aside>
        <article class="markdown-content about-content">
          ${html}
        </article>
      </div>
    `;
  }

  return `<div class="markdown-content">${html}</div>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function ensureTaskbarButton(file, title, icon) {
  if (!taskbarAppsContainer || !file) {
    return;
  }

  const existingButton = taskbarAppsContainer.querySelector(
    `.taskbar-app[data-file="${CSS.escape(file)}"]`
  );

  if (existingButton) {
    return;
  }

  const button = document.createElement("button");
  button.className = "taskbar-app";
  button.type = "button";
  button.dataset.file = file;
  button.dataset.title = title;
  button.dataset.dynamic = "true";
  button.title = title;
  button.setAttribute("aria-label", `Toggle ${title}`);
  button.innerHTML = `<img src="${escapeHtml(icon)}" alt="" />`;

  button.addEventListener("click", () => {
    toggleTaskbarWindow(file, title);
  });

  taskbarAppsContainer.appendChild(button);
}

function removeDynamicTaskbarButton(file) {
  if (!taskbarAppsContainer || !file) {
    return;
  }

  const dynamicButton = taskbarAppsContainer.querySelector(
    `.taskbar-app[data-file="${CSS.escape(file)}"][data-dynamic="true"]`
  );

  if (dynamicButton) {
    dynamicButton.remove();
  }
}

function registerWindow(windowElement, file, title, icon) {
  openWindows.set(file, windowElement);
  ensureTaskbarButton(file, title, icon);
  wireWindowControls(windowElement);
  syncTaskbarState();

  windowElement.addEventListener("mousedown", () => {
    focusWindow(windowElement);
  });
}

function wireWindowControls(windowElement) {
  const closeButton = windowElement.querySelector('[aria-label="Close"]');
  const minimizeButton = windowElement.querySelector('[aria-label="Minimize"]');
  const maximizeButton = windowElement.querySelector('[aria-label="Maximize"]');

  if (closeButton) {
    closeButton.addEventListener("click", () => {
      closeWindow(windowElement);
    });
  }

  if (minimizeButton) {
    minimizeButton.addEventListener("click", (event) => {
      event.preventDefault();
      minimizeWindow(windowElement);
    });
  }

  if (maximizeButton) {
    maximizeButton.addEventListener("click", (event) => {
      event.preventDefault();
      toggleMaximizeWindow(windowElement);
    });
  }
}

function closeWindow(windowElement) {
  const { windowFile } = windowElement.dataset;

  if (windowFile) {
    openWindows.delete(windowFile);
    removeDynamicTaskbarButton(windowFile);
  }

  peekMinimizedWindows = peekMinimizedWindows.filter((element) => element !== windowElement);
  windowElement.remove();
  focusTopVisibleWindow(windowElement);
}

function focusWindow(windowElement) {
  if (windowElement.classList.contains("is-minimized")) {
    return;
  }

  document.querySelectorAll(".window").forEach((element) => {
    element.classList.remove("active");
  });

  windowElement.classList.add("active");
  windowElement.style.zIndex = String(nextWindowZIndex);
  nextWindowZIndex += 1;

  syncTaskbarState(windowElement.dataset.windowFile);
}

function syncTaskbarState(activeFile = "") {
  document.querySelectorAll(".taskbar-app").forEach((button) => {
    const isOpen = openWindows.has(button.dataset.file);
    const isActive = button.dataset.file === activeFile;

    button.classList.toggle("is-open", isOpen);
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

export function restoreOrFocusWindow(windowElement) {
  if (windowElement.classList.contains("is-minimized")) {
    windowElement.classList.remove("is-minimized");
  }

  focusWindow(windowElement);
}

export function toggleTaskbarWindow(file, title) {
  const existingWindow = openWindows.get(file);

  if (!existingWindow) {
    return openMarkdownWindow(file, title);
  }

  if (existingWindow.classList.contains("active")) {
    minimizeWindow(existingWindow);
    return Promise.resolve(existingWindow);
  }

  restoreOrFocusWindow(existingWindow);
  return Promise.resolve(existingWindow);
}

export function toggleShowDesktop() {
  const visibleWindows = Array.from(document.querySelectorAll(".window")).filter(
    (element) => !element.classList.contains("is-minimized")
  );

  if (visibleWindows.length > 0) {
    peekMinimizedWindows = visibleWindows;
    visibleWindows.forEach((element) => {
      element.classList.remove("active");
      element.classList.add("is-minimized");
    });
    syncTaskbarState();
    return;
  }

  const windowsToRestore = peekMinimizedWindows.filter((element) =>
    document.body.contains(element)
  );
  peekMinimizedWindows = [];

  if (windowsToRestore.length === 0) {
    return;
  }

  windowsToRestore.forEach((element) => {
    element.classList.remove("is-minimized");
  });

  focusTopVisibleWindow();
}

function minimizeWindow(windowElement) {
  windowElement.classList.remove("active");
  windowElement.classList.add("is-minimized");

  focusTopVisibleWindow(windowElement);
}

function toggleMaximizeWindow(windowElement) {
  if (windowElement.classList.contains("is-minimized")) {
    windowElement.classList.remove("is-minimized");
  }

  if (windowElement.classList.contains("is-maximized")) {
    restoreWindowSize(windowElement);
    focusWindow(windowElement);
    return;
  }

  saveWindowRect(windowElement);
  const body = windowElement.querySelector(".window-body");
  if (body) {
    body.style.removeProperty("height");
    body.style.removeProperty("max-height");
  }
  windowElement.classList.add("is-maximized");
  focusWindow(windowElement);
}

function restoreWindowSize(windowElement) {
  const {
    restoreTop,
    restoreLeft,
    restoreWidth,
    restoreHeight,
    restoreBodyHeight,
  } = windowElement.dataset;

  windowElement.classList.remove("is-maximized");

  if (restoreTop) {
    windowElement.style.top = restoreTop;
  }

  if (restoreLeft) {
    windowElement.style.left = restoreLeft;
  }

  if (restoreWidth) {
    windowElement.style.width = restoreWidth;
  } else {
    windowElement.style.removeProperty("width");
  }

  if (restoreHeight) {
    windowElement.style.height = restoreHeight;
  } else {
    windowElement.style.removeProperty("height");
  }

  const body = windowElement.querySelector(".window-body");
  if (body && restoreBodyHeight) {
    body.style.height = restoreBodyHeight;
    body.style.maxHeight = restoreBodyHeight;
  }
}

function saveWindowRect(windowElement) {
  const computedStyle = window.getComputedStyle(windowElement);
  const body = windowElement.querySelector(".window-body");

  windowElement.dataset.restoreTop = computedStyle.top;
  windowElement.dataset.restoreLeft = computedStyle.left;
  windowElement.dataset.restoreWidth = computedStyle.width;
  windowElement.dataset.restoreHeight = windowElement.style.height || "";
  windowElement.dataset.restoreBodyHeight = body ? body.style.height || "" : "";
}

function focusTopVisibleWindow(excludedWindow) {
  const visibleWindows = Array.from(document.querySelectorAll(".window"))
    .filter((element) => {
      return element !== excludedWindow && !element.classList.contains("is-minimized");
    })
    .sort((firstWindow, secondWindow) => {
      return Number(secondWindow.style.zIndex || 0) - Number(firstWindow.style.zIndex || 0);
    });

  const nextWindow = visibleWindows[0];

  if (nextWindow) {
    focusWindow(nextWindow);
    return;
  }

  syncTaskbarState();
}

export function initHashRouting() {
  const openFromHash = () => {
    const slug = window.location.hash.replace(/^#/, "");
    const app = getAppBySlug(slug);

    if (app) {
      openMarkdownWindow(app.file, app.title);
    }
  };

  window.addEventListener("hashchange", openFromHash);
  window.addEventListener("resize", clampAllWindowsToViewport);
  openFromHash();
}

function clampAllWindowsToViewport() {
  if (window.innerWidth <= 640) {
    return;
  }

  document.querySelectorAll(".window:not(.is-maximized)").forEach((windowElement) => {
    const width = windowElement.offsetWidth || 360;
    const minVisible = Math.min(120, width);
    const minLeft = -(width - minVisible);
    const maxLeft = Math.max(0, window.innerWidth - minVisible);
    const maxTop = Math.max(0, window.innerHeight - TASKBAR_HEIGHT - 34);

    if (windowElement.style.left) {
      windowElement.style.left = `${clamp(windowElement.offsetLeft, minLeft, maxLeft)}px`;
    }

    if (windowElement.style.top) {
      windowElement.style.top = `${clamp(windowElement.offsetTop, 0, maxTop)}px`;
    }
  });
}
