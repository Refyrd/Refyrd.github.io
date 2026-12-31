# MC Pack Builder

Static web application shell for designing Minecraft modpacks, built following Material Design 3 guidelines (`https://m3.material.io/`).

Russian documentation is available in [README-RU.md](README-RU.md).

## Current Status

This is a frontend prototype without external API integrations. Mod entries are local placeholder stubs intended for testing the interface, RAM recommendation engine, and JVM argument selection before wiring up Modrinth or CurseForge APIs.

## Features

- Guided 5-step wizard with Material Design 3 progress stepper and plain-language hints:
  1. Modpack name, optional author/description, quick name ideas, and starter templates (`Только оптимизация`, `Ваниль + удобство`, `Оптимизация + визуал`).
  2. Minecraft version and loader selection (`Fabric`, `NeoForge`, `Forge`, `Quilt`) with compatibility checks and explanations.
  3. Lightweight, server-safe stub mod catalog with icons beside every mod and multi-select categories (`Оптимизация`, `Удобство`, `Визуал`). Cheat-adjacent utilities and heavy content packs are excluded.
  4. System RAM slider with Windows 11 lookup tip, shader/HD/LAN switches, automatic safe `-Xmx` calculation, and optional manual override.
  5. Result summary, launcher setup instructions, and multiple curated JVM argument profiles matched to `Java 8`, `Java 17`, or `Java 21`.
- Typography set entirely in `Google Sans` (with Cyrillic and Latin support).
- Persistent draft storage in `localStorage`.
- Export options: copy JVM flags, copy Markdown summary, or download JSON draft.
- Material Design 3 light and dark color schemes with adaptive Navigation Rail (desktop), Bottom Navigation Bar (mobile), and clickable Summary Side Sheet.

## Project Structure

```text
.
├── index.html          # Main application shell
├── css/
│   ├── tokens.css      # M3 color roles, type scale, shapes, elevation, motion
│   ├── components.css  # M3 UI components
│   └── layout.css      # Adaptive app shell and responsive grids
├── js/
│   ├── data.js         # Versions, loaders, stub mods, presets
│   ├── calculator.js   # Compatibility, RAM estimation, JVM profiles
│   ├── icons.js        # Inline Material-style SVG icons
│   ├── ui.js           # Section and summary renderers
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

Then open `http://localhost:8000` in your browser.

No build step or package installation is required.
