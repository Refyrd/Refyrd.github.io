// Application state, live API sync, 5-step wizard navigation, persistence, and .mrpack export.

import { icon } from "./icons.js";
import { MC_VERSIONS, MOD_STUBS, RESOURCE_PACKS, SHADERS, DEFAULT_MOD_IDS, SYSTEM_RAM_OPTIONS, JAVA_VERSIONS } from "./data.js";
import {
  isLoaderSupported,
  isModCompatible,
  isModRequired,
  enforceRequiredMods,
  getVersionInfo,
  calculateRamRecommendation,
  buildJvmProfiles,
  formatGb
} from "./calculator.js";
import {
  syncVersionsAndLoaders,
  fetchCuratedModMetadata,
  searchModrinthMods,
  searchModrinthPacks,
  buildMrpackIndex
} from "./api.js";
import { createZipBlob } from "./zip.js";
import {
  STEPS,
  escapeHtml,
  renderStepper,
  renderNameView,
  renderPlatformView,
  renderModsView,
  renderResourcePacksView,
  renderShadersView,
  renderMemoryView,
  renderJavaResultView
} from "./ui.js";

const STORAGE_KEY = "mc_pack_builder_v6";
const THEME_KEY = "mc_pack_builder_theme";
const VALID_VIEWS = new Set(STEPS.map((s) => s.id));
const VALID_CATEGORIES = new Set(["optimization", "qol", "visual"]);

const runtime = {
  versions: [...MC_VERSIONS],
  mods: [...MOD_STUBS],
  resourcePacks: [...RESOURCE_PACKS],
  shaders: [...SHADERS],
  syncState: "loading",
  syncError: "",
  searchBusy: false,
  searchError: "",
  rpSearchBusy: false,
  rpSearchError: "",
  shaderSearchBusy: false,
  shaderSearchError: "",
  exportBusy: false,
  exportStatus: "",
  exportReport: null
};

function createDefaultState() {
  return {
    activeView: "name",
    visitedSteps: ["name"],
    packName: "Vanilla Clean",
    packAuthor: "",
    packDescription: "Лёгкая сборка для оптимизации, удобства и аккуратного визуала.",
    versionId: "1.21.4",
    versionSearch: "",
    showAllVersions: false,
    loaderId: "fabric",
    selectedModIds: [...DEFAULT_MOD_IDS],
    selectedResourcePackIds: [],
    selectedShaderIds: [],
    rpSearch: "",
    shaderSearch: "",
    modCategories: [],
    modSearch: "",
    onlyCompatible: true,
    onlySelected: false,
    totalRamGb: 16,
    shadersEnabled: false,
    hdTexturesEnabled: false,
    localServerEnabled: false,
    manualRamGb: null,
    selectedJavaVersion: null,
    selectedJvmProfileId: "universal-g1gc"
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("mc_pack_builder_v5");
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const merged = { ...createDefaultState(), ...parsed };
    if (!VALID_VIEWS.has(merged.activeView)) merged.activeView = "name";
    if (!Array.isArray(merged.visitedSteps)) merged.visitedSteps = [merged.activeView];
    merged.selectedModIds = Array.isArray(merged.selectedModIds) ? merged.selectedModIds : [];
    merged.selectedResourcePackIds = Array.isArray(merged.selectedResourcePackIds) ? merged.selectedResourcePackIds : [];
    merged.selectedShaderIds = Array.isArray(merged.selectedShaderIds) ? merged.selectedShaderIds : [];
    merged.modCategories = Array.isArray(merged.modCategories)
      ? merged.modCategories.filter((c) => VALID_CATEGORIES.has(c))
      : [];
    if (!SYSTEM_RAM_OPTIONS.includes(merged.totalRamGb)) merged.totalRamGb = 16;
    if (!isLoaderSupported(merged.versionId, merged.loaderId, runtime.versions)) {
      merged.loaderId = getVersionInfo(merged.versionId, runtime.versions).loaders[0];
    }
    if (merged.selectedJavaVersion !== null && !JAVA_VERSIONS.includes(merged.selectedJavaVersion)) {
      merged.selectedJavaVersion = null;
    }
    merged.selectedModIds = enforceRequiredMods(merged.selectedModIds, merged.versionId, merged.loaderId, runtime.mods);
    return merged;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const iconHtml = icon(theme === "dark" ? "sun" : "moon");
  const label = theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
  for (const id of ["topbar-theme-btn", "rail-theme-btn"]) {
    const btn = document.getElementById(id);
    if (btn) {
      btn.innerHTML = iconHtml;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

function updateSyncBadge() {
  const badge = document.getElementById("sync-status-badge");
  if (!badge) return;
  if (runtime.syncState === "loading") {
    badge.className = "md-badge md-badge--tertiary top-app-bar__subtitle";
    badge.textContent = "Синхронизация...";
  } else if (runtime.syncState === "synced") {
    badge.className = "md-badge md-badge--primary top-app-bar__subtitle";
    badge.textContent = `Modrinth · ${runtime.versions.length} версий`;
  } else {
    badge.className = "md-badge md-badge--warning top-app-bar__subtitle";
    badge.textContent = "Офлайн-режим";
  }
}

let state = loadState();
let currentTheme = loadInitialTheme();
let snackbarTimer = null;
let dialogTriggerEl = null;

function toggleTheme() {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme);
}

function showSnackbar(message) {
  const el = document.getElementById("snackbar");
  if (!el) return;
  el.textContent = message;
  el.classList.add("md-snackbar--visible");
  if (snackbarTimer) clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(() => {
    el.classList.remove("md-snackbar--visible");
  }, 3000);
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showSnackbar(successMessage);
  } catch {
    showSnackbar("Не удалось скопировать в буфер обмена");
  }
}

function slugifyPackName(name) {
  return (name || "modpack")
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, "-")
    .replace(/^-|-$/g, "") || "modpack";
}

function getComputed() {
  state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId, runtime.mods);
  const calc = calculateRamRecommendation({
    versionId: state.versionId,
    loaderId: state.loaderId,
    selectedModIds: state.selectedModIds,
    totalRamGb: state.totalRamGb,
    shadersEnabled: state.shadersEnabled,
    hdTexturesEnabled: state.hdTexturesEnabled,
    localServerEnabled: state.localServerEnabled,
    manualRamGb: state.manualRamGb,
    versionsList: runtime.versions,
    modsList: runtime.mods
  });
  const targetJava = state.selectedJavaVersion || calc.version.java;
  const jvmProfiles = buildJvmProfiles(calc, targetJava);
  if (!jvmProfiles.some((p) => p.id === state.selectedJvmProfileId)) {
    state.selectedJvmProfileId = jvmProfiles[0].id;
  }
  return { calc, jvmProfiles };
}

