# Refyrd.github.io

Static web application for building Minecraft modpacks, following Material Design 3 guidelines (`https://m3.material.io/`) and `Google Sans` typography.

Russian documentation is available in [README-RU.md](README-RU.md).

## Features

- Live synchronization (no API key or backend required, with automatic offline fallback):
  - Minecraft release list from Modrinth `tag/game_version`.
  - Exact loader availability and versions from Fabric Meta, Quilt Meta, and Prism Launcher Meta (`Fabric`, `NeoForge`, `Forge`, `Quilt`).
  - Real mod metadata, icons, and exact version compatibility from Modrinth API (`50` curated verified Modrinth mods plus live Modrinth search).
- Centered 7-step guided wizard with no right sidebar or ads:
  1. Modpack name, optional author/description, quick name options, and topic toggle buttons (`Оптимизация`, `Удобство`, `Визуал`).
  2. Live-synced Minecraft version picker (with search and all-releases toggle) and loader cards showing exact compatible loader versions.
  3. Curated server-safe mod catalog grouped into bordered category blocks (`Оптимизация`, `Удобство`, `Визуал`), real Modrinth icons with SVG fallback, live Modrinth search, and mandatory locked `Fabric API` pinned first on Fabric.
  4. Separate `Текстурпаки` tab (`10` curated packs plus live Modrinth search), bundled into `resourcepacks/` inside `.mrpack`.
  5. Separate `Шейдеры` tab (`10` curated shaders plus live Modrinth search), bundled into `shaderpacks/` inside `.mrpack` with automatic Iris reminder.
  6. System RAM slider with Windows 11 lookup tip, shader/HD/LAN toggles, realistic RAM recommendations, and optional manual `-Xmx` override.
  7. Result summary, `.mrpack` download (pure-JS ZIP archive with `modrinth.index.json`, SHA-1/SHA-512 hashes, exact loader version, and automatic required dependencies), Java version selector (`8`, `17`, `21`, `25`), and JVM profiles ordered by universality (omitting obsolete `-XX:+ZGenerational` on Java 24/25).
- Top-left brand link (`Refyrd.github.io`) pointing to the GitHub repository.
- Typography set entirely in `Google Sans` (Cyrillic and Latin).
- Persistent draft storage in `localStorage`.
- Export options: `.mrpack`, copy JVM flags, copy Markdown summary, or download JSON draft.
- Material Design 3 light and dark themes following system `prefers-color-scheme` live (with optional manual override in the left rail).
- Automatic `RU` / `EN` localization matching the browser/system language (`navigator.language`).

## Project Structure

```text
.
├── index.html          # Main application shell
├── css/
│   ├── tokens.css      # M3 color roles, type scale, shapes, elevation, motion
│   ├── components.css  # M3 UI components
│   └── layout.css      # Adaptive 2-column shell, stepper, mod groups
├── js/
│   ├── data.js         # Curated Modrinth slugs and offline fallback catalog
│   ├── api.js          # Modrinth / Fabric / Quilt / Prism Meta sync and .mrpack index builder
│   ├── zip.js          # Zero-dependency pure-JS ZIP (STORE) archive builder
│   ├── calculator.js   # Compatibility, realistic RAM estimation, JVM profiles
│   ├── icons.js        # Inline Material-style SVG icons and fallbacks
│   ├── ui.js           # Step renderers
│   └── app.js          # State management, persistence, events, export
├── todo.md             # Project task list
├── README.md           # English documentation
└── README-RU.md        # Russian documentation
```

## Running Locally on Windows 11

Because the project uses ES modules (`<script type="module">`), open it through a local HTTP server instead of double-clicking `index.html`:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser. No build step is required.
