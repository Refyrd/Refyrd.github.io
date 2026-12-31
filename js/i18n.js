// Automatic system-language localization (RU when browser language is Russian, EN otherwise).

export function detectSystemLang() {
  try {
    const raw = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
    return String(raw).toLowerCase().startsWith("ru") ? "ru" : "en";
  } catch {
    return "en";
  }
}

export const LANG = detectSystemLang();
export const IS_RU = LANG === "ru";

export function tr(ruText, enText) {
  return IS_RU ? ruText : enText;
}

export function formatGbLoc(value) {
  const unit = IS_RU ? "ГБ" : "GB";
  if (Number.isInteger(value)) return `${value} ${unit}`;
  const num = IS_RU ? value.toFixed(1).replace(".", ",") : value.toFixed(1);
  return `${num} ${unit}`;
}

export const GROUP_EN = {
  "Новейшая": "Latest",
  "Актуальная": "Current",
  "Популярная LTS": "Popular LTS",
  "Современная": "Modern",
  "Стабильная": "Stable",
  "Классическая": "Classic",
  "Ретро": "Legacy"
};

export const SIDE_EN = {
  "Клиент": "Client",
  "Сервер": "Server",
  "Клиент/Сервер": "Client/Server"
};

export const TAG_EN = {
  "Анимации": "Animations",
  "Комфорт": "Comfort",
  "Небо": "Sky",
  "Предметы": "Items",
  "Детали": "Details",
  "Интерфейс": "Interface",
  "Блоки": "Blocks",
  "Универсальный": "All-round",
  "Реализм": "Realistic",
  "Мягкий свет": "Soft light",
  "Лёгкий": "Light",
  "Атмосфера": "Atmosphere",
  "Дальние чанки": "Distant chunks",
  "Ультра-лёгкий": "Ultra-light",
  "Тяжёлый": "Heavy",
  "Текстурпак": "Resource pack",
  "Шейдер": "Shader"
};

export const LOADER_NOTE_EN = {
  fabric: "Lightweight loader ideal for optimization, QoL, and visuals",
  neoforge: "Modern successor to Forge for Minecraft 1.20.1+",
  forge: "Classic loader supporting older versions (1.7.10, 1.12.2)",
  quilt: "Fabric fork compatible with many client mods"
};

export const CATEGORY_EN = {
  optimization: {
    name: "Optimization",
    desc: "Higher FPS, faster startup, chunk caching, and lower memory use"
  },
  qol: {
    name: "Convenience",
    desc: "World map, zoom, mod menu, recipes, controls, and tooltips"
  },
  visual: {
    name: "Visuals",
    desc: "Particles, inventory effects, animations, shaders, lighting, and audio"
  }
};