function buildMarkdownSummary(calc, jvmProfiles) {
  const activeJava = state.selectedJavaVersion || calc.version.java;
  const profile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];
  const lines = [
    `# ${state.packName || "Minecraft Modpack"}`,
    state.packAuthor ? `Автор: ${state.packAuthor}` : null,
    state.packDescription ? `\n${state.packDescription}` : null,
    "",
    "## Конфигурация",
    `- Версия Minecraft: ${calc.version.label}`,
    `- Ядро: ${calc.loader.name}`,
    `- Версия Java: Java ${activeJava}`,
    `- ОЗУ ПК: ${state.totalRamGb} ГБ`,
    `- Рекомендуемое выделение (-Xmx): ${formatGb(calc.activeRamGb)}`,
    `- Шейдеры: ${state.shadersEnabled ? "Да" : "Нет"}`,
    `- HD ресурспаки: ${state.hdTexturesEnabled ? "Да" : "Нет"}`,
    `- Локальный сервер / LAN: ${state.localServerEnabled ? "Да" : "Нет"}`,
    "",
    `## Выбранные моды (${calc.compatibleMods.length})`,
    ...(calc.compatibleMods.length ? calc.compatibleMods.map((m) => `- ${m.name}`) : ["- Нет выбранных модов"]),
    ...(state.selectedResourcePackIds.length
      ? [
          "",
          `## Текстурпаки (${state.selectedResourcePackIds.length})`,
          ...runtime.resourcePacks.filter((r) => state.selectedResourcePackIds.includes(r.id)).map((r) => `- ${r.name}`)
        ]
      : []),
    ...(state.selectedShaderIds.length
      ? [
          "",
          `## Шейдеры (${state.selectedShaderIds.length})`,
          ...runtime.shaders.filter((s) => state.selectedShaderIds.includes(s.id)).map((s) => `- ${s.name}`)
        ]
      : []),
    "",
    `## Аргументы Java (${profile.name})`,
    "```text",
    profile.args,
    "```"
  ];
  return lines.filter((line) => line !== null).join("\n");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportDraftJson(calc, jvmProfiles) {
  const activeJava = state.selectedJavaVersion || calc.version.java;
  const profile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];
  const payload = {
    format: "mc-pack-builder-draft",
    schemaVersion: 3,
    generatedAt: new Date().toISOString(),
    pack: {
      name: state.packName || "Untitled Modpack",
      author: state.packAuthor || undefined,
      description: state.packDescription || undefined,
      minecraftVersion: calc.version.label,
      loader: calc.loader.id,
      recommendedJava: calc.version.java,
      selectedJava: activeJava
    },
    hardware: {
      totalRamGb: state.totalRamGb,
      shadersEnabled: state.shadersEnabled,
      hdTexturesEnabled: state.hdTexturesEnabled,
      localServerEnabled: state.localServerEnabled
    },
    memoryRecommendation: {
      idealGb: calc.idealGb,
      recommendedGb: calc.recommendedGb,
      selectedXmxGb: calc.activeRamGb,
      osReserveGb: calc.reserveGb
    },
    jvm: {
      selectedProfileId: profile.id,
      selectedProfileName: profile.name,
      arguments: profile.args
    },
    mods: calc.compatibleMods.map((m) => ({
      id: m.id,
      slug: m.slug || null,
      projectId: m.projectId || null,
      name: m.name,
      category: m.category,
      ramImpactMb: m.ramImpactMb
    })),
    resourcePacks: runtime.resourcePacks
      .filter((r) => state.selectedResourcePackIds.includes(r.id))
      .map((r) => ({ id: r.id, slug: r.slug || null, projectId: r.projectId || null, name: r.name })),
    shaders: runtime.shaders
      .filter((s) => state.selectedShaderIds.includes(s.id))
      .map((s) => ({ id: s.id, slug: s.slug || null, projectId: s.projectId || null, name: s.name }))
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  downloadBlob(blob, `${slugifyPackName(state.packName)}-draft.json`);
  showSnackbar("JSON-черновик сохранён");
}

