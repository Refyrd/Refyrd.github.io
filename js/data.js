// Curated lightweight, server-safe catalog with verified Modrinth slugs.
// Local entries act as instant initial/offline fallback until API sync finishes.

export const MC_VERSIONS = [
  { id: "26.4.1", label: "26.4.1", java: 25, group: "Новейшая", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3840, major: true },
  { id: "26.1.2", label: "26.1.2", java: 25, group: "Актуальная", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3840, major: true },
  { id: "1.21.11", label: "1.21.11", java: 21, group: "Популярная LTS", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3584, major: true },
  { id: "1.21.4", label: "1.21.4", java: 21, group: "Современная", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3584, major: true },
  { id: "1.21.1", label: "1.21.1", java: 21, group: "Популярная LTS", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3584, major: true },
  { id: "1.20.4", label: "1.20.4", java: 17, group: "Современная", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3328, major: true },
  { id: "1.20.1", label: "1.20.1", java: 17, group: "Популярная LTS", loaders: ["fabric", "neoforge", "forge", "quilt"], baseRamMb: 3328, major: true },
  { id: "1.19.2", label: "1.19.2", java: 17, group: "Стабильная", loaders: ["fabric", "forge", "quilt"], baseRamMb: 3072, major: true },
  { id: "1.18.2", label: "1.18.2", java: 17, group: "Стабильная", loaders: ["fabric", "forge", "quilt"], baseRamMb: 3072, major: true },
  { id: "1.16.5", label: "1.16.5", java: 8, group: "Классическая", loaders: ["fabric", "forge"], baseRamMb: 2560, major: true },
  { id: "1.12.2", label: "1.12.2", java: 8, group: "Классическая", loaders: ["forge"], baseRamMb: 2560, major: true },
  { id: "1.7.10", label: "1.7.10", java: 8, group: "Ретро", loaders: ["forge"], baseRamMb: 2048, major: true }
];

export const LOADERS = [
  {
    id: "fabric",
    name: "Fabric",
    overheadMb: 512,
    note: "Лёгкое ядро для оптимизации, удобства и визуала"
  },
  {
    id: "neoforge",
    name: "NeoForge",
    overheadMb: 1024,
    note: "Современное продолжение Forge для версий 1.20.1+"
  },
  {
    id: "forge",
    name: "Forge",
    overheadMb: 1024,
    note: "Классическое ядро с поддержкой старых версий (1.7.10, 1.12.2)"
  },
  {
    id: "quilt",
    name: "Quilt",
    overheadMb: 550,
    note: "Форк Fabric для совместимой части клиентских модов"
  }
];

export const MOD_CATEGORIES = [
  {
    id: "optimization",
    name: "Оптимизация",
    icon: "speed",
    desc: "Повышение FPS, быстрый запуск и снижение расхода памяти"
  },
  {
    id: "qol",
    name: "Удобство",
    icon: "tune",
    desc: "Меню модов, управление, чат и справочник рецептов"
  },
  {
    id: "visual",
    name: "Визуал",
    icon: "sun",
    desc: "Шейдеры, дальние чанки, стыки текстур, свет и звук"
  }
];