export const SUMMARY_EN = {
  // Mods
  "stub-fabric-api": "Mandatory core library required by Fabric mods. Cannot be disabled.",
  "stub-sodium": "Rewrites the rendering engine for smoother FPS without altering visuals.",
  "stub-lithium": "Optimizes game ticks, physics, and mob AI without changing vanilla behavior.",
  "stub-ferritecore": "Reduces RAM usage from block states and models.",
  "stub-modernfix": "Speeds up game launch and cuts peak memory usage while loading.",
  "stub-entityculling": "Skips rendering entities hidden behind walls and terrain.",
  "stub-immediatelyfast": "Speeds up rendering for HUD, text, signs, and inventories.",
  "stub-foamfix": "Reduces memory usage on older Forge versions (1.7.10, 1.12.2).",
  "stub-bobby": "Caches visited chunks to disk for extended render distance on servers.",
  "stub-moreculling": "Culls hidden faces of blocks, leaves, signs, and item frames.",
  "stub-badoptimizations": "Small optimizations for sky, lightmap, and repeated client calculations.",
  "stub-dynamicfps": "Reduces CPU and GPU load when the game window is unfocused or minimized.",
  "stub-krypton": "Optimizes Minecraft's network stack for steadier multiplayer performance.",
  "stub-c2me": "Uses multithreading to speed up chunk generation, loading, and saving.",
  "stub-scalablelux": "Speeds up the lighting engine during active chunk generation.",
  "stub-noisium": "Optimizes world generation noise when creating new chunks.",
  "stub-threadtweak": "Tunes game thread scheduling for steadier frame pacing.",
  "stub-vmp": "Reduces tick lag in LAN or busy multiplayer sessions.",
  "stub-memoryleakfix": "Fixes known vanilla memory leaks on 1.16.5 to 1.20.4.",
  "stub-xaeros-world-map": "Fullscreen world map that saves explored tiles with smooth zoom.",
  "stub-zoomify": "Smooth configurable camera zoom bound to a key.",
  "stub-modmenu": "Lists installed mods with quick links to their settings.",
  "stub-reeses-sodium": "Cleaner vertical video settings layout for Sodium.",
  "stub-sodium-extra": "Extra toggles for video settings, animations, fog, and FPS overlay.",
  "stub-appleskin": "Displays saturation and food restoration values on the hunger bar.",
  "stub-shulkerboxtooltip": "Previews shulker box contents when hovering in your inventory.",
  "stub-betterf3": "Makes the F3 debug screen clean, colored, and customizable.",
  "stub-controlling": "Adds keybind search and conflict highlighting in Controls.",
  "stub-borderless": "Borderless fullscreen mode for instant Alt+Tab switching.",
  "stub-chatheads": "Shows player avatars next to chat messages.",
  "stub-languagereload": "Switches interface language instantly without reloading resources.",
  "stub-jei": "Convenient crafting recipe viewer without altering gameplay.",
  "stub-inventory-particles": "Adds customizable particle effects around items inside inventories.",
  "stub-inventory-animations": "Smooth fade, scale, and slide animations when opening menus.",
  "stub-visuality": "Ambient vanilla-style particles: hit sparks, crystal shine, splashes, fireflies.",
  "stub-subtle-effects": "Dozens of subtle environmental particles, steam, dust, and world details.",
  "stub-fallingleaves": "Gentle falling leaf particles tinted to match tree biomes.",
  "stub-make-bubbles-pop": "Makes underwater and surface bubbles pop realistically.",
  "stub-explosive-enhancement": "Overhauled explosion particles and shockwave effects.",
  "stub-wakes": "Water ripples and foam trails behind boats, players, and falling entities.",
  "stub-eating-animation": "Shows progressive bite and drink animations for food and potions.",
  "stub-not-enough-animations": "Brings eating, maps, and spyglass animations to third-person view.",
  "stub-first-person-model": "Renders your character body, legs, and motion when looking down.",
  "stub-blur-plus": "Soft background blur behind inventories, containers, and pause screens.",
  "stub-emf": "Enables custom animated mob models (required for Fresh Animations).",
  "stub-etf": "Random and emissive mob textures, blinking, and resource pack features.",
  "stub-iris": "Shader pack support designed to work cleanly with Sodium.",
  "stub-continuity": "Connects textures across glass, bookshelves, and sandstone.",
  "stub-3dskinlayers": "Turns the flat outer player skin layer into real 3D geometry.",
  "stub-dynamiclights": "Dynamic lighting from torches and lanterns held in hand.",
  "stub-soundphysics": "Adds realistic reverb and sound dampening in caves and behind walls.",

  // Resource packs
  "rp-fresh-animations": "Expressive mob animations, blinking, and smoother walking (needs EMF and ETF).",
  "rp-low-on-fire": "Lowers the fire overlay on screen so combat stays readable.",
  "rp-dramatic-skys": "Detailed clouds, sunsets, and night skies without shaders.",
  "rp-even-better-enchants": "Distinct icons and covers for every enchanted book.",
  "rp-better-lanterns": "Detailed 3D models for lanterns and torches.",
  "rp-cubic-sun-moon": "Clean updated sun and moon matching the vanilla look.",
  "rp-mandalas-gui": "Dark RPG-style theme for inventories, menus, and frames.",
  "rp-default-dark-mode": "Calm dark theme for the default Minecraft interface.",
  "rp-fast-better-grass": "Seamless side textures for grass, snow, and mycelium without FPS loss.",
  "rp-icons": "Minimal icons beside menu buttons and settings.",

  // Shaders
  "sh-complementary-reimagined": "Balanced lighting and performance keeping the vanilla aesthetic.",
  "sh-complementary-unbound": "More realistic clouds, reflections, and water built on Complementary.",
  "sh-bsl": "Warm soft lighting, volumetric fog, and smooth water.",
  "sh-makeup": "Fast configurable shader pack suited for low and mid-range PCs.",
  "sh-mellow": "Light atmospheric shader with soft colors and high FPS.",
  "sh-photon": "Natural skies, clouds, and realistic day/night lighting.",
  "sh-solas": "Expressive colored lighting and vivid sunsets.",
  "sh-bliss": "Smooth lighting with support for distant chunks and weather transitions.",
  "sh-miniature": "Tiny vanilla-style shader with shadows and minimal overhead.",
  "sh-rethinking-voxels": "Colored voxel lighting and crisp shadows for powerful GPUs."
};

export function locGroup(group) {
  return IS_RU ? group : (GROUP_EN[group] || group);
}

export function locSide(side) {
  return IS_RU ? side : (SIDE_EN[side] || side);
}

export function locTag(tag) {
  return IS_RU ? tag : (TAG_EN[tag] || tag);
}

export function locLoaderNote(loader) {
  return IS_RU ? loader.note : (LOADER_NOTE_EN[loader.id] || loader.note);
}

export function locCategory(cat) {
  if (IS_RU) return cat;
  const en = CATEGORY_EN[cat.id];
  return en ? { ...cat, name: en.name, desc: en.desc } : cat;
}

export function locSummary(item) {
  return IS_RU ? item.summary : (SUMMARY_EN[item.id] || item.summary);
}