async function handleDownloadMrpack() {
  if (runtime.exportBusy) return;
  const { calc } = getComputed();
  runtime.exportBusy = true;
  runtime.exportStatus = "Получение версии ядра...";
  runtime.exportReport = null;
  render();

  try {
    const selectedResourcePacks = runtime.resourcePacks.filter((r) => state.selectedResourcePackIds.includes(r.id));
    const selectedShaders = runtime.shaders.filter((s) => state.selectedShaderIds.includes(s.id));

    const result = await buildMrpackIndex({
      packName: state.packName || "Minecraft Modpack",
      packDescription: state.packDescription || "",
      versionId: calc.version.label,
      loaderId: calc.loader.id,
      versionInfo: calc.version,
      selectedMods: calc.compatibleMods,
      selectedResourcePacks,
      selectedShaders,
      onProgress: (msg) => {
        runtime.exportStatus = msg;
        render();
      }
    });

    const filename = `${slugifyPackName(state.packName)}.mrpack`;
    const zipBlob = createZipBlob([
      {
        name: "modrinth.index.json",
        content: JSON.stringify(result.index, null, 2)
      }
    ]);

    downloadBlob(zipBlob, filename);

    const parts = [
      `Скачан ${filename}: файлов ${result.filesCount}`,
      `ядро ${calc.loader.name} ${result.loaderVersion}`
    ];
    if (result.addedDependencies.length) {
      parts.push(`автоматически добавлено зависимостей: ${result.addedDependencies.length}`);
    }
    if (result.skippedMods.length) {
      parts.push(`пропущено (нет файла для ${calc.version.label}): ${result.skippedMods.join(", ")}`);
    }

    runtime.exportReport = {
      tone: result.skippedMods.length ? "md-banner--warning" : "md-banner--success",
      message: `${parts.join(", ")}.`
    };
    showSnackbar(`Файл ${filename} готов`);
  } catch (err) {
    runtime.exportReport = {
      tone: "md-banner--error",
      message: `Не удалось собрать .mrpack: ${err?.message || "ошибка сети или API"}`
    };
    showSnackbar("Ошибка сборки .mrpack");
  } finally {
    runtime.exportBusy = false;
    runtime.exportStatus = "";
    render();
  }
}

async function runLiveSync() {
  runtime.syncState = "loading";
  runtime.syncError = "";
  updateSyncBadge();
  render();

  try {
    const [versionsResult, modsResult, rpsResult, shadersResult] = await Promise.all([
      syncVersionsAndLoaders(),
      fetchCuratedModMetadata(MOD_STUBS),
      fetchCuratedModMetadata(RESOURCE_PACKS),
      fetchCuratedModMetadata(SHADERS)
    ]);

    runtime.versions = versionsResult.versions;

    // Preserve any user-searched Modrinth items already added during this session
    runtime.mods = [...modsResult, ...runtime.mods.filter((m) => m.fromSearch)];
    runtime.resourcePacks = [...rpsResult, ...runtime.resourcePacks.filter((r) => r.fromSearch)];
    runtime.shaders = [...shadersResult, ...runtime.shaders.filter((s) => s.fromSearch)];

    if (!runtime.versions.some((v) => v.id === state.versionId)) {
      state.versionId = runtime.versions[0].id;
    }
    if (!isLoaderSupported(state.versionId, state.loaderId, runtime.versions)) {
      state.loaderId = getVersionInfo(state.versionId, runtime.versions).loaders[0];
    }
    state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId, runtime.mods);

    runtime.syncState = "synced";
    runtime.syncError = "";
  } catch (err) {
    runtime.syncState = "error";
    runtime.syncError = err?.name === "AbortError" ? "превышено время ожидания" : (err?.message || "ошибка сети");
  } finally {
    updateSyncBadge();
    render();
  }
}

