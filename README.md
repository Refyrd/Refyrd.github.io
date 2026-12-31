# Refyrd.github.io

Static web application shell for configuring Minecraft modpacks, built with Material Design 3 guidelines (`https://m3.material.io/`) and `Google Sans` typography.

Russian documentation is available in [README-RU.md](README-RU.md).

## Current Status

Frontend prototype without external API calls. All mods are local placeholder stubs intended for checking the interface, RAM estimation, and JVM argument selection before connecting Modrinth or CurseForge APIs.

## Features

- Centered 5-step guided wizard with no right sidebar or ads:
  1. Modpack name, optional author/description, quick name options, and topic toggle buttons (`Оптимизация`, `Удобство`, `Визуал`) that filter Step 3.
  2. Minecraft version and loader selection (`Fabric`, `NeoForge`, `Forge`, `Quilt`) with compatibility checks.
  3. Lightweight, server-safe stub mod catalog grouped into separate bordered category blocks (`Оптимизация`, `Удобство`, `Визуал`) with an icon beside every mod. Cheat-adjacent utilities and heavy content packs are excluded.
  4. System RAM slider with Windows 11 lookup tip, shader/HD/LAN toggles, realistic RAM recommendations (including extra memory for chunk-cache mods such as `Bobby`), and optional manual `-Xmx` override.
  5. Result summary, launcher setup instructions, universal G1GC flags, and a Java version selector (`Java 8`, `Java 17`, `Java 21`, `Java 25`, omitting obsolete `-XX:+ZGenerational` on Java 25).
- Top-left brand link (`Refyrd.github.io`) pointing to the GitHub repository.
- Typography set entirely in `Google Sans` (Cyrillic and Latin).
- Persistent draft storage in `localStorage`.
- Export options: copy JVM flags, copy Markdown summary, or download JSON draft.
- Material Design 3 light and dark themes with adaptive Navigation Rail (desktop) and Bottom Navigation Bar (mobile).

## Project Structure

```text
.
├── index.html          # Main application shell
├── css/
│   ├── tokens.css      # M3 color roles, type scale, shapes, elevation, motion
│   ├── components.css  # M3 UI components
│   └── layout.css      # Adaptive 2-column shell, stepper, mod groups
├── js/
│   ├── data.js         # Versions, loaders, categories, stub mods
│   ├── calculator.js   # Compatibility, realistic RAM estimation, JVM profiles
│   ├── icons.js        # Inline Material-style SVG icons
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
