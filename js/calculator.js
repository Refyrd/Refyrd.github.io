/* Pure calculation helpers: version matching, RAM recommendation, and JVM profiles. */

import { MC_VERSIONS, LOADERS, MOD_STUBS } from "./data.js";

export function compareVersions(a, b) {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export function getVersionInfo(versionId) {
  return MC_VERSIONS.find((v) => v.id === versionId) || MC_VERSIONS[0];
}

export function getLoaderInfo(loaderId) {
  return LOADERS.find((l) => l.id === loaderId) || LOADERS[0];
}

export function isLoaderSupported(versionId, loaderId) {
  const ver = getVersionInfo(versionId);
  return ver.loaders.includes(loaderId);
}

export function isModCompatible(mod, versionId, loaderId) {
  if (!mod.loaders.includes(loaderId)) return false;
  if (compareVersions(versionId, mod.minVersion) < 0) return false;
  if (compareVersions(versionId, mod.maxVersion) > 0) return false;
  return true;
}

export function getSelectedModsDetails(selectedIds, versionId, loaderId) {
  const compatible = [];
  const incompatible = [];

  for (const id of selectedIds) {
    const mod = MOD_STUBS.find((m) => m.id === id);
    if (!mod) continue;
    if (isModCompatible(mod, versionId, loaderId)) {
      compatible.push(mod);
    } else {
      incompatible.push(mod);
    }
  }

  return { compatible, incompatible };
}

function roundToCleanGb(mb) {
  const gb = mb / 1024;
  if (gb >= 4) return Math.round(gb);
  return Math.round(gb * 2) / 2;
}

function getSystemReserveGb(totalGb) {
  if (totalGb <= 4) return 1.5;
  if (totalGb <= 6) return 2;
  if (totalGb <= 8) return 3;
  if (totalGb <= 12) return 4;
  if (totalGb <= 16) return 4;
  if (totalGb <= 32) return 6;
  return 8;
}

function getComfortFloorGb(totalGb) {
  if (totalGb >= 32) return 6;
  if (totalGb >= 12) return 4;
  if (totalGb >= 8) return 3;
  return 2;
}

export function calculateRamRecommendation({
  versionId,
  loaderId,
  selectedModIds,
  totalRamGb,
  shadersEnabled,
  hdTexturesEnabled,
  localServerEnabled,
  manualRamGb
}) {
  const version = getVersionInfo(versionId);
  const loader = getLoaderInfo(loaderId);
  const { compatible, incompatible } = getSelectedModsDetails(selectedModIds, versionId, loaderId);

  const modsWeightMb = compatible.reduce((sum, mod) => sum + mod.ramImpactMb, 0);
  // Keep optimization savings realistic so a 16-32 GB PC never gets told to allocate 2-3 GB.
  const clampedModsImpactMb = Math.max(-200, modsWeightMb);

  const addonsMb =
    (shadersEnabled ? 1536 : 0) +
    (hdTexturesEnabled ? 1024 : 0) +
    (localServerEnabled ? 1536 : 0);

  // Give 32+ GB systems extra headroom so chunk-cache mods like Bobby scale -Xmx realistically.
  const headroomMb = totalRamGb >= 32 ? 1024 : 0;
  const rawIdealMb = Math.max(2048, version.baseRamMb + loader.overheadMb + clampedModsImpactMb + addonsMb + headroomMb);
  const comfortFloorGb = getComfortFloorGb(totalRamGb);
  const idealGb = Math.max(comfortFloorGb, roundToCleanGb(rawIdealMb));

  const reserveGb = getSystemReserveGb(totalRamGb);
  const safeMaxGb = Math.max(1.5, Math.floor((totalRamGb - reserveGb) * 2) / 2);

  // Client G1GC soft ceiling prevents long GC pauses on excessive heaps.
  const hasHighRamMod = compatible.some((m) => m.ramImpactMb >= 500);
  const isHeavyPack = hasHighRamMod || compatible.length >= 12 || rawIdealMb >= 6500;
  const gcCeilingGb = isHeavyPack ? 12 : 10;

  let recommendedGb = Math.min(idealGb, safeMaxGb, gcCeilingGb);
  recommendedGb = Math.max(1.5, roundToCleanGb(recommendedGb * 1024));

  const activeRamGb = manualRamGb !== null ? manualRamGb : recommendedGb;
  const remainingForOsGb = Math.max(0, +(totalRamGb - activeRamGb).toFixed(1));

  let status = "optimal";
  let statusTitle = "Оптимальное выделение";
  let statusMessage = "Объёма памяти хватает для самой сборки, системы и фоновых приложений.";

  if (activeRamGb > totalRamGb - 1) {
    status = "error";
    statusTitle = "Опасное выделение RAM";
    statusMessage = "Для Windows и драйверов почти не остаётся памяти. Возможны зависания или вылеты системы.";
  } else if (idealGb > safeMaxGb + 0.5) {
    status = "warning";
    statusTitle = "Нехватка системной RAM";
    statusMessage = `Под выбранную сборку желательно около ${formatGb(idealGb)}, но на ${totalRamGb} ГБ безопасно выделить до ${formatGb(safeMaxGb)}. Уберите прожорливые моды (например, Bobby или шейдеры).`;
  } else if (idealGb > gcCeilingGb && recommendedGb === gcCeilingGb && manualRamGb === null) {
    status = "info";
    statusTitle = "Применён потолок для плавного GC";
    statusMessage = `Расчётная потребность: ${formatGb(idealGb)}, но рекомендовано ${formatGb(gcCeilingGb)}, чтобы сборщик мусора Java не вызывал длинные фризы.`;
  } else if (manualRamGb !== null && manualRamGb > gcCeilingGb + 2) {
    status = "warning";
    statusTitle = "Слишком большой heap";
    statusMessage = `Выделение ${formatGb(manualRamGb)} для клиента обычно ухудшает плавность кадров из-за пауз GC.`;
  } else if (manualRamGb !== null && manualRamGb < idealGb - 1) {
    status = "warning";
    statusTitle = "Памяти может не хватить";
    statusMessage = `Вы вручную указали ${formatGb(manualRamGb)}, хотя для текущей конфигурации рекомендуется ${formatGb(recommendedGb)}.`;
  }

  return {
    totalRamGb,
    version,
    loader,
    compatibleMods: compatible,
    incompatibleMods: incompatible,
    modsWeightMb,
    addonsMb,
    idealGb,
    reserveGb,
    safeMaxGb,
    gcCeilingGb,
    recommendedGb,
    activeRamGb,
    remainingForOsGb,
    isHeavyPack,
    status,
    statusTitle,
    statusMessage
  };
}

export function formatGb(value) {
  return Number.isInteger(value) ? `${value} ГБ` : `${value.toFixed(1).replace(".", ",")} ГБ`;
}

function toJvmMemFlag(gb) {
  const mb = Math.round(gb * 1024);
  if (mb % 1024 === 0) return `${mb / 1024}G`;
  return `${mb}M`;
}

export function buildJvmProfiles(calc) {
  const javaVersion = calc.version.java;
  const xmx = toJvmMemFlag(calc.activeRamGb);
  const xmsValue = calc.activeRamGb >= 4 ? calc.activeRamGb : Math.max(1, calc.activeRamGb / 2);
  const xms = toJvmMemFlag(xmsValue);
  const isLargeHeap = calc.activeRamGb >= 12;

  const profiles = [];

  // 1. Aikar's Flags (Universal G1GC tuned for heap size & Java generation)
  const aikarCommon = [
    `-Xms${xms}`,
    `-Xmx${xmx}`,
    "-XX:+UseG1GC",
    "-XX:+ParallelRefProcEnabled",
    "-XX:MaxGCPauseMillis=200",
    "-XX:+UnlockExperimentalVMOptions",
    "-XX:+DisableExplicitGC",
    "-XX:+AlwaysPreTouch",
    isLargeHeap ? "-XX:G1NewSizePercent=40" : "-XX:G1NewSizePercent=30",
    isLargeHeap ? "-XX:G1MaxNewSizePercent=50" : "-XX:G1MaxNewSizePercent=40",
    isLargeHeap ? "-XX:G1HeapRegionSize=16M" : "-XX:G1HeapRegionSize=8M",
    isLargeHeap ? "-XX:G1ReservePercent=15" : "-XX:G1ReservePercent=20",
    "-XX:G1HeapWastePercent=5",
    "-XX:G1MixedGCCountTarget=4",
    isLargeHeap ? "-XX:InitiatingHeapOccupancyPercent=20" : "-XX:InitiatingHeapOccupancyPercent=15",
    "-XX:G1MixedGCLiveThresholdPercent=90",
    "-XX:G1RSetUpdatingPauseTimePercent=5",
    "-XX:SurvivorRatio=32",
    "-XX:+PerfDisableSharedMem",
    "-XX:MaxTenuringThreshold=1"
  ];

  profiles.push({
    id: "aikar-g1gc",
    name: "Aikar's Flags (G1GC)",
    badge: "Рекомендуется",
    badgeTone: "primary",
    javaTag: `Java ${javaVersion}`,
    summary: isLargeHeap
      ? "Настройка G1GC для большого объёма памяти (от 12 ГБ) со стабильным временем кадра."
      : "Проверенный универсальный профиль G1GC для большинства сборок и лаунчеров.",
    notes: [
      "Хорошо балансирует плавность кадров и пропускную способность.",
      "Работает на всех популярных JVM (Adoptium Temurin, Azul Zulu, GraalVM).",
      "Одинаковые -Xms и -Xmx уменьшают рывки от расширения кучи во время игры."
    ],
    args: aikarCommon.join(" ")
  });

  // 2. Generational ZGC for Java 21+ (Minecraft 1.20.5+ / 1.21.x)
  if (javaVersion >= 21) {
    profiles.push({
      id: "zgc-gen",
      name: "Generational ZGC",
      badge: calc.activeRamGb >= 6 ? "Отлично для 6+ ГБ" : "Для современных ПК",
      badgeTone: "tertiary",
      javaTag: "Java 21+",
      summary: "Современный сборщик мусора с ультра-низкими паузами для плавного FPS в тяжёлых сценах.",
      notes: [
        "Практически убирает микрофризы от сборки мусора при большом числе чанков.",
        "Требует чуть больше системного запаса памяти, чем G1GC.",
        "Оптимально подходит для Minecraft 1.21+ на Fabric и NeoForge."
      ],
      args: [
        `-Xms${xms}`,
        `-Xmx${xmx}`,
        "-XX:+UseZGC",
        "-XX:+ZGenerational",
        "-XX:+UnlockExperimentalVMOptions",
        "-XX:+DisableExplicitGC",
        "-XX:+AlwaysPreTouch"
      ].join(" ")
    });
  }

  // 3. Shenandoah GC for Java 17 & 21
  if (javaVersion >= 17) {
    profiles.push({
      id: "shenandoah",
      name: "Shenandoah GC",
      badge: "Низкие паузы",
      badgeTone: "secondary",
      javaTag: `Java ${javaVersion}`,
      summary: "Альтернатива Aikar для сглаживания пиков задержек при генерации новых чанков.",
      notes: [
        "Поддерживается не всеми сборками Java (есть в Adoptium Temurin, Liberica, Zulu).",
        "Удобен для сборок с высокой дальностью прорисовки и шейдерами."
      ],
      args: [
        `-Xms${xms}`,
        `-Xmx${xmx}`,
        "-XX:+UseShenandoahGC",
        "-XX:ShenandoahGCHeuristics=adaptive",
        "-XX:+UnlockExperimentalVMOptions",
        "-XX:+DisableExplicitGC",
        "-XX:+AlwaysPreTouch"
      ].join(" ")
    });
  }

  // 4. Legacy CMS for Java 8 (1.7.10 / 1.12.2 / 1.16.5)
  if (javaVersion === 8) {
    profiles.push({
      id: "legacy-cms",
      name: "Классический CMS (Java 8)",
      badge: "Для старых сборок",
      badgeTone: "tertiary",
      javaTag: "Java 8",
      summary: "Старый, но экономичный профиль специально для версий 1.7.10–1.12.2 на Forge.",
      notes: [
        "Не используйте эти аргументы на Java 17 или Java 21 (флаг CMS удалён).",
        "Хорошо ведёт себя на системах с 4–8 ГБ оперативной памяти."
      ],
      args: [
        `-Xms${toJvmMemFlag(Math.max(1, Math.min(2, calc.activeRamGb)))}`,
        `-Xmx${xmx}`,
        "-XX:+UseConcMarkSweepGC",
        "-XX:+CMSParallelRemarkEnabled",
        "-XX:-UseAdaptiveSizePolicy",
        "-XX:+DisableExplicitGC",
        "-Xmn128M"
      ].join(" ")
    });
  }

  // 5. Lightweight / Memory-saving profile
  const compactXms = toJvmMemFlag(Math.max(1, roundToCleanGb(calc.activeRamGb * 512)));
  profiles.push({
    id: "compact-low-ram",
    name: "Экономный профиль",
    badge: calc.totalRamGb <= 8 || calc.activeRamGb <= 4 ? "Для слабых ПК" : "Резервный",
    badgeTone: "neutral",
    javaTag: `Java ${javaVersion}`,
    summary: "Минимальный набор флагов без AlwaysPreTouch, чтобы система не забирала лишнюю RAM сразу.",
    notes: [
      "Стартует с меньшего -Xms и постепенно растёт до -Xmx при необходимости.",
      "Подойдёт, если параллельно открыты браузер, Discord или запись экрана.",
      "Безопасен практически в любом лаунчере."
    ],
    args: [
      `-Xms${compactXms}`,
      `-Xmx${xmx}`,
      "-XX:+UseG1GC",
      "-XX:MaxGCPauseMillis=100",
      "-XX:+DisableExplicitGC",
      "-XX:G1ReservePercent=15"
    ].join(" ")
  });

  return profiles;
}
