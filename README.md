# MC Pack Builder

Static web application shell for designing Minecraft modpacks, built following Material Design 3 guidelines (`https://m3.material.io/`).

Russian documentation is available in [README-RU.md](README-RU.md).

## Current Status

This is a frontend prototype without external API integrations. Mod entries are local placeholder stubs intended for testing the interface, RAM recommendation engine, and JVM argument selection before wiring up Modrinth or CurseForge APIs.

## Features

- Modpack metadata: name, optional author, short description, and quick presets (`FPS Boost`, `Vanilla+`, `Heavy RPG`).
- Minecraft version and loader selection (`Fabric`, `NeoForge`, `Forge`, `Quilt`) with automatic loader compatibility checks.
- Categorized stub mod catalog: Optimization, QoL, Interface, Graphics, Content, and Libraries, with search and compatibility filters.
- Local RAM calculator based on version, loader overhead, selected mod weights, shaders, HD resource packs, local server toggle, and total system RAM.
- Multiple curated JVM argument profiles matched to the required Java version (`Java 8`, `Java 17`, `Java 21`) with one-click copy:
  - Aikar's Flags (G1GC)
  - Generational ZGC (Java 21+)
  - Shenandoah GC (Java 17+)
  - Classic CMS (Java 8)
  - Low-RAM compact profile
- Persistent draft storage in `localStorage`.
- Export options: copy JVM flags, copy Markdown summary, or download JSON draft.
- Material Design 3 light and dark color schemes with adaptive Navigation Rail (desktop), Bottom Navigation Bar (mobile), and Summary Side Sheet.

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
