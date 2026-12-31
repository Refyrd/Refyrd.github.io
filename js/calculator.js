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

export function isModRequired(mod, versionId, loaderId) {
  return Boolean(mod.requiredForLoaders?.includes(loaderId) && isModCompatible(mod, versionId, loaderId));
}

export function enforceRequiredMods(selectedIds, versionId, loaderId) {
  const result = new Set(selectedIds);
  for (const mod of MOD_STUBS) {
    if (isModRequired(mod, versionId, loaderId)) {
      result.add(mod.id);
    }
  }
  return [...result];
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

export function buildJvmProfiles(calc, javaVersionOverride = null) {
  const javaVersion = javaVersionOverride || calc.version.java;
  const xmx = toJvmMemFlag(calc.activeRamGb);
  const xmsValue = calc.activeRamGb >= 4 ? calc.activeRamGb : Math.max(1, calc.activeRamGb / 2);
  const xms = toJvmMemFlag(xmsValue);
  const isLargeHeap = calc.activeRamGb >= 12;

  const profiles = [];

  // 1. Universal G1GC (safe across Java 8, 17, 21, and 25 without removed flags)
  profiles.push({
    id: "universal-g1gc",
    name: "Универсальный G1GC",
    badge: "Подходит всем",
    badgeTone: "primary",
    javaTag: "Java 8 / 17 / 21 / 25",
    summary: "Максимально совместимый профиль без экспериментальных и устаревших флагов.",
    notes: [
      "Работает одинаково стабильно на Java 8, 17, 21 и 25 в любом лаунчере.",
      "Не использует удалённые опции вроде -XX:+ZGenerational или -XX:+UseConcMarkSweepGC.",
      "Одинаковые -Xms и -Xmx снижают рывки от расширения памяти во время игры."
    ],
    args: [
      `-Xms${xms}`,
      `-Xmx${xmx}`,
      "-XX:+UseG1GC",
      "-XX:+ParallelRefProcEnabled",
      "-XX:MaxGCPauseMillis=200",
      "-XX:+DisableExplicitGC"
    ].join(" ")
  });

  // 2. Aikar's Flags (tuned G1GC for heap size)
  profiles.push({
    id: "aikar-g1gc",
    name: "Aikar's Flags (G1GC)",
    badge: "Тонкая настройка",
    badgeTone: "secondary",
    javaTag: `Java ${javaVersion}`,
    summary: isLargeHeap
      ? "Расширенная настройка G1GC для выделения от 12 ГБ памяти."
      : "Проверенный профиль G1GC для плавного времени кадра на большинстве сборок.",
    notes: [
      "Использует -XX:+AlwaysPreTouch, чтобы заранее зарезервировать всю кучу.",
      "Хорошо работает на Adoptium Temurin, Azul Zulu и GraalVM."
    ],
    args: [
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
    ].join(" ")
  });

  // 3. ZGC tailored to exact Java version (JEP 490 removed -XX:+ZGenerational in Java 24/25)
  if (javaVersion >= 25) {
    profiles.push({
      id: "zgc-modern",
      name: "ZGC (Java 24 / 25+)",
      badge: "Низкие паузы",
      badgeTone: "tertiary",
      javaTag: `Java ${javaVersion}`,
      summary: "Современный поколенческий ZGC без устаревшего флага -XX:+ZGenerational.",
      notes: [
        "Начиная с Java 24 и 25 поколенческий режим включён всегда, флаг -XX:+ZGenerational удалён.",
        "Хорош для 6+ ГБ RAM и плавной игры с шейдерами или Bobby."
      ],
      args: [
        `-Xms${xms}`,
        `-Xmx${xmx}`,
        "-XX:+UseZGC",
        "-XX:+DisableExplicitGC",
        "-XX:+AlwaysPreTouch"
      ].join(" ")
    });
  } else if (javaVersion >= 21) {
    profiles.push({
      id: "zgc-gen",
      name: "Generational ZGC (Java 21)",
      badge: calc.activeRamGb >= 6 ? "Отлично для 6+ ГБ" : "Низкие паузы",
      badgeTone: "tertiary",
      javaTag: "Java 21",
      summary: "Поколенческий ZGC для Java 21–22 (если используете Java 24/25, выберите её выше).",
      notes: [
        "Флаг -XX:+ZGenerational нужен только для Java 21–22. В Java 24/25 он устарел.",
        "Убирает микрофризы от сборки мусора при большом числе чанков."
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

  // 4. Shenandoah GC for Java 17, 21, and 25
  if (javaVersion >= 17) {
    profiles.push({
      id: "shenandoah",
      name: "Shenandoah GC",
      badge: "Низкие паузы",
      badgeTone: "secondary",
      javaTag: `Java ${javaVersion}`,
      summary: "Альтернатива ZGC для сглаживания задержек при генерации новых чанков.",
      notes: [
        "Есть не во всех сборках Java (присутствует в Adoptium Temurin, Liberica, Zulu).",
        "Подходит для высокой дальности прорисовки и шейдеров."
      ],
      args: [
        `-Xms${xms}`,
        `-Xmx${xmx}`,
        "-XX:+UseShenandoahGC",
        "-XX:ShenandoahGCHeuristics=adaptive",
        "-XX:+DisableExplicitGC",
        "-XX:+AlwaysPreTouch"
      ].join(" ")
    });
  }

  // 5. Legacy CMS strictly for Java 8
  if (javaVersion === 8) {
    profiles.push({
      id: "legacy-cms",
      name: "Классический CMS (Java 8)",
      badge: "Только Java 8",
      badgeTone: "tertiary",
      javaTag: "Java 8",
      summary: "Старый, но лёгкий профиль специально для версий 1.7.10–1.12.2 на Forge.",
      notes: [
        "Не запускается на Java 17, 21 и 25 (CMS полностью удалён).",
        "Подходит для систем с 4–8 ГБ оперативной памяти."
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

  // 6. Lightweight / Memory-saving profile
  const compactXms = toJvmMemFlag(Math.max(1, roundToCleanGb(calc.activeRamGb * 512)));
  profiles.push({
    id: "compact-low-ram",
    name: "Экономный профиль",
    badge: calc.totalRamGb <= 8 || calc.activeRamGb <= 4 ? "Для слабых ПК" : "Резервный",
    badgeTone: "neutral",
    javaTag: `Java ${javaVersion}`,
    summary: "Стартует с меньшего -Xms без AlwaysPreTouch, чтобы не забирать всю RAM сразу.",
    notes: [
      "Удобен, если параллельно открыты браузер, Discord или запись экрана.",
      "Работает безопасно на любой версии Java."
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
