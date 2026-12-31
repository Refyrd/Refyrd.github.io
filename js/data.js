/* Local stub catalog for Minecraft versions, loaders, mods, and presets.
 * No external API calls are made in this shell version.
 */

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
    note: "Лёгкое и быстрое ядро, лучший выбор для оптимизации и Vanilla+"
  },
  {
    id: "neoforge",
    name: "NeoForge",
    overheadMb: 550,
    note: "Современное продолжение Forge для крупных контент-сборок (1.20.1+)"
  },
  {
    id: "forge",
    name: "Forge",
    overheadMb: 650,
    note: "Классическое ядро с огромной базой старых и новых модов"
  },
  {
    id: "quilt",
    name: "Quilt",
    overheadMb: 280,
    note: "Форк Fabric с расширенным API для разработчиков (совместим с частью модов)"
  }
];

export const MOD_CATEGORIES = [
  { id: "all", name: "Все" },
  { id: "optimization", name: "Оптимизация" },
  { id: "qol", name: "Удобство" },
  { id: "interface", name: "Интерфейс" },
  { id: "graphics", name: "Графика" },
  { id: "content", name: "Контент" },
  { id: "library", name: "Библиотеки" }
];

/* Stub mod entries — placeholders standing in for future Modrinth / CurseForge API results */
export const MOD_STUBS = [
  // Optimization
  {
    id: "stub-sodium",
    name: "Sodium (заглушка)",
    category: "optimization",
    summary: "Переписывает движок рендера для заметного прироста FPS и плавности кадров.",
    ramImpactMb: 140,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-lithium",
    name: "Lithium (заглушка)",
    category: "optimization",
    summary: "Ускоряет логику тиков, физику и ИИ мобов без изменения ванильных механик.",
    ramImpactMb: 80,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-ferritecore",
    name: "FerriteCore (заглушка)",
    category: "optimization",
    summary: "Снижает потребление оперативной памяти моделями блоков и состояний.",
    ramImpactMb: -260,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-entityculling",
    name: "Entity Culling (заглушка)",
    category: "optimization",
    summary: "Не рендерит сущности и блок-энтити, скрытые за стенами и рельефом.",
    ramImpactMb: 60,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-immediatelyfast",
    name: "ImmediatelyFast (заглушка)",
    category: "optimization",
    summary: "Оптимизирует отрисовку HUD, текста, инвентаря и табличек.",
    ramImpactMb: 50,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.19.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-modernfix",
    name: "ModernFix (заглушка)",
    category: "optimization",
    summary: "Ускоряет загрузку сборок и сокращает пиковое потребление RAM при старте.",
    ramImpactMb: -180,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-foamfix",
    name: "Legacy FoamFix (заглушка)",
    category: "optimization",
    summary: "Классическая оптимизация потребления памяти для старых сборок Forge.",
    ramImpactMb: -220,
    loaders: ["forge"],
    minVersion: "1.7.10",
    maxVersion: "1.12.2",
    side: "Клиент/Сервер"
  },

  // QoL / Convenience
  {
    id: "stub-jei",
    name: "JEI / REI (заглушка)",
    category: "qol",
    summary: "Просмотр рецептов крафта, переплавки и применений предметов прямо в инвентаре.",
    ramImpactMb: 190,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-mousetweaks",
    name: "Mouse Tweaks (заглушка)",
    category: "qol",
    summary: "Удобное перетаскивание предметов колесом и зажатой кнопкой мыши.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-appleskin",
    name: "AppleSkin (заглушка)",
    category: "qol",
    summary: "Показывает уровень насыщения и восстановление голода на шкале еды.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-inventorysorter",
    name: "Inventory Sorter (заглушка)",
    category: "qol",
    summary: "Быстрая сортировка сундуков и инвентаря по нажатию одной кнопки.",
    ramImpactMb: 40,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-waystones",
    name: "Waystones (заглушка)",
    category: "qol",
    summary: "Добавляет путевые камни для быстрого перемещения между точками мира.",
    ramImpactMb: 120,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },

  // Interface
  {
    id: "stub-jade",
    name: "Jade / WAILA (заглушка)",
    category: "interface",
    summary: "Информационная подсказка о блоке или мобе под прицелом.",
    ramImpactMb: 55,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-minimap",
    name: "Xaero Minimap (заглушка)",
    category: "interface",
    summary: "Аккуратная миникарта с метками, отображением мобов и координатами.",
    ramImpactMb: 160,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-modmenu",
    name: "Mod Menu (заглушка)",
    category: "interface",
    summary: "Удобный список установленных модов и переход к их настройкам.",
    ramImpactMb: 35,
    loaders: ["fabric", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },

  // Graphics & Shaders
  {
    id: "stub-iris",
    name: "Iris Shaders (заглушка)",
    category: "graphics",
    summary: "Поддержка современных шейдер-паков с совместимостью со Sodium.",
    ramImpactMb: 320,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-zoomify",
    name: "Zoomify (заглушка)",
    category: "graphics",
    summary: "Плавное приближение камеры по клавише с гибкими настройками.",
    ramImpactMb: 25,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },
  {
    id: "stub-dynamiclights",
    name: "Dynamic Lights (заглушка)",
    category: "graphics",
    summary: "Динамическое освещение от факелов и светящихся предметов в руках.",
    ramImpactMb: 90,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент"
  },

  // Content (higher RAM weight)
  {
    id: "stub-biomes",
    name: "Biome Pack (заглушка)",
    category: "content",
    summary: "Расширенная генерация новых биомов, растительности и структур.",
    ramImpactMb: 520,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-tech",
    name: "Tech & Automation (заглушка)",
    category: "content",
    summary: "Крупный индустриальный мод с механизмами, трубами и энергосетями.",
    ramImpactMb: 680,
    loaders: ["neoforge", "forge", "fabric"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-magic",
    name: "Arcane Content (заглушка)",
    category: "content",
    summary: "Магическая прогрессия, ритуалы, новые измерения и боссы.",
    ramImpactMb: 610,
    loaders: ["neoforge", "forge", "fabric"],
    minVersion: "1.7.10",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-dungeons",
    name: "Structures & Dungeons (заглушка)",
    category: "content",
    summary: "Десятки новых подземелий, башен и улучшенных деревень по всему миру.",
    ramImpactMb: 440,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },

  // Libraries
  {
    id: "stub-fabric-api",
    name: "Fabric API (заглушка)",
    category: "library",
    summary: "Базовая библиотека, необходимая для большинства модов на Fabric.",
    ramImpactMb: 65,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-cloth-config",
    name: "Cloth Config (заглушка)",
    category: "library",
    summary: "Общий движок экранов конфигурации для модов интерфейса и QoL.",
    ramImpactMb: 40,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.21.4",
    side: "Клиент/Сервер"
  }
];

export const PRESETS = [
  {
    id: "fps",
    name: "FPS Boost",
    icon: "bolt",
    desc: "Минимум нагрузки, максимум кадров и плавности",
    suggestedName: "Clean FPS Pack",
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
    name: "Vanilla+",
    icon: "sparkle",
    desc: "Оптимизация, удобство, интерфейс и лёгкие шейдеры",
    suggestedName: "Vanilla Plus",
    version: "1.21.1",
    loader: "fabric",
    mods: [
      "stub-fabric-api",
      "stub-cloth-config",
      "stub-sodium",
      "stub-lithium",
      "stub-ferritecore",
      "stub-modernfix",
      "stub-jei",
      "stub-mousetweaks",
      "stub-appleskin",
      "stub-jade",
      "stub-minimap",
      "stub-modmenu",
      "stub-iris",
      "stub-zoomify"
    ],
    shadersEnabled: true,
    hdTexturesEnabled: false,
    localServerEnabled: false
  },
  {
    id: "heavy-rpg",
    name: "Крупная сборка",
    icon: "layers",
    desc: "Контентные моды, биомы, механизмы и повышенная RAM",
    suggestedName: "Frontier Modpack",
    version: "1.20.1",
    loader: "forge",
    mods: [
      "stub-ferritecore",
      "stub-modernfix",
      "stub-entityculling",
      "stub-jei",
      "stub-mousetweaks",
      "stub-inventorysorter",
      "stub-waystones",
      "stub-jade",
      "stub-minimap",
      "stub-biomes",
      "stub-tech",
      "stub-magic",
      "stub-dungeons",
      "stub-cloth-config"
    ],
    shadersEnabled: false,
    hdTexturesEnabled: true,
    localServerEnabled: false
  }
];

export const SYSTEM_RAM_OPTIONS = [4, 6, 8, 12, 16, 24, 32, 48, 64];
