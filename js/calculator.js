/* Pure calculation helpers: version matching, RAM recommendation, and JVM profiles. */

import { MC_VERSIONS, LOADERS, MOD_STUBS } from "./data.js";
import { tr, formatGbLoc } from "./i18n.js";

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

export function getVersionInfo(versionId, versionsList = MC_VERSIONS) {
  return versionsList.find((v) => v.id === versionId) || versionsList[0] || MC_VERSIONS[0];
}

export function getLoaderInfo(loaderId) {
  return LOADERS.find((l) => l.id === loaderId) || LOADERS[0];
}

export function isLoaderSupported(versionId, loaderId, versionsList = MC_VERSIONS) {
  const ver = getVersionInfo(versionId, versionsList);
  return ver.loaders.includes(loaderId);
}

export function isModCompatible(mod, versionId, loaderId) {
  if (!mod.loaders.includes(loaderId)) return false;
  if (Array.isArray(mod.gameVersions) && mod.gameVersions.length > 0) {
    return mod.gameVersions.includes(versionId);
  }
  if (compareVersions(versionId, mod.minVersion) < 0) return false;
  if (compareVersions(versionId, mod.maxVersion) > 0) return false;
  return true;
}

export function isModRequired(mod, versionId, loaderId) {
  return Boolean(mod.requiredForLoaders?.includes(loaderId) && isModCompatible(mod, versionId, loaderId));
}

export function enforceRequiredMods(selectedIds, versionId, loaderId, modsList = MOD_STUBS) {
  const result = new Set(selectedIds);
  for (const mod of modsList) {
    if (isModRequired(mod, versionId, loaderId)) {
      result.add(mod.id);
    }
  }
  return [...result];
}