async function handleModrinthSearch() {
  const query = state.modSearch.trim();
  if (query.length < 2 || runtime.searchBusy) return;
  runtime.searchBusy = true;
  runtime.searchError = "";
  render();

  try {
    const hits = await searchModrinthMods(query, state.versionId, state.loaderId);
    const existingSlugs = new Set(runtime.mods.map((m) => m.slug).filter(Boolean));
    const existingIds = new Set(runtime.mods.map((m) => m.id));
    let added = 0;
    for (const hit of hits) {
      if (existingIds.has(hit.id) || (hit.slug && existingSlugs.has(hit.slug))) continue;
      runtime.mods.push(hit);
      existingIds.add(hit.id);
      if (hit.slug) existingSlugs.add(hit.slug);
      added += 1;
    }
    showSnackbar(added > 0 ? `Добавлено из Modrinth: ${added}` : "Новых совместимых модов не найдено");
  } catch (err) {
    runtime.searchError = `Не удалось выполнить поиск Modrinth: ${err?.message || "ошибка сети"}`;
  } finally {
    runtime.searchBusy = false;
    render();
  }
}

async function handlePackSearch(kind) {
  const isRp = kind === "resourcepack";
  const query = (isRp ? state.rpSearch : state.shaderSearch).trim();
  if (query.length < 2) return;
  if (isRp ? runtime.rpSearchBusy : runtime.shaderSearchBusy) return;

  if (isRp) {
    runtime.rpSearchBusy = true;
    runtime.rpSearchError = "";
  } else {
    runtime.shaderSearchBusy = true;
    runtime.shaderSearchError = "";
  }
  render();

  try {
    const hits = await searchModrinthPacks(query, state.versionId, kind);
    const list = isRp ? runtime.resourcePacks : runtime.shaders;
    const existingSlugs = new Set(list.map((x) => x.slug).filter(Boolean));
    const existingIds = new Set(list.map((x) => x.id));
    let added = 0;
    for (const hit of hits) {
      if (existingIds.has(hit.id) || (hit.slug && existingSlugs.has(hit.slug))) continue;
      list.push(hit);
      existingIds.add(hit.id);
      if (hit.slug) existingSlugs.add(hit.slug);
      added += 1;
    }
    showSnackbar(added > 0 ? `Добавлено из Modrinth: ${added}` : "Новых результатов не найдено");
  } catch (err) {
    const msg = `Не удалось выполнить поиск Modrinth: ${err?.message || "ошибка сети"}`;
    if (isRp) runtime.rpSearchError = msg;
    else runtime.shaderSearchError = msg;
  } finally {
    if (isRp) runtime.rpSearchBusy = false;
    else runtime.shaderSearchBusy = false;
    render();
  }
}

function hydrateStaticIcons() {
  document.getElementById("rail-brand-icon").innerHTML = icon("cube", "md-icon--lg");
  document.getElementById("topbar-logo").innerHTML = icon("cube");
  document.getElementById("topbar-reset-btn").innerHTML = icon("restart");

  document.querySelectorAll("[data-icon]").forEach((el) => {
    const name = el.getAttribute("data-icon");
    el.innerHTML = icon(name, el.closest(".md-btn") ? "md-icon--sm" : "");
  });
}

function updateNavIndicators() {
  document.querySelectorAll(".nav-item[data-nav]").forEach((btn) => {
    const target = btn.getAttribute("data-nav");
    const active = target === state.activeView;
    btn.classList.toggle("nav-item--active", active);
    if (active) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });
}

function render(preserveFocus = null) {
  const { calc, jvmProfiles } = getComputed();

  if (!state.visitedSteps.includes(state.activeView)) {
    state.visitedSteps = [...state.visitedSteps, state.activeView];
  }

  const stepper = document.getElementById("stepper-shell");
  if (stepper) {
    stepper.innerHTML = renderStepper(state.activeView, state.visitedSteps);
  }

  const views = {
    name: document.getElementById("view-name"),
    platform: document.getElementById("view-platform"),
    mods: document.getElementById("view-mods"),
    resourcepacks: document.getElementById("view-resourcepacks"),
    shaders: document.getElementById("view-shaders"),
    memory: document.getElementById("view-memory"),
    java: document.getElementById("view-java")
  };

  Object.entries(views).forEach(([key, section]) => {
    section.hidden = key !== state.activeView;
  });

  if (state.activeView === "name") {
    views.name.innerHTML = renderNameView(state);
  } else if (state.activeView === "platform") {
    views.platform.innerHTML = renderPlatformView(state, calc, runtime);
  } else if (state.activeView === "mods") {
    views.mods.innerHTML = renderModsView(state, calc, runtime);
  } else if (state.activeView === "resourcepacks") {
    views.resourcepacks.innerHTML = renderResourcePacksView(state, runtime);
  } else if (state.activeView === "shaders") {
    views.shaders.innerHTML = renderShadersView(state, runtime);
  } else if (state.activeView === "memory") {
    views.memory.innerHTML = renderMemoryView(state, calc);
  } else if (state.activeView === "java") {
    views.java.innerHTML = renderJavaResultView(state, calc, jvmProfiles, runtime);
  }

  updateNavIndicators();
  saveState();

  if (preserveFocus && preserveFocus.id) {
    const focusEl = document.getElementById(preserveFocus.id);
    if (focusEl && typeof focusEl.focus === "function") {
      focusEl.focus();
      if (typeof focusEl.setSelectionRange === "function" && focusEl.type !== "range") {
        const start = typeof preserveFocus.start === "number" ? preserveFocus.start : focusEl.value.length;
        const end = typeof preserveFocus.end === "number" ? preserveFocus.end : start;
        focusEl.setSelectionRange(start, end);
      }
    }
  }
}

