# AGENTS.md

Guidelines for coding agents working in this repository.

## Project Overview

A fully static, zero-backend Windows 7–themed academic portfolio designed for GitHub Pages.

- **No build step or server**: Pure HTML, modular CSS (`@import`), and native browser ES modules (`<script type="module">`). Do not introduce bundlers, frameworks, Node tooling, or backend dependencies unless explicitly requested.
- **External dependencies**: Loaded only via CDN in `index.html` (`7.css`, `marked`, `ColorThief`). Keep icons, wallpapers, and sprites local in `assets/`.
- **Legacy archive**: Do not modify or delete `old/`; it is kept strictly as a pre-refactor reference.

## Repository Structure

- `index.html` — Markup entry point (Vista-style logon screen, desktop icons, right-click context menu, taskbar + system tray, Start menu, CDN scripts).
- `styles/main.css` — CSS entry point importing styles in cascade order:
  - `styles/base/` (`variables.css`, `reset.css`)
  - `styles/layout/` (`desktop.css`, `taskbar.css`)
  - `styles/components/` (`icons.css`, `windows.css`, `start-menu.css`, `context-menu.css`, `tray-flyouts.css`, `login-screen.css`)
  - `styles/utilities/` (`visibility.css`)
- `scripts/main.js` — JS entry point invoking each feature's `init*()` function, wallpaper tinting, and hash routing.
  - `scripts/core/` (`dom.js` centralized static DOM queries, `apps.js` app metadata & hash-slug registry).
  - `scripts/ui/` — Feature modules (`windows.js`, `cv-renderer.js`, `desktop-icons.js`, `taskbar-apps.js`, `start-menu.js`, `context-menu.js`, `tray.js`, `login-screen.js`, `clock.js`).
  - `scripts/theme/glass.js` — Wallpaper preset switching (`localStorage`) and dynamic `--glass-color` extraction via `ColorThief`.
- `content/` — Markdown files fetched at runtime (`fetch("content/<file>")`) and rendered with `marked.parse()`, plus `content/cv` (al-folio YAML parsed at runtime by `scripts/ui/cv-renderer.js`).
- `assets/` — Local wallpaper, logon background, PNG/SVG/ICO icons, and sprite sheets (`start-sprite.png`, `tray-battery-sprite.png`).

## Architecture & Conventions

### Data-Driven App Wiring

Desktop icons (`.icon`), Start menu links (`#applications a[data-file]`), and pinned taskbar buttons (`.taskbar-app`) all open and control the **same single-instance window** by matching `data-file` and `data-title`:

```html
data-file="about.md" data-title="About Me"
```

- Always use exact, lowercase filenames for `content/*.md` and `data-file` (GitHub Pages is case-sensitive).
- Do not allow duplicate windows for the same `data-file`; route all window opens/toggles through `openMarkdownWindow()` or `toggleTaskbarWindow()` in `scripts/ui/windows.js`.

### Windows & `7.css` Chrome

- New windows must follow `7.css` markup (`.window.glass.active`, `.title-bar`, `.title-bar-text`, `.title-bar-controls`, `.window-body`) so Aero styling and controls remain consistent.
- Note on `7.css` button selectors: `7.css` styles both `button` and `[role="button"]` (including `::before`/`::after` overlays and `min-width: 75px`). Avoid adding `role="button"` to custom non-dialog elements like `.icon` or `.start-btn`, and explicitly reset pseudo-elements/`width`/`min-width` on custom taskbar/tray `<button>` controls.
- Custom window layouts (like `about.md`'s two-column sidebar layout or `cv`'s parsed YAML timeline) should be registered in `scripts/core/apps.js` and rendered via `renderWindowContent()` / `renderVirtualWindowContent()` in `scripts/ui/windows.js`, styled via `.window[data-window-type="<type>"]` in `styles/components/windows.css`.
- Escape interpolated plain text / error strings with `escapeHtml()` before injecting into `innerHTML`.

### GitHub Pages & Relative Paths

- **Never use root-relative paths** like `/assets/...` or `/content/...`; they break when hosted under a repository subpath (`https://<user>.github.io/<repo>/`).
- From `index.html` and JS modules, reference paths relative to the site root (`assets/...`, `content/...`).
- From nested CSS files under `styles/<layer>/`, reference assets with `../../assets/...`.

### Styling, Theming & Layering

- Place new styles in the appropriate folder under `styles/` and register the `@import` in `styles/main.css`.
- Reuse `--glass-color` and `--blur-amount` from `styles/base/variables.css` for Aero glass surfaces so dynamic wallpaper tinting stays coherent.
- Respect the existing `z-index` hierarchy:
  - Windows: starts at `1000` (`nextWindowZIndex` in `scripts/ui/windows.js`)
  - Desktop context menu: `999998`
  - Taskbar: `999999`
  - Login screen: `1000001`
  - Ensure popovers (like `#startmenu`) stay above active windows without covering the login screen.
- Preserve responsive rules (existing breakpoints at `760px` and `640px`) when adjusting windows or taskbar layout.

### JS Modularity

- Keep each UI feature self-contained in `scripts/ui/<feature>.js` with a clean exported `init<Feature>()` wired in `scripts/main.js`.
- Add shared static DOM selectors to `scripts/core/dom.js` rather than repeating `document.querySelector*` across modules, and guard optional elements if they may be absent.

## Adding a New Content App

1. Create `content/<slug>.md` (lowercase filename).
2. Add a desktop `.icon` in `index.html` with `data-file="<slug>.md"` and `data-title="<Title>"`, using a local icon from `assets/`.
3. Optionally add matching entries in `#startmenu #applications` and/or `.taskbar-apps` with the exact same `data-file` and `data-title`.
4. If custom layout/styling is needed, extend `getWindowType()` and `renderWindowContent()` in `scripts/ui/windows.js` and add rules in `styles/components/windows.css`.

## Local Preview & Verification

Serve the repo over HTTP—never open `index.html` via `file://` (ES modules and `fetch()` require HTTP):

```bash
python3 -m http.server 8000
```

After making UI or script changes, verify:

1. No console errors or 404s in DevTools (check relative paths and exact filename casing).
2. Login screen dismisses on click and `Enter`, and reopens from Start menu → `Lock`.
3. Opening an app via desktop double-click, Start menu click, and pinned taskbar button targets one shared window instance.
4. Dragging, focus stacking, minimize, maximize/restore, close, and taskbar `is-open` / `is-active` highlights work cleanly.
5. Long markdown windows remain readable and accessible without being trapped behind the taskbar.

## Content & Documentation Guardrails

- Treat `content/*.md` and `content/cv` as the author's personal academic record: do not fabricate or rewrite biographical details, affiliations, awards, or links unless explicitly instructed.
- Keep `README.md` updated when changing user-facing features or the workflow for adding apps.
