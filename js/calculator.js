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
  const xmsValue = calc.activeRamGb >= 4 ? calc.activeRamGb : Math.max(1, calc.activeRamGb / 2);
  const xms = toJvmMemFlag(xmsValue);
  const isLargeHeap = calc.activeRamGb >= 12;

  const profiles = [];

  // 1. Universal G1GC (safe across Java 8, 17, 21, and 25 without removed flags)
  profiles.push({
    id: "universal-g1gc",
    name: tr("Универсальный G1GC", "Universal G1GC"),
    badge: tr("Универсально", "Universal"),
    badgeTone: "primary",
    audience: tr("Любой ПК: слабый, средний, мощный", "Any PC: low, mid, or high-end"),
    javaTag: "Java 8 / 17 / 21 / 25",
    summary: tr(
      "Безопасные базовые флаги без экспериментальных и устаревших опций. Подойдёт всем, если не хочется разбираться.",
      "Safe baseline flags without experimental or removed options. Good default for everyone."
    ),
    notes: [
      tr("Работает одинаково стабильно на Java 8, 17, 21 и 25 в любом лаунчере.", "Runs cleanly on Java 8, 17, 21, and 25 in any launcher."),
      tr("Не использует удалённые опции вроде -XX:+ZGenerational или -XX:+UseConcMarkSweepGC.", "Avoids removed flags such as -XX:+ZGenerational or -XX:+UseConcMarkSweepGC."),
      tr("Одинаковые -Xms и -Xmx снижают рывки от расширения памяти во время игры.", "Matching -Xms and -Xmx prevents heap-resize stutters while playing.")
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

  // 2. Lightweight / Memory-saving profile
  const compactXms = toJvmMemFlag(Math.max(1, roundToCleanGb(calc.activeRamGb * 512)));
  profiles.push({
    id: "compact-low-ram",
    name: tr("Экономный профиль", "Memory-saver profile"),
    badge: tr("Экономия · слабые ПК", "Low-RAM · weak PCs"),
    badgeTone: "neutral",
    audience: tr("Слабые ПК и ноутбуки (4–8 ГБ ОЗУ)", "Low-end PCs and laptops (4–8 GB RAM)"),
    javaTag: `Java ${javaVersion}`,
    summary: tr(
      "Стартует с меньшего -Xms без AlwaysPreTouch, чтобы экономить память для системы и фоновых программ.",
      "Starts with a smaller -Xms without AlwaysPreTouch to leave more memory for the OS and background apps."
    ),
    notes: [
      tr("Подходит, если параллельно открыты браузер, Discord или запись экрана.", "Best when keeping a browser, Discord, or recorder open."),
      tr("Работает безопасно на любой версии Java.", "Safe on every Java version.")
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

  // 3. Aikar's Flags (fine-tuned G1GC for mid/high PCs)
  profiles.push({
    id: "aikar-g1gc",
    name: "Aikar's Flags (G1GC)",
    badge: tr("Тонкая настройка · средние и мощные", "Fine-tuned · mid and high-end"),
    badgeTone: "secondary",
    audience: tr("Средние и мощные ПК (8–32 ГБ ОЗУ)", "Mid and high-end PCs (8–32 GB RAM)"),
    javaTag: `Java ${javaVersion}`,
    summary: isLargeHeap
      ? tr("Расширенная настройка G1GC для выделения от 12 ГБ памяти.", "Extended G1GC tuning for heaps of 12 GB or larger.")
      : tr("Тонкая настройка G1GC для ровного времени кадра на сборках с модами и шейдерами.", "Tuned G1GC for steady frame pacing on modded and shader setups."),
    notes: [
      tr("Использует -XX:+AlwaysPreTouch, чтобы заранее зарезервировать всю кучу.", "Uses -XX:+AlwaysPreTouch to reserve the full heap upfront."),
      tr("Хорошо работает на Adoptium Temurin, Azul Zulu и GraalVM.", "Works well on Adoptium Temurin, Azul Zulu, and GraalVM.")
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

  // 4. Shenandoah GC for Java 17, 21, and 25
  if (javaVersion >= 17) {
    profiles.push({
      id: "shenandoah",
      name: "Shenandoah GC",
      badge: tr("Средние и мощные · плавность", "Mid and high-end · smooth"),
      badgeTone: "secondary",
      audience: tr("Средние и мощные ПК (12+ ГБ ОЗУ)", "Mid and high-end PCs (12+ GB RAM)"),
      javaTag: `Java ${javaVersion}`,
      summary: tr(
        "Сглаживает микропаузы при генерации новых чанков, шейдерах и высокой прорисовке.",
        "Smooths out pause spikes during chunk generation, shaders, and high render distance."
      ),
      notes: [
        tr("Есть не во всех сборках Java (присутствует в Adoptium Temurin, Liberica, Zulu).", "Not included in all JVM builds (available in Adoptium Temurin, Liberica, Zulu)."),
        tr("Хорошая альтернатива Aikar и ZGC для плавного кадра.", "Solid alternative to Aikar and ZGC for steady frame pacing.")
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

  // 5. ZGC tailored to exact Java version (JEP 490 removed -XX:+ZGenerational in Java 24/25)
  if (javaVersion >= 25) {
    profiles.push({
      id: "zgc-modern",
      name: "ZGC (Java 24 / 25+)",
      badge: tr("Мощные ПК · минимум пауз", "High-end · minimal pauses"),
      badgeTone: "tertiary",
      audience: tr("Мощные ПК (16–64 ГБ ОЗУ)", "High-end PCs (16–64 GB RAM)"),
      javaTag: `Java ${javaVersion}`,
      summary: tr(
        "Современный поколенческий ZGC без устаревшего флага -XX:+ZGenerational.",
        "Modern generational ZGC without the removed -XX:+ZGenerational flag."
      ),
      notes: [
        tr("Начиная с Java 24 и 25 поколенческий режим включён всегда, флаг -XX:+ZGenerational удалён.", "Since Java 24/25 generational mode is always on and -XX:+ZGenerational was removed."),
        tr("Хорош для 6+ ГБ RAM и плавной игры с шейдерами и высокой прорисовкой.", "Well suited for 6+ GB RAM with shaders and high render distance.")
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
      badge: tr("Мощные ПК · минимум пауз", "High-end · minimal pauses"),
      badgeTone: "tertiary",
      audience: tr("Мощные ПК (16–64 ГБ ОЗУ)", "High-end PCs (16–64 GB RAM)"),
      javaTag: "Java 21",
      summary: tr(
        "Поколенческий ZGC для Java 21–22 (если используете Java 24/25, выберите её выше).",
        "Generational ZGC for Java 21–22 (switch to Java 25 above if running Java 24/25)."
      ),
      notes: [
        tr("Флаг -XX:+ZGenerational нужен только для Java 21–22. В Java 24/25 он устарел.", "-XX:+ZGenerational is only needed on Java 21–22 and was removed in Java 24/25."),
        tr("Убирает микрофризы от сборки мусора при большом числе чанков.", "Reduces GC micro-stutters at high chunk counts.")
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

  // 6. Legacy CMS strictly for Java 8
  if (javaVersion === 8) {
    profiles.push({
      id: "legacy-cms",
      name: tr("Классический CMS (Java 8)", "Classic CMS (Java 8)"),
      badge: tr("Старые версии · экономия", "Legacy · low-RAM"),
      badgeTone: "tertiary",
      audience: tr("Слабые и средние ПК (4–8 ГБ ОЗУ, 1.7.10–1.12.2)", "Low and mid PCs (4–8 GB RAM, 1.7.10–1.12.2)"),
      javaTag: "Java 8",
      summary: tr(
        "Лёгкий профиль специально для старой Java 8 и Forge 1.7.10–1.12.2.",
        "Lightweight profile specifically for Java 8 and Forge 1.7.10–1.12.2."
      ),
      notes: [
        tr("Не запускается на Java 17, 21 и 25 (CMS полностью удалён).", "Will not start on Java 17, 21, or 25 (CMS was removed)."),
        tr("Подходит для систем с 4–8 ГБ оперативной памяти.", "Good fit for 4–8 GB RAM systems.")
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

  return profiles;
}