function updateMemoryViewInPlace() {
  const { calc } = getComputed();
  const ramIdx = Math.max(0, SYSTEM_RAM_OPTIONS.indexOf(state.totalRamGb));
  const sliderFill = (ramIdx / (SYSTEM_RAM_OPTIONS.length - 1)) * 100;

  const totalSlider = document.getElementById("slider-total-ram");
  if (totalSlider) totalSlider.style.setProperty("--slider-fill", `${sliderFill}%`);

  const totalLabel = document.getElementById("mem-total-label");
  if (totalLabel) totalLabel.textContent = `${state.totalRamGb} ГБ`;

  document.querySelectorAll("[data-total-ram]").forEach((chip) => {
    const selected = Number(chip.getAttribute("data-total-ram")) === state.totalRamGb;
    chip.classList.toggle("md-chip--selected", selected);
    chip.setAttribute("aria-pressed", String(selected));
  });

  const activeVal = document.getElementById("mem-active-value");
  if (activeVal) activeVal.textContent = formatGb(calc.activeRamGb);

  const activeHint = document.getElementById("mem-active-hint");
  if (activeHint) {
    activeHint.textContent = state.manualRamGb !== null
      ? "Задано вручную"
      : `В настройках: -Xmx${Math.round(calc.activeRamGb * 1024)}M`;
  }

  const osVal = document.getElementById("mem-os-value");
  if (osVal) osVal.textContent = formatGb(calc.remainingForOsGb);

  const osHint = document.getElementById("mem-os-hint");
  if (osHint) osHint.textContent = `Нужный запас: ${formatGb(calc.reserveGb)}`;

  const mcPct = Math.min(100, (calc.activeRamGb / state.totalRamGb) * 100);
  const reserveTargetPct = Math.min(100 - mcPct, (calc.reserveGb / state.totalRamGb) * 100);
  const freePct = Math.max(0, 100 - mcPct - reserveTargetPct);
  const isOverBudget = calc.activeRamGb > state.totalRamGb - 1;

  const bar = document.getElementById("mem-bar");
  if (bar) bar.setAttribute("aria-label", `Распределение ${state.totalRamGb} ГБ оперативной памяти`);

  const barMc = document.getElementById("mem-bar-mc");
  if (barMc) {
    barMc.style.width = `${mcPct.toFixed(1)}%`;
    barMc.className = `ram-bar__seg ${isOverBudget ? "ram-bar__seg--over" : "ram-bar__seg--mc"}`;
  }
  const barOs = document.getElementById("mem-bar-os");
  if (barOs) barOs.style.width = `${reserveTargetPct.toFixed(1)}%`;
  const barFree = document.getElementById("mem-bar-free");
  if (barFree) barFree.style.width = `${freePct.toFixed(1)}%`;

  const dotMc = document.getElementById("mem-dot-mc");
  if (dotMc) dotMc.style.background = isOverBudget ? "var(--md-sys-color-error)" : "var(--md-sys-color-primary)";
  const legendMc = document.getElementById("mem-legend-mc");
  if (legendMc) legendMc.textContent = `Minecraft: ${formatGb(calc.activeRamGb)}`;
  const legendOs = document.getElementById("mem-legend-os");
  if (legendOs) legendOs.textContent = `Запас Windows: ${formatGb(calc.reserveGb)}`;

  const autoSlot = document.getElementById("mem-auto-slot");
  if (autoSlot) {
    autoSlot.innerHTML =
      state.manualRamGb !== null
        ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-reset-manual-ram">Вернуть авто (${formatGb(calc.recommendedGb)})</button>`
        : `<span class="md-badge md-badge--primary">Подобрано автоматически</span>`;
  }

  const banner = document.getElementById("mem-status-banner");
  if (banner) {
    const tone =
      calc.status === "error"
        ? "md-banner--error"
        : calc.status === "warning"
          ? "md-banner--warning"
          : calc.status === "info"
            ? "md-banner--info"
            : "md-banner--success";
    const bannerIcon = calc.status === "error" || calc.status === "warning" ? "warning" : "info";
    banner.className = `md-banner ${tone}`;
    banner.innerHTML = `${icon(bannerIcon)}<div><strong>${escapeHtml(calc.statusTitle)}.</strong> ${escapeHtml(calc.statusMessage)}</div>`;
  }

  const manualMax = Math.max(2, state.totalRamGb - 1);
  const manualVal = Math.min(manualMax, Math.max(1.5, state.manualRamGb !== null ? state.manualRamGb : calc.recommendedGb));
  const manualPct = ((manualVal - 1.5) / Math.max(0.5, manualMax - 1.5)) * 100;

  const manualSlider = document.getElementById("slider-manual-ram");
  if (manualSlider) {
    manualSlider.max = String(manualMax);
    if (document.activeElement !== manualSlider) {
      manualSlider.value = String(manualVal);
    }
    manualSlider.style.setProperty("--slider-fill", `${manualPct}%`);
  }

  const manualLabel = document.getElementById("mem-manual-value");
  if (manualLabel) manualLabel.textContent = formatGb(calc.activeRamGb);

  saveState();
}

