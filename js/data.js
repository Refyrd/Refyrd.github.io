// Local stub catalog: only lightweight, server-safe client/optimization mods.
// No cheat-adjacent utilities (no mouse tweaks, inventory sorters, minimaps, or info overlays) and no heavy content packs.

export const MC_VERSIONS = [
  { id: "1.21.4", label: "1.21.4", java: 21, group: "Актуальная", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 2650 },
  { id: "1.21.1", label: "1.21.1", java: 21, group: "Популярная LTS", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 2600 },
  { id: "1.20.4", label: "1.20.4", java: 17, group: "Современная", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 2450 },
  { id: "1.20.1", label: "1.20.1", java: 17, group: "Популярная LTS", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 2400 },
  { id: "1.19.2", label: "1.19.2", java: 17, group: "Стабильная", loaders: ["fabric", "forge", "quilt"], baseRamMb: 2250 },
  { id: "1.18.2", label: "1.18.2", java: 17, group: "Стабильная", loaders: ["fabric", "forge", "quilt"], baseRamMb: 2150 },
  { id: "1.16.5", label: "1.16.5", java: 8, group: "Классическая", loaders: ["fabric", "forge"], baseRamMb: 1950 },
  { id: "1.12.2", label: "1.12.2", java: 8, group: "Классическая", loaders: ["forge"], baseRamMb: 1750 },
  { id: "1.7.10", label: "1.7.10", java: 8, group: "Ретро", loaders: ["forge"], baseRamMb: 1450 }
];

export const LOADERS = [
  {
    id: "fabric",
    name: "Fabric",
    overheadMb: 250,
    note: "Лёгкое ядро: лучший вариант для оптимизации, удобства и визуала"
  },
  {
    id: "neoforge",
    name: "NeoForge",
    overheadMb: 550,
    note: "Современное продолжение Forge для версий 1.20.1+"
  },
  {
    id: "forge",
    name: "Forge",
    overheadMb: 650,
    note: "Классическое ядро с поддержкой старых версий (1.7.10, 1.12.2)"
  },
  {
    id: "quilt",
    name: "Quilt",
    overheadMb: 280,
    note: "Форк Fabric для совместимой части клиентских модов"
  }
];

export const MOD_CATEGORIES = [
  { id: "optimization", name: "Оптимизация" },
  { id: "qol", name: "Удобство" },
  { id: "visual", name: "Визуал" }
];

