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
    desc: "Повышение FPS, быстрый запуск, кеш чанков и снижение расхода памяти"
  },
  {
    id: "qol",
    name: "Удобство",
    icon: "tune",
    desc: "Карта мира, зум, меню модов, рецепты, управление и подсказки"
  },
  {
    id: "visual",
    name: "Визуал",
    icon: "sun",
    desc: "Партиклы, эффекты в инвентаре, анимации, шейдеры, свет и звук"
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

  // Optimization: Recommended
  {
    id: "stub-sodium",
    slug: "sodium",
    name: "Sodium",
    icon: "speed",
    category: "optimization",
    tier: "recommended",
    summary: "Переписывает движок рендера для более плавного FPS без изменения графики.",
    ramImpactMb: 120,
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
    tier: "recommended",
    summary: "Ускоряет игровую логику, физику и ИИ без изменения ванильных механик.",
    ramImpactMb: 60,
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
    tier: "recommended",
    summary: "Уменьшает расход оперативной памяти моделями блоков и состояний.",
    ramImpactMb: -200,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-modernfix",
    slug: "modernfix",
    name: "ModernFix",
    icon: "memory",
    category: "optimization",
    tier: "recommended",
    summary: "Ускоряет запуск игры и снижает пиковое потребление RAM при загрузке.",
    ramImpactMb: -150,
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
    tier: "recommended",
    summary: "Не рисует сущности, скрытые за стенами и рельефом.",
    ramImpactMb: 50,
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
    tier: "recommended",
    summary: "Ускоряет отрисовку интерфейса, текста, табличек и инвентаря.",
    ramImpactMb: 40,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.19.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-foamfix",
    slug: null,
    name: "Legacy FoamFix",
    icon: "memory",
    category: "optimization",
    tier: "recommended",
    summary: "Снижает потребление памяти в старых версиях Forge (1.7.10, 1.12.2).",
    ramImpactMb: -180,
    loaders: ["forge"],
    minVersion: "1.7.10",
    maxVersion: "1.12.2",
    side: "Клиент/Сервер"
  },

  // Optimization: Optional
  {
    id: "stub-bobby",
    slug: "bobby",
    name: "Bobby",
    icon: "horizon",
    category: "optimization",
    tier: "optional",
    summary: "Кеширует увиденные чанки на диск для высокой дальности прорисовки на серверах.",
    ramImpactMb: 512,
    loaders: ["fabric"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-moreculling",
    slug: "moreculling",
    name: "More Culling",
    icon: "eyeOff",
    category: "optimization",
    tier: "optional",
    summary: "Отсекает невидимые грани блоков, листвы, табличек и рамок.",
    ramImpactMb: 35,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-badoptimizations",
    slug: "badoptimizations",
    name: "BadOptimizations",
    icon: "boltTimer",
    category: "optimization",
    tier: "optional",
    summary: "Набор микро-оптимизаций для неба, освещения и повторяющихся вычислений.",
    ramImpactMb: 20,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-dynamicfps",
    slug: "dynamic-fps",
    name: "Dynamic FPS",
    icon: "pause",
    category: "optimization",
    tier: "optional",
    summary: "Снижает нагрузку на CPU и GPU, когда окно игры свёрнуто или не в фокусе.",
    ramImpactMb: 20,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-krypton",
    slug: "krypton",
    name: "Krypton",
    icon: "network",
    category: "optimization",
    tier: "optional",
    summary: "Оптимизирует сетевой стек Minecraft для более стабильной работы на серверах.",
    ramImpactMb: 25,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-c2me",
    slug: "c2me-fabric",
    name: "C2ME",
    icon: "cpu",
    category: "optimization",
    tier: "optional",
    summary: "Ускоряет генерацию, загрузку и сохранение чанков за счёт многопоточности.",
    ramImpactMb: 256,
    loaders: ["fabric"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-scalablelux",
    slug: "scalablelux",
    name: "ScalableLux",
    icon: "bulb",
    category: "optimization",
    tier: "optional",
    summary: "Ускоряет движок освещения (полезно при активной генерации чанков).",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge"],
    minVersion: "1.20.4",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-noisium",
    slug: "noisium",
    name: "Noisium",
    icon: "speed",
    category: "optimization",
    tier: "optional",
    summary: "Оптимизирует генерацию шума мира при создании новых территорий.",
    ramImpactMb: 35,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.19.2",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-threadtweak",
    slug: "threadtweak",
    name: "ThreadTweak",
    icon: "cpu",
    category: "optimization",
    tier: "optional",
    summary: "Улучшает приоритеты потоков игры для ровного времени кадра.",
    ramImpactMb: 15,
    loaders: ["fabric", "quilt"],
    minVersion: "1.20.1",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-vmp",
    slug: "vmp-fabric",
    name: "Very Many Players (VMP)",
    icon: "network",
    category: "optimization",
    tier: "optional",
    summary: "Снижает лаги тиков при игре по LAN или на сервере с большим числом игроков.",
    ramImpactMb: 30,
    loaders: ["fabric"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент/Сервер"
  },
  {
    id: "stub-memoryleakfix",
    slug: "memoryleakfix",
    name: "Memory Leak Fix",
    icon: "memory",
    category: "optimization",
    tier: "optional",
    summary: "Исправляет известные утечки памяти (актуально для 1.16.5 - 1.20.4).",
    ramImpactMb: -80,
    loaders: ["fabric", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "1.20.4",
    side: "Клиент/Сервер"
  },

  // Convenience (map, zoom, settings, tooltips, recipes)
  {
    id: "stub-xaeros-world-map",
    slug: "xaeros-world-map",
    name: "Xaero's World Map",
    icon: "map",
    category: "qol",
    summary: "Полноэкранная карта изученного мира с сохранением тайлов и масштабированием.",
    ramImpactMb: 180,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-zoomify",
    slug: "zoomify",
    name: "Zoomify",
    icon: "zoom",
    category: "qol",
    summary: "Плавное приближение камеры по клавише с гибкими настройками.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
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
    id: "stub-reeses-sodium",
    slug: "reeses-sodium-options",
    name: "Reese's Sodium Options",
    icon: "tune",
    category: "qol",
    summary: "Более удобное вертикальное меню настроек графики для Sodium.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-sodium-extra",
    slug: "sodium-extra",
    name: "Sodium Extra",
    icon: "display",
    category: "qol",
    summary: "Дополнительные переключатели графики, анимаций, тумана и FPS-счётчика.",
    ramImpactMb: 35,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-appleskin",
    slug: "appleskin",
    name: "AppleSkin",
    icon: "heart",
    category: "qol",
    summary: "Показывает уровень насыщения и сколько еда восстановит голода.",
    ramImpactMb: 20,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.12.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-shulkerboxtooltip",
    slug: "shulkerboxtooltip",
    name: "Shulker Box Tooltip",
    icon: "box",
    category: "qol",
    summary: "Предпросмотр содержимого шалкера прямо при наведении в инвентаре.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-betterf3",
    slug: "betterf3",
    name: "BetterF3",
    icon: "terminal",
    category: "qol",
    summary: "Делает экран отладки F3 аккуратным, цветным и настраиваемым.",
    ramImpactMb: 25,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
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
    ramImpactMb: 160,
    loaders: ["fabric", "neoforge", "forge"],
    minVersion: "1.7.10",
    maxVersion: "26.9.9",
    side: "Клиент"
  },

  // Visual (particles, inventory effects, animations, shaders, sound)
  {
    id: "stub-inventory-particles",
    slug: "inventory-particles",
    name: "Inventory Particles",
    icon: "bulb",
    category: "visual",
    summary: "Живые партиклы прямо в инвентаре и контейнерах вокруг предметов.",
    ramImpactMb: 45,
    loaders: ["fabric", "forge", "neoforge"],
    minVersion: "1.19.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-inventory-animations",
    slug: "inventory-animations",
    name: "Inventory Animations",
    icon: "layers",
    category: "visual",
    summary: "Плавное появление, масштаб и затухание при открытии инвентаря и меню.",
    ramImpactMb: 20,
    loaders: ["fabric", "neoforge"],
    minVersion: "1.20.1",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-visuality",
    slug: "visuality",
    name: "Visuality",
    icon: "sun",
    category: "visual",
    summary: "Красивые партиклы: искры ударов, блеск кристаллов, брызги воды и светлячки.",
    ramImpactMb: 40,
    loaders: ["fabric", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-subtle-effects",
    slug: "subtle-effects",
    name: "Subtle Effects",
    icon: "bulb",
    category: "visual",
    summary: "Множество мелких атмосферных партиклов, пара, пыли и деталей в мире.",
    ramImpactMb: 55,
    loaders: ["fabric", "forge", "neoforge"],
    minVersion: "1.20.1",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-fallingleaves",
    slug: "fallingleaves",
    name: "Falling Leaves",
    icon: "layers",
    category: "visual",
    summary: "Падающие листья с деревьев, цвет зависит от биома и типа листвы.",
    ramImpactMb: 30,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-make-bubbles-pop",
    slug: "make_bubbles_pop",
    name: "Make Bubbles Pop",
    icon: "bulb",
    category: "visual",
    summary: "Реалистично лопающиеся пузырьки на поверхности воды и под водой.",
    ramImpactMb: 20,
    loaders: ["fabric", "forge", "neoforge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-explosive-enhancement",
    slug: "explosive-enhancement",
    name: "Explosive Enhancement",
    icon: "boltTimer",
    category: "visual",
    summary: "Переработанные партиклы и ударная волна от взрывов TNT и криперов.",
    ramImpactMb: 35,
    loaders: ["fabric"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-wakes",
    slug: "wakes",
    name: "Wakes",
    icon: "horizon",
    category: "visual",
    summary: "Круги и пенный след на воде от лодок, игроков и падающих сущностей.",
    ramImpactMb: 40,
    loaders: ["fabric"],
    minVersion: "1.19.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-eating-animation",
    slug: "eating-animation",
    name: "Eating Animation",
    icon: "heart",
    category: "visual",
    summary: "Плавная анимация откусывания еды и питья зелий прямо в руке.",
    ramImpactMb: 20,
    loaders: ["fabric"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-not-enough-animations",
    slug: "not-enough-animations",
    name: "Not Enough Animations",
    icon: "person",
    category: "visual",
    summary: "Добавляет анимации от третьего лица (еда, карты, подзорная труба и др.).",
    ramImpactMb: 30,
    loaders: ["fabric", "forge", "neoforge"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-first-person-model",
    slug: "first-person-model",
    name: "First-person Model",
    icon: "person",
    category: "visual",
    summary: "Показывает тело, ноги и движения персонажа при взгляде вниз от первого лица.",
    ramImpactMb: 35,
    loaders: ["fabric", "forge", "neoforge"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-blur-plus",
    slug: "blur-plus",
    name: "Blur+",
    icon: "display",
    category: "visual",
    summary: "Мягкое размытие фона при открытии инвентаря, сундуков и паузы.",
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "quilt"],
    minVersion: "1.20.1",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-emf",
    slug: "entity-model-features",
    name: "[EMF] Entity Model Features",
    icon: "cube",
    category: "visual",
    summary: "Поддержка анимированных моделей мобов (нужно для Fresh Animations).",
    ramImpactMb: 45,
    loaders: ["fabric", "forge", "neoforge", "quilt"],
    minVersion: "1.18.2",
    maxVersion: "26.9.9",
    side: "Клиент"
  },
  {
    id: "stub-etf",
    slug: "entitytexturefeatures",
    name: "[ETF] Entity Texture Features",
    icon: "layers",
    category: "visual",
    summary: "Случайные и светящиеся текстуры мобов, моргание и поддержка ресурспаков.",
    ramImpactMb: 40,
    loaders: ["fabric", "forge", "neoforge", "quilt"],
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
    ramImpactMb: 384,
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
    ramImpactMb: 50,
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
    ramImpactMb: 30,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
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
    ramImpactMb: 70,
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
    ramImpactMb: 50,
    loaders: ["fabric", "neoforge", "forge", "quilt"],
    minVersion: "1.16.5",
    maxVersion: "26.9.9",
    side: "Клиент"
  }
];

export const RESOURCE_PACKS = [
  {
    id: "rp-fresh-animations",
    slug: "fresh-animations",
    name: "Fresh Animations",
    icon: "person",
    summary: "Живые анимации мобов, моргание и плавная походка (нужны EMF и ETF).",
    tag: "Анимации"
  },
  {
    id: "rp-low-on-fire",
    slug: "low-on-fire",
    name: "Low On Fire",
    icon: "sun",
    summary: "Опускает пламя ниже на экране, чтобы оно не мешало обзору.",
    tag: "Комфорт"
  },
  {
    id: "rp-dramatic-skys",
    slug: "dramatic-skys",
    name: "Dramatic Skys",
    icon: "horizon",
    summary: "Реалистичные облака, закаты и ночное небо без шейдеров.",
    tag: "Небо"
  },
  {
    id: "rp-even-better-enchants",
    slug: "even-better-enchants",
    name: "Even Better Enchants",
    icon: "book",
    summary: "Уникальные иконки и обложки для книг зачарований.",
    tag: "Предметы"
  },
  {
    id: "rp-better-lanterns",
    slug: "better-lanterns",
    name: "Better Lanterns",
    icon: "bulb",
    summary: "Детализированные 3D-модели фонарей и факелов.",
    tag: "Детали"
  },
  {
    id: "rp-cubic-sun-moon",
    slug: "cubic-sun-moon",
    name: "Cubic Sun & Moon",
    icon: "moon",
    summary: "Аккуратные обновлённые солнце и луна в ванильном стиле.",
    tag: "Небо"
  },
  {
    id: "rp-mandalas-gui",
    slug: "mandalas-gui-dark-mode",
    name: "Mandala's GUI Dark Mode",
    icon: "display",
    summary: "Тёмное оформление инвентаря, меню и рамок в стиле RPG.",
    tag: "Интерфейс"
  },
  {
    id: "rp-default-dark-mode",
    slug: "default-dark-mode",
    name: "Default Dark Mode",
    icon: "moon",
    summary: "Спокойная тёмная тема для стандартного интерфейса Minecraft.",
    tag: "Интерфейс"
  },
  {
    id: "rp-fast-better-grass",
    slug: "fast-better-grass",
    name: "Fast Better Grass",
    icon: "layers",
    summary: "Делает траву, снег и мицелий цельными по бокам без потери FPS.",
    tag: "Блоки"
  },
  {
    id: "rp-icons",
    slug: "icons",
    name: "Icons",
    icon: "image",
    summary: "Минималистичные иконки рядом с кнопками и настройками меню.",
    tag: "Интерфейс"
  }
];

export const SHADERS = [
  {
    id: "sh-complementary-reimagined",
    slug: "complementary-reimagined",
    name: "Complementary Reimagined",
    icon: "sun",
    summary: "Эталонный баланс ванильного стиля, освещения и производительности.",
    tag: "Универсальный"
  },
  {
    id: "sh-complementary-unbound",
    slug: "complementary-unbound",
    name: "Complementary Unbound",
    icon: "sun",
    summary: "Более реалистичные облака, отражения и вода на базе Complementary.",
    tag: "Реализм"
  },
  {
    id: "sh-bsl",
    slug: "bsl-shaders",
    name: "BSL Shaders",
    icon: "bulb",
    summary: "Мягкое тёплое освещение, объёмный туман и плавная вода.",
    tag: "Мягкий свет"
  },
  {
    id: "sh-makeup",
    slug: "makeup-ultra-fast-shaders",
    name: "MakeUp Ultra Fast",
    icon: "speed",
    summary: "Один из самых быстрых шейдеров для слабых и средних ПК.",
    tag: "Лёгкий"
  },
  {
    id: "sh-mellow",
    slug: "mellow",
    name: "Mellow",
    icon: "heart",
    summary: "Лёгкий атмосферный шейдер с приятной палитрой и высоким FPS.",
    tag: "Лёгкий"
  },
  {
    id: "sh-photon",
    slug: "photon-shader",
    name: "Photon Shaders",
    icon: "horizon",
    summary: "Натуральное небо, облака и реалистичный дневной и ночной свет.",
    tag: "Реализм"
  },
  {
    id: "sh-solas",
    slug: "solas-shader",
    name: "Solas Shader",
    icon: "bulb",
    summary: "Выразительное цветное освещение и эффектные сумерки.",
    tag: "Атмосфера"
  },
  {
    id: "sh-bliss",
    slug: "bliss-shader",
    name: "Bliss Shaders",
    icon: "horizon",
    summary: "Плавное освещение с поддержкой далёких чанков и смен погоды.",
    tag: "Дальние чанки"
  },
  {
    id: "sh-miniature",
    slug: "miniature-shader",
    name: "Miniature Shader",
    icon: "cube",
    summary: "Крошечный шейдер в духе ванили с тенями и минимальной нагрузкой.",
    tag: "Ультра-лёгкий"
  },
  {
    id: "sh-rethinking-voxels",
    slug: "rethinking-voxels",
    name: "Rethinking Voxels",
    icon: "cube",
    summary: "Трассировка цветного света и чёткие тени для мощных видеокарт.",
    tag: "Тяжёлый"
  }
];

export const DEFAULT_MOD_IDS = [
  "stub-fabric-api",
  "stub-sodium",
  "stub-lithium",
  "stub-ferritecore",
  "stub-modernfix",
  "stub-entityculling",
  "stub-immediatelyfast",
  "stub-modmenu"
];

export const SYSTEM_RAM_OPTIONS = [4, 6, 8, 12, 16, 24, 32, 48, 64];
export const JAVA_VERSIONS = [8, 17, 21, 25];
