# Windows 7 Academic Portfolio

A fully static, zero-backend Windows 7–themed academic portfolio built with pure HTML, modular CSS, and native ES modules for GitHub Pages.

## Repository structure

- `index.html` — Markup entry point (Vista-style logon screen, desktop icons, right-click context menu, taskbar + system tray, tray flyout, Start menu, CDN scripts).
- `styles/main.css` — Stylesheet entry point importing smaller files by concern (`base/`, `layout/`, `components/`, `utilities/`).
- `scripts/main.js` — JavaScript entry point initializing each UI/theme module (`core/`, `ui/`, `theme/`).
- `content/` — Markdown files (`*.md`) and al-folio YAML CV (`content/cv`) fetched and rendered on demand.
- `assets/` — Local wallpaper, logon background, Windows 7 PNG/SVG/ICO icons, and sprite sheets.
- `old/` — Earlier flat-file version kept for reference.

## Current features

- **Logon & Lock screen**: Vista-style logon screen shown once per browser session (automatically bypassed on direct `#hash` links) and reopened anytime via Start menu → `Lock`.
- **Single-instance windows**: Desktop icons, Start menu items, pinned taskbar buttons, and URL hashes (`#about`, `#cv`, `#projects`, `#teaching`, `#miscellaneous`, `#contact`, `#system`, `#personalize`, `#winver`) all open and focus one shared window instance per app.
- **Full window management**: Pointer-safe clamped dragging, bottom-right resizing, cascading positions, double-click title bar maximize/restore, minimize, maximize, close, and automatic dynamic taskbar buttons for unpinned apps.
- **Curriculum Vitae viewer**: Parses `content/cv` directly in the browser with a structured academic timeline layout.
- **Start menu & live search**: Live filters apps by title/keywords (`Enter` opens the top match) plus working right-column shortcuts (`Documents`, `Pictures`, `Computer`, `Control Panel`, `Lock`).
- **Taskbar & interactive system tray**: Open/active app glow states, `Show desktop` minimize/restore button, live clock with monthly calendar flyout, Battery API–aware battery indicator, and status popups for Network, Volume, and Action Center.
- **Interactive desktop context menu & Personalization**: Working `View` (Small/Medium/Large icons), `Sort by`, `Refresh`, `Screen resolution` (System info), and `Personalize` wallpaper switcher with live Aero `--glass-color` tinting via `ColorThief`.
- **Responsive & accessible**: Single-tap launch on touch screens, keyboard focus/`Enter` support, external links opening in new tabs, and compact mobile taskbar/window layout.

## Local development note

Open the site through a local HTTP server, not by double-clicking `index.html`:

```bash
python3 -m http.server 8000
```

Why:

- Windows load `content/*` via `fetch()`
- Native ES modules (`<script type="module">`) require HTTP

## Add a new markdown app

1. Create a lowercase markdown file in `content/` (e.g., `content/notes.md`).
2. Register its metadata (slug, title, icon, search keywords) in `scripts/core/apps.js`.
3. Add a matching desktop `.icon` in `index.html`:

```html
<div class="icon" tabindex="0" aria-label="Open Notes" data-file="notes.md" data-title="Notes">
  <img src="assets/icon-projects.png" alt="Notes" />
  <span>Notes</span>
</div>
```

4. Optionally add matching entries in `#startmenu #applications` and/or `.taskbar-apps` with the exact same `data-file` and `data-title`. Unpinned apps automatically appear on the taskbar while open.