// Placeholder entries standing in for future Modrinth / CurseForge API results.
export const MOD_STUBS = [
  // Optimization
  {
    id: "stub-sodium",
    name: "Sodium",
    icon: "speed",
    category: "optimization",
    summary: "Переписывает движок рендера для более плавного FPS без изменения графики.",
    ramImpactMb: 120,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-lithium",
    name: "Lithium",
    icon: "boltTimer",
    category: "optimization",
    summary: "Ускоряет игровую логику, физику и ИИ без изменения ванильных механик.",
    ramImpactMb: 70,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-ferritecore",
    name: "FerriteCore",
    icon: "memory",
    category: "optimization",
    summary: "Уменьшает расход оперативной памяти моделями блоков и состояний.",
    ramImpactMb: -260,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-entityculling",
    name: "Entity Culling",
    icon: "eyeOff",
    category: "optimization",
    summary: "Не рисует сущности, скрытые за стенами и рельефом.",
    ramImpactMb: 55,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-immediatelyfast",
    name: "ImmediatelyFast",
    icon: "display",
    category: "optimization",
    summary: "Ускоряет отрисовку интерфейса, текста, табличек и инвентаря.",
    ramImpactMb: 45,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.19.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-modernfix",
    name: "ModernFix",
    icon: "memory",
    category: "optimization",
    summary: "Ускоряет запуск игры и снижает пиковое потребление RAM при загрузке.",
    ramImpactMb: -180,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-foamfix",
    name: "Legacy FoamFix",
    icon: "memory",
    category: "optimization",
    summary: "Снижает потребление памяти в старых версиях Forge (1.7.10, 1.12.2).",
    ramImpactMb: -220,
    loaders: ["forge"],
    minVersion: "1.7.10",
    maxVersion: "1.12.2",
    side: "Клиент/Сервер"
  },

  // Convenience (strictly server-safe, no gameplay automation or radar)
  {
    id: "stub-fabric-api",
    name: "Fabric API",
    icon: "extension",
    category: "qol",
    summary: "Базовая библиотека, которая нужна большинству модов на Fabric.",
    ramImpactMb: 60,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-modmenu",
    name: "Mod Menu",
    icon: "tune",
    category: "qol",
    summary: "Список установленных модов с быстрым переходом к их настройкам.",
    ramImpactMb: 35,
    loaders: ["fabric", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-controlling",
    name: "Controlling",
    icon: "keyboard",
    category: "qol",
    summary: "Поиск по клавишам и подсветка конфликтов в настройках управления.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-borderless",
    name: "Borderless Window",
    icon: "display",
    category: "qol",
    summary: "Полноэкранный режим без рамки для быстрого переключения по Alt+Tab.",
    ramImpactMb: 20,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-chatheads",
    name: "Chat Heads",
    icon: "chat",
    category: "qol",
    summary: "Показывает мини-аватарку игрока рядом с сообщением в чате.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-languagereload",
    name: "Language Reload",
    icon: "globe",
    category: "qol",
    summary: "Мгновенное переключение языка интерфейса без перезагрузки ресурсов.",
    ramImpactMb: 20,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-jei",
    name: "JEI / REI",
    icon: "book",
    category: "qol",
    summary: "Удобный справочник рецептов крафта без вмешательства в геймплей.",
    ramImpactMb: 120,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент"
  },

  // Visual (lightweight client polish inspired by vanilla-friendly packs)
  {
    id: "stub-iris",
    name: "Iris Shaders",
    icon: "sun",
    category: "visual",
    summary: "Лёгкая поддержка шейдеров с полной совместимостью со Sodium.",
    ramImpactMb: 260,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-continuity",
    name: "Continuity",
    icon: "layers",
    category: "visual",
    summary: "Соединяет стыки стекла, книжных полок и других соседних текстур.",
    ramImpactMb: 45,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-3dskinlayers",
    name: "3D Skin Layers",
    icon: "person",
    category: "visual",
    summary: "Делает второй слой скина игрока объёмным вместо плоского.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-zoomify",
    name: "Zoomify",
    icon: "zoom",
    category: "visual",
    summary: "Плавное приближение камеры по клавише с гибкими настройками.",
    ramImpactMb: 25,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-dynamiclights",
    name: "Dynamic Lights",
    icon: "bulb",
    category: "visual",
    summary: "Свет от факела или фонаря в руке без установки блока на землю.",
    ramImpactMb: 75,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-soundphysics",
    name: "Sound Physics",
    icon: "sound",
    category: "visual",
    summary: "Добавляет мягкое эхо и приглушение звуков в пещерах и за стенами.",
    ramImpactMb: 40,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  }
];

export const PRESETS = [
  {
    id: "fps",
    name: "Только оптимизация",
    icon: "speed",
    desc: "Чистый минимум для плавного FPS на любом сервере",
    suggestedName: "Clean FPS",
    version: "1.21.4",
    loader: "fabric",
    mods: [
      "stub-fabric-api",
      "stub-sodium",
      "stub-lithium",
      "stub-ferritecore",
      "stub-entityculling",
      "stub-immediatelyfast",
      "stub-modernfix",
      "stub-modmenu"
    ],
    shadersEnabled: false,
    hdTexturesEnabled: false,
    localServerEnabled: false
  },
  {
    id: "vanilla-plus",
    name: "Ваниль + удобство",
    icon: "tune",
    desc: "Оптимизация и аккуратные клиентские улучшения без лишнего",
    suggestedName: "Vanilla Clean",
    version: "1.21.1",
    loader: "fabric",
    mods: [
      "stub-fabric-api",
      "stub-sodium",
      "stub-lithium",
      "stub-ferritecore",
      "stub-entityculling",
      "stub-immediatelyfast",
      "stub-modernfix",
      "stub-modmenu",
      "stub-controlling",
      "stub-borderless",
      "stub-chatheads",
      "stub-languagereload"
    ],
    shadersEnabled: false,
    hdTexturesEnabled: false,
    localServerEnabled: false
  },
  {
    id: "visual-pack",
    name: "Оптимизация + визуал",
    icon: "sun",
    desc: "Плавная картинка, шейдеры, объёмные скины и живой звук",
    suggestedName: "Aest Clean Pack",
    version: "1.21.1",
    loader: "fabric",
    mods: [
      "stub-fabric-api",
      "stub-sodium",
      "stub-lithium",
      "stub-ferritecore",
      "stub-entityculling",
      "stub-modernfix",
      "stub-modmenu",
      "stub-chatheads",
      "stub-iris",
      "stub-continuity",
      "stub-3dskinlayers",
      "stub-zoomify",
      "stub-dynamiclights",
      "stub-soundphysics"
    ],
    shadersEnabled: true,
    hdTexturesEnabled: false,
    localServerEnabled: false
  }
];

export const SYSTEM_RAM_OPTIONS = [4, 6, 8, 12, 16, 24, 32, 48, 64];