function setActiveView(viewId) {
  if (!VALID_VIEWS.has(viewId)) return;
  state.activeView = viewId;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openResetDialog(triggerEl) {
  const backdrop = document.getElementById("reset-dialog");
  if (!backdrop) return;
  dialogTriggerEl = triggerEl || document.activeElement;
  backdrop.classList.add("md-dialog-backdrop--open");
  const cancelBtn = document.getElementById("reset-cancel-btn");
  if (cancelBtn) cancelBtn.focus();
}

function closeResetDialog() {
  const backdrop = document.getElementById("reset-dialog");
  if (!backdrop || !backdrop.classList.contains("md-dialog-backdrop--open")) return;
  backdrop.classList.remove("md-dialog-backdrop--open");
  if (dialogTriggerEl && typeof dialogTriggerEl.focus === "function") {
    dialogTriggerEl.focus();
  }
  dialogTriggerEl = null;
}

function handleAction(action) {
  const { calc, jvmProfiles } = getComputed();
  if (action === "copy-active-jvm") {
    const profile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];
    copyText(profile.args, `Скопированы аргументы: ${profile.name}`);
  } else if (action === "copy-markdown") {
    copyText(buildMarkdownSummary(calc, jvmProfiles), "Сводка Markdown скопирована");
  } else if (action === "export-json") {
    exportDraftJson(calc, jvmProfiles);
  } else if (action === "download-mrpack") {
    handleDownloadMrpack();
  }
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const navBtn = event.target.closest("[data-nav]");
    if (navBtn) {
      setActiveView(navBtn.getAttribute("data-nav"));
      return;
    }

    const quickNameBtn = event.target.closest("[data-quick-name]");
    if (quickNameBtn) {
      state.packName = quickNameBtn.getAttribute("data-quick-name");
      render();
      return;
    }

    const versionBtn = event.target.closest("[data-version]");
    if (versionBtn) {
      const nextVersion = versionBtn.getAttribute("data-version");
      state.versionId = nextVersion;
      state.selectedJavaVersion = null;
      runtime.exportReport = null;
      if (!isLoaderSupported(nextVersion, state.loaderId, runtime.versions)) {
        state.loaderId = getVersionInfo(nextVersion, runtime.versions).loaders[0];
      }
      state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId, runtime.mods);
      render();
      return;
    }

    const loaderBtn = event.target.closest("[data-loader]");
    if (loaderBtn && !loaderBtn.disabled) {
      state.loaderId = loaderBtn.getAttribute("data-loader");
      runtime.exportReport = null;
      state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId, runtime.mods);
      render();
      return;
    }

    const javaVerBtn = event.target.closest("[data-java-version]");
    if (javaVerBtn) {
      state.selectedJavaVersion = Number(javaVerBtn.getAttribute("data-java-version"));
      render();
      return;
    }

    const catBtn = event.target.closest("[data-category]");
    if (catBtn) {
      const cat = catBtn.getAttribute("data-category");
      if (cat === "all") {
        state.modCategories = [];
      } else {
        const set = new Set(state.modCategories);
        if (set.has(cat)) {
          set.delete(cat);
        } else {
          set.add(cat);
        }
        state.modCategories = [...set];
      }
      render();
      return;
    }

    const modCard = event.target.closest("[data-toggle-mod]");
    if (modCard) {
      const modId = modCard.getAttribute("data-toggle-mod");
      const mod = runtime.mods.find((m) => m.id === modId);
      if (mod && isModRequired(mod, state.versionId, state.loaderId)) return;
      runtime.exportReport = null;
      if (state.selectedModIds.includes(modId)) {
        state.selectedModIds = state.selectedModIds.filter((id) => id !== modId);
      } else {
        state.selectedModIds = [...state.selectedModIds, modId];
      }
      render();
      return;
    }

    const rpCard = event.target.closest("[data-toggle-rp]");
    if (rpCard) {
      const rpId = rpCard.getAttribute("data-toggle-rp");
      runtime.exportReport = null;
      state.selectedResourcePackIds = state.selectedResourcePackIds.includes(rpId)
        ? state.selectedResourcePackIds.filter((id) => id !== rpId)
        : [...state.selectedResourcePackIds, rpId];
      render();
      return;
    }

    const shCard = event.target.closest("[data-toggle-shader]");
    if (shCard) {
      const shId = shCard.getAttribute("data-toggle-shader");
      runtime.exportReport = null;
      state.selectedShaderIds = state.selectedShaderIds.includes(shId)
        ? state.selectedShaderIds.filter((id) => id !== shId)
        : [...state.selectedShaderIds, shId];
      state.shadersEnabled = state.selectedShaderIds.length > 0;
      render();
      return;
    }

    const ramChip = event.target.closest("[data-total-ram]");
    if (ramChip) {
      state.totalRamGb = Number(ramChip.getAttribute("data-total-ram"));
      if (state.manualRamGb !== null && state.manualRamGb > state.totalRamGb - 1) {
        state.manualRamGb = Math.max(1.5, state.totalRamGb - 1);
      }
      render();
      return;
    }

    const selectJvm = event.target.closest("[data-select-jvm]");
    if (selectJvm) {
      state.selectedJvmProfileId = selectJvm.getAttribute("data-select-jvm");
      render();
      return;
    }

    const copyJvm = event.target.closest("[data-copy-jvm]");
    if (copyJvm) {
      const id = copyJvm.getAttribute("data-copy-jvm");
      state.selectedJvmProfileId = id;
      const { jvmProfiles } = getComputed();
      const profile = jvmProfiles.find((p) => p.id === id);
      if (profile) {
        copyText(profile.args, `Скопированы аргументы: ${profile.name}`);
      }
      render();
      return;
    }

    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
      handleAction(actionBtn.getAttribute("data-action"));
      return;
    }

    if (event.target.closest("#toggle-all-versions")) {
      state.showAllVersions = !state.showAllVersions;
      render();
      return;
    }

    if (event.target.closest("#btn-retry-sync")) {
      runLiveSync();
      return;
    }

    if (event.target.closest("#btn-modrinth-search")) {
      handleModrinthSearch();
      return;
    }

    if (event.target.closest("#btn-rp-modrinth-search")) {
      handlePackSearch("resourcepack");
      return;
    }

    if (event.target.closest("#btn-shader-modrinth-search")) {
      handlePackSearch("shader");
      return;
    }

    if (event.target.closest("#btn-clear-rp-search")) {
      state.rpSearch = "";
      runtime.rpSearchError = "";
      render({ id: "input-rp-search", start: 0, end: 0 });
      return;
    }

    if (event.target.closest("#btn-clear-shader-search")) {
      state.shaderSearch = "";
      runtime.shaderSearchError = "";
      render({ id: "input-shader-search", start: 0, end: 0 });
      return;
    }

    if (event.target.closest("#btn-clear-rps")) {
      state.selectedResourcePackIds = [];
      runtime.exportReport = null;
      render();
      showSnackbar("Список текстурпаков очищен");
      return;
    }

    if (event.target.closest("#btn-clear-shaders")) {
      state.selectedShaderIds = [];
      state.shadersEnabled = false;
      runtime.exportReport = null;
      render();
      showSnackbar("Список шейдеров очищен");
      return;
    }

    if (event.target.closest("#btn-add-emf-etf")) {
      state.selectedModIds = [...new Set([...state.selectedModIds, "stub-emf", "stub-etf"])];
      render();
      showSnackbar("Добавлены EMF и ETF для Fresh Animations");
      return;
    }

    if (event.target.closest("#btn-add-iris")) {
      state.selectedModIds = [...new Set([...state.selectedModIds, "stub-iris"])];
      render();
      showSnackbar("Добавлен мод Iris Shaders");
      return;
    }

    if (event.target.closest("#toggle-compatible")) {
      state.onlyCompatible = !state.onlyCompatible;
      render();
      return;
    }

    if (event.target.closest("#toggle-selected")) {
      state.onlySelected = !state.onlySelected;
      render();
      return;
    }

    if (event.target.closest("#btn-clear-search")) {
      state.modSearch = "";
      runtime.searchError = "";
      render({ id: "input-mod-search", start: 0, end: 0 });
      return;
    }

    if (event.target.closest("#btn-clear-mod-filters")) {
      state.modSearch = "";
      state.modCategories = [];
      state.onlySelected = false;
      runtime.searchError = "";
      render();
      return;
    }

    if (event.target.closest("#btn-clear-mods")) {
      state.selectedModIds = enforceRequiredMods([], state.versionId, state.loaderId, runtime.mods);
      runtime.exportReport = null;
      render();
      showSnackbar(
        state.loaderId === "fabric"
          ? "Список очищен. Fabric API оставлен, он обязателен"
          : "Список выбранных модов очищен"
      );
      return;
    }

    if (event.target.closest("#btn-select-recommended")) {
      const compatibleAdditions = runtime.mods
        .filter((m) => DEFAULT_MOD_IDS.includes(m.id) && isModCompatible(m, state.versionId, state.loaderId))
        .map((m) => m.id);
      const foamfix = runtime.mods.find((m) => m.id === "stub-foamfix" && isModCompatible(m, state.versionId, state.loaderId));
      if (foamfix) compatibleAdditions.push(foamfix.id);
      state.selectedModIds = [...new Set([...state.selectedModIds, ...compatibleAdditions])];
      runtime.exportReport = null;
      render();
      showSnackbar("Добавлены базовые моды оптимизации и удобства");
      return;
    }

    if (event.target.closest("#btn-prune-incompatible")) {
      const { calc } = getComputed();
      state.selectedModIds = calc.compatibleMods.map((m) => m.id);
      runtime.exportReport = null;
      render();
      showSnackbar("Неподходящие моды убраны");
      return;
    }

    if (event.target.closest("#btn-reset-manual-ram")) {
      state.manualRamGb = null;
      render();
      showSnackbar("Включён автоподбор памяти");
      return;
    }
  });

  document.addEventListener("input", (event) => {
    const target = event.target;

    if (target.id === "input-pack-name") {
      state.packName = target.value;
      const counter = document.getElementById("pack-name-counter");
      if (counter) counter.textContent = `${state.packName.length}/60`;
      saveState();
      return;
    }

    if (target.id === "input-pack-author") {
      state.packAuthor = target.value;
      saveState();
      return;
    }

    if (target.id === "input-pack-desc") {
      state.packDescription = target.value;
      saveState();
      return;
    }

    if (target.id === "input-version-search") {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      state.versionSearch = target.value;
      render({ id: "input-version-search", start, end });
      return;
    }

    if (target.id === "input-mod-search") {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      state.modSearch = target.value;
      render({ id: "input-mod-search", start, end });
      return;
    }

    if (target.id === "input-rp-search") {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      state.rpSearch = target.value;
      render({ id: "input-rp-search", start, end });
      return;
    }

    if (target.id === "input-shader-search") {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      state.shaderSearch = target.value;
      render({ id: "input-shader-search", start, end });
      return;
    }

    if (target.id === "slider-total-ram") {
      const idx = Number(target.value);
      state.totalRamGb = SYSTEM_RAM_OPTIONS[idx] || 16;
      if (state.manualRamGb !== null && state.manualRamGb > state.totalRamGb - 1) {
        state.manualRamGb = Math.max(1.5, state.totalRamGb - 1);
      }
      updateMemoryViewInPlace();
      return;
    }

    if (target.id === "slider-manual-ram") {
      state.manualRamGb = Number(target.value);
      updateMemoryViewInPlace();
    }
  });

  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target.id === "switch-shaders") {
      state.shadersEnabled = target.checked;
      render();
    } else if (target.id === "switch-hd") {
      state.hdTexturesEnabled = target.checked;
      render();
    } else if (target.id === "switch-server") {
      state.localServerEnabled = target.checked;
      render();
    }
  });

  document.getElementById("topbar-copy-jvm").addEventListener("click", () => handleAction("copy-active-jvm"));
  document.getElementById("topbar-theme-btn").addEventListener("click", toggleTheme);
  document.getElementById("rail-theme-btn").addEventListener("click", toggleTheme);
  document.getElementById("topbar-reset-btn").addEventListener("click", (e) => openResetDialog(e.currentTarget));

  document.getElementById("reset-cancel-btn").addEventListener("click", closeResetDialog);
  document.getElementById("reset-confirm-btn").addEventListener("click", () => {
    state = createDefaultState();
    runtime.exportReport = null;
    closeResetDialog();
    render();
    showSnackbar("Сборка сброшена к настройкам по умолчанию");
  });
  document.getElementById("reset-dialog").addEventListener("click", (event) => {
    if (event.target.id === "reset-dialog") closeResetDialog();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeResetDialog();
  });

  window.addEventListener(
    "scroll",
    () => {
      const bar = document.getElementById("top-app-bar");
      if (bar) {
        bar.classList.toggle("top-app-bar--scrolled", window.scrollY > 8);
      }
    },
    { passive: true }
  );
}

hydrateStaticIcons();
applyTheme(currentTheme);
bindEvents();
render();
runLiveSync();