// Verified Modrinth slugs for curated optimization, convenience, and visual mods.
export const MOD_STUBS = [
  // Required base for Fabric (pinned first and locked when Fabric is selected)
  {
    id: "stub-fabric-api",
    slug: "fabric-api",
    name: "Fabric API",
    icon: "extension",
    category: "qol",
    summary: "Обязательная базовая библиотека для работы модов на Fabric. Нельзя отключить.",
    ramImpactMb: 80,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер",
    requiredForLoaders: ["fabric"]
  },

  // Optimization
  {
    id: "stub-sodium",
    slug: "sodium",
    name: "Sodium",
    icon: "speed",
    category: "optimization",
    summary: "Переписывает движок рендера для более плавного FPS без изменения графики.",
    ramImpactMb: 150,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-lithium",
    slug: "lithium",
    name: "Lithium",
    icon: "boltTimer",
    category: "optimization",
    summary: "Ускоряет игровую логику, физику и ИИ без изменения ванильных механик.",
    ramImpactMb: 90,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-ferritecore",
    slug: "ferrite-core",
    name: "FerriteCore",
    icon: "memory",
    category: "optimization",
    summary: "Уменьшает расход оперативной памяти моделями блоков и состояний.",
    ramImpactMb: -200,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-entityculling",
    slug: "entityculling",
    name: "Entity Culling",
    icon: "eyeOff",
    category: "optimization",
    summary: "Не рисует сущности, скрытые за стенами и рельефом.",
    ramImpactMb: 60,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-immediatelyfast",
    slug: "immediatelyfast",
    name: "ImmediatelyFast",
    icon: "display",
    category: "optimization",
    summary: "Ускоряет отрисовку интерфейса, текста, табличек и инвентаря.",
    ramImpactMb: 50,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.19.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-modernfix",
    slug: "modernfix",
    name: "ModernFix",
    icon: "memory",
    category: "optimization",
    summary: "Ускоряет запуск игры и снижает пиковое потребление RAM при загрузке.",
    ramImpactMb: -150,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-foamfix",
    slug: null,
    name: "Legacy FoamFix",
    icon: "memory",
    category: "optimization",
    summary: "Снижает потребление памяти в старых версиях Forge (1.7.10, 1.12.2).",
    ramImpactMb: -180,
    loaders: ["forge"],
    minVersion: "1.7.10",
    maxVersion: "1.12.2",
    side: "Клиент/Сервер"
  },

  // Convenience (server-safe, no automation or radar)
  {
    id: "stub-modmenu",
    slug: "modmenu",
    name: "Mod Menu",
    icon: "tune",
    category: "qol",
    summary: "Список установленных модов с быстрым переходом к их настройкам.",
    ramImpactMb: 40,
    loaders: ["fabric", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-controlling",
    slug: "controlling",
    name: "Controlling",
    icon: "keyboard",
    category: "qol",
    summary: "Поиск по клавишам и подсветка конфликтов в настройках управления.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-borderless",
    slug: "borderless-mining",
    name: "Borderless Mining",
    icon: "display",
    category: "qol",
    summary: "Полноэкранный режим без рамки для быстрого переключения по Alt+Tab.",
    ramImpactMb: 25,
    loaders: ["fabric", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-chatheads",
    slug: "chat-heads",
    name: "Chat Heads",
    icon: "chat",
    category: "qol",
    summary: "Показывает мини-аватарку игрока рядом с сообщением в чате.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-languagereload",
    slug: "language-reload",
    name: "Language Reload",
    icon: "globe",
    category: "qol",
    summary: "Мгновенное переключение языка интерфейса без перезагрузки ресурсов.",
    ramImpactMb: 25,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-jei",
    slug: "jei",
    name: "JEI",
    icon: "book",
    category: "qol",
    summary: "Удобный справочник рецептов крафта без вмешательства в геймплей.",
    ramImpactMb: 180,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.7.10",
    maxVersion: "26.9.9",
    side: "Клиент"
  },

  // Visual (client polish + realistic RAM weights)
  {
    id: "stub-bobby",
    slug: "bobby",
    name: "Bobby",
    icon: "horizon",
    category: "visual",
    summary: "Сохраняет увиденные чанки локально для высокой дальности прорисовки на серверах. Требует заметно больше памяти.",
    ramImpactMb: 2048,
    loaders: ["fabric"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-iris",
    slug: "iris",
    name: "Iris Shaders",
    icon: "sun",
    category: "visual",
    summary: "Поддержка шейдеров с полной совместимостью со Sodium.",
    ramImpactMb: 512,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-continuity",
    slug: "continuity",
    name: "Continuity",
    icon: "layers",
    category: "visual",
    summary: "Соединяет стыки стекла, книжных полок и других соседних текстур.",
    ramImpactMb: 60,
    loaders: ["fabric", "forge", "neoforge", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-3dskinlayers",
    slug: "3dskinlayers",
    name: "3D Skin Layers",
    icon: "person",
    category: "visual",
    summary: "Делает второй слой скина игрока объёмным вместо плоского.",
    ramImpactMb: 40,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-zoomify",
    slug: "zoomify",
    name: "Zoomify",
    icon: "zoom",
    category: "visual",
    summary: "Плавное приближение камеры по клавише с гибкими настройками.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-dynamiclights",
    slug: "lambdynamiclights",
    name: "LambDynamicLights",
    icon: "bulb",
    category: "visual",
    summary: "Свет от факела или фонаря в руке без установки блока на землю.",
    ramImpactMb: 90,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-soundphysics",
    slug: "sound-physics-remastered",
    name: "Sound Physics Remastered",
    icon: "sound",
    category: "visual",
    summary: "Добавляет мягкое эхо и приглушение звуков в пещерах и за стенами.",
    ramImpactMb: 60,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  }
];

export const DEFAULT_MOD_IDS = [
  "stub-fabric-api",
  "stub-sodium",
  "stub-lithium",
  "stub-ferritecore",
  "stub-entityculling",
  "stub-immediatelyfast",
  "stub-modernfix",
  "stub-modmenu"
];

export const SYSTEM_RAM_OPTIONS = [4, 6, 8, 12, 16, 24, 32, 48, 64];
export const JAVA_VERSIONS = [8, 17, 21, 25];