export function getSelectedModsDetails(selectedIds, versionId, loaderId, modsList = MOD_STUBS) {
  const compatible = [];
  const incompatible = [];

  for (const id of selectedIds) {
    const mod = modsList.find((m) => m.id === id);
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
  if (totalGb <= 4) return 2;
  if (totalGb <= 6) return 2;
  if (totalGb <= 8) return 4;
  if (totalGb <= 12) return 4;
  if (totalGb <= 16) return 4;
  if (totalGb <= 32) return 6;
  return 8;
}

// Snap automatic recommendations strictly to clean 2 / 4 / 6 / 8 GB tiers.
// 8 GB is reserved for genuinely heavy setups (many mods + shaders/HD/LAN).
function pickRamTierGb(rawMb) {
  if (rawMb < 2560) return 2;
  if (rawMb < 4200) return 4;
  if (rawMb < 6000) return 6;
  return 8;
}

export function calculateRamRecommendation({
  versionId,
  loaderId,
  selectedModIds,
  selectedResourcePackCount = 0,
  totalRamGb,
  shadersEnabled,
  hdTexturesEnabled,
  localServerEnabled,
  manualRamGb,
  versionsList = MC_VERSIONS,
  modsList = MOD_STUBS
}) {
  const version = getVersionInfo(versionId, versionsList);
  const loader = getLoaderInfo(loaderId);
  const { compatible, incompatible } = getSelectedModsDetails(selectedModIds, versionId, loaderId, modsList);

  const modsWeightMb = compatible.reduce((sum, mod) => sum + mod.ramImpactMb, 0);
  const clampedModsImpactMb = Math.max(-350, modsWeightMb);

  // Additional heap overhead only for genuinely large mod counts.
  const countOverheadMb =
    compatible.length >= 45 ? 950 : compatible.length >= 35 ? 650 : compatible.length >= 25 ? 350 : 0;

  const resourcePackMb = Math.min(280, selectedResourcePackCount * 35);

  // Count only JVM heap overhead here; shader/framebuffers live mostly in GPU VRAM / off-heap.
  const addonsMb =
    (shadersEnabled ? 896 : 0) +
    (hdTexturesEnabled ? 768 : 0) +
    (localServerEnabled ? 1024 : 0);

  const rawIdealMb = Math.max(1536, version.baseRamMb + loader.overheadMb + clampedModsImpactMb + countOverheadMb + resourcePackMb + addonsMb);
  const idealGb = pickRamTierGb(rawIdealMb);

  const reserveGb = getSystemReserveGb(totalRamGb);
  const safeMaxGb = totalRamGb <= 4 ? 2 : totalRamGb <= 8 ? 4 : Math.max(4, totalRamGb - reserveGb);
  const gcCeilingGb = 8;

  const recommendedGb = Math.min(idealGb, safeMaxGb, gcCeilingGb);
  const isHeavyPack = recommendedGb >= 8 || compatible.length >= 35;

  const activeRamGb = manualRamGb !== null ? manualRamGb : recommendedGb;
  const remainingForOsGb = Math.max(0, +(totalRamGb - activeRamGb).toFixed(1));

  let status = "optimal";
  let statusTitle = tr("Оптимальное выделение", "Optimal allocation");
  let statusMessage = tr(
    "Ступени автоподбора: 2, 4, 6 или 8 ГБ. 8 ГБ нужно только для действительно тяжёлых сборок.",
    "Auto tiers: 2, 4, 6, or 8 GB. 8 GB is used only for genuinely heavy setups."
  );

  if (activeRamGb > totalRamGb - 1) {
    status = "error";
    statusTitle = tr("Опасное выделение RAM", "Unsafe RAM allocation");
    statusMessage = tr(
      "Для Windows и драйверов почти не остаётся памяти. Возможны зависания или вылеты системы.",
      "Almost no memory is left for the OS and drivers. Stutters or crashes are likely."
    );
  } else if (idealGb > safeMaxGb) {
    status = "warning";
    statusTitle = tr("Ограничено объёмом ОЗУ ПК", "Limited by PC memory");
    statusMessage = tr(
      `Для этой конфигурации желательно ${formatGb(idealGb)}, но на ${totalRamGb} ГБ безопасно выделить ${formatGb(safeMaxGb)}, чтобы оставить память Windows.`,
      `This setup prefers ${formatGb(idealGb)}, but on ${totalRamGb} GB the safe limit is ${formatGb(safeMaxGb)} to leave room for the OS.`
    );
  } else if (manualRamGb !== null && manualRamGb > 10) {
    status = "warning";
    statusTitle = tr("Избыточный heap", "Excessive heap");
    statusMessage = tr(
      `Вы вручную указали ${formatGb(manualRamGb)}. Для такой сборки обычно достаточно ${formatGb(recommendedGb)} без лишних пауз GC.`,
      `You set ${formatGb(manualRamGb)} manually. ${formatGb(recommendedGb)} is usually enough without extra GC pauses.`
    );
  } else if (manualRamGb !== null && manualRamGb < idealGb - 1) {
    status = "warning";
    statusTitle = tr("Памяти может не хватить", "May run low on memory");
    statusMessage = tr(
      `Вы вручную указали ${formatGb(manualRamGb)}, хотя для текущей конфигурации рекомендуется ${formatGb(recommendedGb)}.`,
      `You set ${formatGb(manualRamGb)} manually, while ${formatGb(recommendedGb)} is recommended for this setup.`
    );
  }

  return {
    totalRamGb,
    version,
    loader,
    compatibleMods: compatible,
    incompatibleMods: incompatible,
    modsWeightMb,
    addonsMb,
    rawIdealMb,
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
  return formatGbLoc(value);
}

function toJvmMemFlag(gb) {
  const mb = Math.round(gb * 1024);
  if (mb % 1024 === 0) return `${mb / 1024}G`;
  return `${mb}M`;
}

export function buildJvmProfiles(calc, javaVersionOverride = null) {
  const javaVersion = javaVersionOverride || calc.version.java;
  const xmx = toJvmMemFlag(calc.activeRamGb);
  const stdXms = toJvmMemFlag(
    calc.totalRamGb <= 8 ? Math.max(1, roundToCleanGb(calc.activeRamGb * 512)) : calc.activeRamGb
  );

  const standardProfile = {
    id: "universal-standard",
    name: tr("Для большинства ПК (G1GC)", "For most PCs (G1GC)"),
    badge: tr("Рекомендуется", "Recommended"),
    badgeTone: "primary",
    audience: tr("Слабые и средние ПК (4–16 ГБ ОЗУ)", "Low and mid-range PCs (4–16 GB RAM)"),
    javaTag: "Java 8 / 17 / 21 / 25",
    summary: tr(
      "Универсальные безопасные флаги без устаревших опций. Подойдут почти для любого ПК и лаунчера.",
      "Universal safe flags without removed options. Works well on almost any PC and launcher."
    ),
    notes: [
      tr("Стабильно работает на Java 8, 17, 21 и 25.", "Runs cleanly on Java 8, 17, 21, and 25."),
      calc.totalRamGb <= 8
        ? tr("Стартует с меньшего -Xms, чтобы оставить запас для Windows и фоновых программ.", "Starts with a smaller -Xms to leave room for the OS and background apps.")
        : tr("Одинаковые -Xms и -Xmx уменьшают рывки от расширения памяти в игре.", "Matching -Xms and -Xmx prevents heap-resize stutters while playing.")
    ],
    args: [
      `-Xms${stdXms}`,
      `-Xmx${xmx}`,
      "-XX:+UseG1GC",
      "-XX:+ParallelRefProcEnabled",
      "-XX:MaxGCPauseMillis=200",
      "-XX:+DisableExplicitGC"
    ].join(" ")
  };

  let powerArgs;
  let powerName;
  let powerSummary;
  let powerNote;

  if (javaVersion >= 25) {
    powerName = tr("Для мощных ПК (ZGC)", "For high-end PCs (ZGC)");
    powerSummary = tr(
      "Поколенческий ZGC без устаревшего -XX:+ZGenerational: минимальные паузы и плавный кадр.",
      "Generational ZGC without the removed -XX:+ZGenerational flag for minimal pauses."
    );
    powerNote = tr(
      "В Java 24/25 поколенческий режим ZGC включён по умолчанию.",
      "Generational ZGC is always enabled on Java 24/25."
    );
    powerArgs = [
      `-Xms${xmx}`,
      `-Xmx${xmx}`,
      "-XX:+UseZGC",
      "-XX:+DisableExplicitGC",
      "-XX:+AlwaysPreTouch"
    ];
  } else if (javaVersion >= 21) {
    powerName = tr("Для мощных ПК (ZGC)", "For high-end PCs (ZGC)");
    powerSummary = tr(
      "Поколенческий ZGC для Java 21–22: минимум микрофризов при высокой прорисовке и шейдерах.",
      "Generational ZGC for Java 21–22: fewer micro-stutters with shaders and high view distance."
    );
    powerNote = tr(
      "Флаг -XX:+ZGenerational нужен только для Java 21–22 (на Java 24/25 выберите её выше).",
      "-XX:+ZGenerational is only for Java 21–22 (switch to Java 25 above for Java 24/25)."
    );
    powerArgs = [
      `-Xms${xmx}`,
      `-Xmx${xmx}`,
      "-XX:+UseZGC",
      "-XX:+ZGenerational",
      "-XX:+UnlockExperimentalVMOptions",
      "-XX:+DisableExplicitGC",
      "-XX:+AlwaysPreTouch"
    ];
  } else if (javaVersion >= 17) {
    powerName = tr("Для мощных ПК (Shenandoah)", "For high-end PCs (Shenandoah)");
    powerSummary = tr(
      "Низкие паузы при генерации чанков и шейдерах на Java 17.",
      "Low GC pauses during chunk generation and shaders on Java 17."
    );
    powerNote = tr(
      "Есть в Adoptium Temurin, Liberica и Zulu.",
      "Included in Adoptium Temurin, Liberica, and Zulu builds."
    );
    powerArgs = [
      `-Xms${xmx}`,
      `-Xmx${xmx}`,
      "-XX:+UseShenandoahGC",
      "-XX:ShenandoahGCHeuristics=adaptive",
      "-XX:+DisableExplicitGC",
      "-XX:+AlwaysPreTouch"
    ];
  } else {
    powerName = tr("Для мощных ПК (G1GC)", "For high-end PCs (G1GC)");
    powerSummary = tr(
      "Заранее выделяет весь heap (-Xms = -Xmx и AlwaysPreTouch) для ровного FPS на Java 8.",
      "Pre-touches the full heap (-Xms = -Xmx and AlwaysPreTouch) for steadier FPS on Java 8."
    );
    powerNote = tr(
      "Безопасный профиль для старых версий Minecraft на Java 8.",
      "Safe profile for older Minecraft versions on Java 8."
    );
    powerArgs = [
      `-Xms${xmx}`,
      `-Xmx${xmx}`,
      "-XX:+UseG1GC",
      "-XX:+ParallelRefProcEnabled",
      "-XX:MaxGCPauseMillis=100",
      "-XX:+DisableExplicitGC",
      "-XX:+AlwaysPreTouch"
    ];
  }

  const powerProfile = {
    id: "universal-power",
    name: powerName,
    badge: tr("Мощные ПК", "High-end PCs"),
    badgeTone: "tertiary",
    audience: tr("Мощные ПК (16–64 ГБ ОЗУ)", "High-end PCs (16–64 GB RAM)"),
    javaTag: `Java ${javaVersion}`,
    summary: powerSummary,
    notes: [
      powerNote,
      tr("Лучше всего подходит, когда памяти хватает с запасом.", "Best when your PC has plenty of spare memory.")
    ],
    args: powerArgs.join(" ")
  };

  return [standardProfile, powerProfile];
}
