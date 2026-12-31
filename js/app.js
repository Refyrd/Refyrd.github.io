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
import { LANG, IS_RU, tr } from "./i18n.js";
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
    packDescription: tr(
      "Лёгкая сборка для оптимизации, удобства и аккуратного визуала.",
      "Lightweight pack focused on optimization, convenience, and subtle visuals."
    ),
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
    onlySelected: false,
    totalRamGb: 16,
    shadersEnabled: false,
    hdTexturesEnabled: false,
    localServerEnabled: false,
    manualRamGb: null,
    selectedJavaVersion: null,
    selectedJvmProfileId: "universal-standard"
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

function getSystemTheme() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore
  }
  return getSystemTheme();
}

function hasManualThemeOverride() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "light";
  } catch {
    return false;
  }
}

function applyTheme(theme, persist = false) {
  document.documentElement.setAttribute("data-theme", theme);
  const iconHtml = icon(theme === "dark" ? "sun" : "moon");
  const label = theme === "dark"
    ? tr("Включить светлую тему", "Switch to light theme")
    : tr("Включить тёмную тему", "Switch to dark theme");
  const btn = document.getElementById("rail-theme-btn");
  if (btn) {
    btn.innerHTML = iconHtml;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }
}

function localizeStaticShell() {
  document.documentElement.setAttribute("lang", LANG);
  document.title = tr(
    "MC Pack Builder: конструктор сборок Minecraft",
    "MC Pack Builder: Minecraft Modpack Builder"
  );

  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.textContent = tr("Перейти к содержимому", "Skip to content");

  const rail = document.querySelector(".nav-rail");
  if (rail) rail.setAttribute("aria-label", tr("Этапы создания сборки", "Builder steps"));

  const brandLink = document.querySelector(".top-app-bar__brand-link");
  if (brandLink) brandLink.setAttribute("title", tr("Открыть репозиторий на GitHub", "Open repository on GitHub"));

  const navLabels = {
    name: tr("Название", "Name"),
    platform: tr("Версия", "Version"),
    mods: tr("Моды", "Mods"),
    resourcepacks: tr("Паки", "Packs"),
    shaders: tr("Шейдеры", "Shaders"),
    memory: tr("Память", "Memory"),
    java: tr("Итог", "Result")
  };
  document.querySelectorAll(".nav-item[data-nav]").forEach((btn) => {
    const key = btn.getAttribute("data-nav");
    const labelSpan = btn.querySelector(":scope > span:last-child");
    if (labelSpan && navLabels[key]) labelSpan.textContent = navLabels[key];
  });

  const copyBtn = document.getElementById("topbar-copy-jvm");
  if (copyBtn) {
    copyBtn.setAttribute("aria-label", tr("Копировать аргументы Java", "Copy Java arguments"));
    const lbl = copyBtn.querySelector(".topbar-copy-btn__label");
    if (lbl) lbl.textContent = tr("Копировать JVM", "Copy JVM");
  }

  const resetBtn = document.getElementById("topbar-reset-btn");
  if (resetBtn) {
    const label = tr("Сбросить сборку", "Reset pack");
    resetBtn.setAttribute("aria-label", label);
    resetBtn.setAttribute("title", label);
  }

  const dialogTitle = document.getElementById("reset-dialog-title");
  if (dialogTitle) dialogTitle.textContent = tr("Сбросить сборку?", "Reset modpack?");
  const dialogDesc = document.querySelector("#reset-dialog p");
  if (dialogDesc) {
    dialogDesc.textContent = tr(
      "Название, выбранные моды, версия, настройки RAM и активный профиль Java будут возвращены к значениям по умолчанию.",
      "Name, selected items, version, RAM settings, and Java profile will be reset to defaults."
    );
  }
  const cancelBtn = document.getElementById("reset-cancel-btn");
  if (cancelBtn) cancelBtn.textContent = tr("Отмена", "Cancel");
  const confirmBtn = document.getElementById("reset-confirm-btn");
  if (confirmBtn) confirmBtn.textContent = tr("Сбросить", "Reset");
}

function updateSyncBadge() {
  const badge = document.getElementById("sync-status-badge");
  if (!badge) return;
  if (runtime.syncState === "loading") {
    badge.className = "md-badge md-badge--tertiary top-app-bar__subtitle";
    badge.textContent = tr("Синхронизация...", "Syncing...");
  } else if (runtime.syncState === "synced") {
    badge.className = "md-badge md-badge--primary top-app-bar__subtitle";
    badge.textContent = tr(`Modrinth · ${runtime.versions.length} версий`, `Modrinth · ${runtime.versions.length} versions`);
  } else {
    badge.className = "md-badge md-badge--warning top-app-bar__subtitle";
    badge.textContent = tr("Офлайн-режим", "Offline mode");
  }
}

let state = loadState();
let currentTheme = loadInitialTheme();
let snackbarTimer = null;
let dialogTriggerEl = null;

function toggleTheme() {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme, true);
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
    showSnackbar(tr("Не удалось скопировать в буфер обмена", "Failed to copy to clipboard"));
  }
}

function slugifyPackName(name) {
  return (name || "modpack")
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, "-")
    .replace(/^-|-$/g, "") || "modpack";
}

function getComputed() {
  state.selectedModIds = enforceRequiredMods(
    state.selectedModIds.filter((id) => {
      const mod = runtime.mods.find((m) => m.id === id);
      return mod && isModCompatible(mod, state.versionId, state.loaderId);
    }),
    state.versionId,
    state.loaderId,
    runtime.mods
  );
  const calc = calculateRamRecommendation({
    versionId: state.versionId,
    loaderId: state.loaderId,
    selectedModIds: state.selectedModIds,
    selectedResourcePackCount: state.selectedResourcePackIds.length,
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
    state.packAuthor ? `${tr("Автор", "Author")}: ${state.packAuthor}` : null,
    state.packDescription ? `\n${state.packDescription}` : null,
    "",
    `## ${tr("Конфигурация", "Configuration")}`,
    `- ${tr("Версия Minecraft", "Minecraft version")}: ${calc.version.label}`,
    `- ${tr("Ядро", "Loader")}: ${calc.loader.name}`,
    `- ${tr("Версия Java", "Java version")}: Java ${activeJava}`,
    `- ${tr("ОЗУ ПК", "PC RAM")}: ${state.totalRamGb} ${IS_RU ? "ГБ" : "GB"}`,
    `- ${tr("Рекомендуемое выделение (-Xmx)", "Recommended heap (-Xmx)")}: ${formatGb(calc.activeRamGb)}`,
    `- ${tr("Шейдеры", "Shaders")}: ${state.shadersEnabled ? tr("Да", "Yes") : tr("Нет", "No")}`,
    `- ${tr("HD ресурспаки", "HD resource packs")}: ${state.hdTexturesEnabled ? tr("Да", "Yes") : tr("Нет", "No")}`,
    `- ${tr("Локальный сервер / LAN", "Local server / LAN")}: ${state.localServerEnabled ? tr("Да", "Yes") : tr("Нет", "No")}`,
    "",
    `## ${tr("Выбранные моды", "Selected mods")} (${calc.compatibleMods.length})`,
    ...(calc.compatibleMods.length ? calc.compatibleMods.map((m) => `- ${m.name}`) : [`- ${tr("Нет выбранных модов", "No mods selected")}`]),
    ...(state.selectedResourcePackIds.length
      ? [
          "",
          `## ${tr("Текстурпаки", "Resource packs")} (${state.selectedResourcePackIds.length})`,
          ...runtime.resourcePacks.filter((r) => state.selectedResourcePackIds.includes(r.id)).map((r) => `- ${r.name}`)
        ]
      : []),
    ...(state.selectedShaderIds.length
      ? [
          "",
          `## ${tr("Шейдеры", "Shaders")} (${state.selectedShaderIds.length})`,
          ...runtime.shaders.filter((s) => state.selectedShaderIds.includes(s.id)).map((s) => `- ${s.name}`)
        ]
      : []),
    "",
    `## ${tr("Аргументы Java", "Java arguments")} (${profile.name})`,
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
  showSnackbar(tr("JSON-черновик сохранён", "JSON draft downloaded"));
}

async function handleDownloadMrpack() {
  if (runtime.exportBusy) return;
  const { calc } = getComputed();
  runtime.exportBusy = true;
  runtime.exportStatus = tr("Получение версии ядра...", "Resolving loader version...");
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
      tr(`Скачан ${filename}: файлов ${result.filesCount}`, `Downloaded ${filename}: ${result.filesCount} files`),
      tr(`ядро ${calc.loader.name} ${result.loaderVersion}`, `${calc.loader.name} ${result.loaderVersion}`)
    ];
    if (result.addedDependencies.length) {
      parts.push(
        tr(
          `автоматически добавлено зависимостей: ${result.addedDependencies.length}`,
          `auto-added dependencies: ${result.addedDependencies.length}`
        )
      );
    }
    if (result.skippedMods.length) {
      parts.push(
        tr(
          `пропущено (нет файла для ${calc.version.label}): ${result.skippedMods.join(", ")}`,
          `skipped (no file for ${calc.version.label}): ${result.skippedMods.join(", ")}`
        )
      );
    }

    runtime.exportReport = {
      tone: result.skippedMods.length ? "md-banner--warning" : "md-banner--success",
      message: `${parts.join(", ")}.`
    };
    showSnackbar(tr(`Файл ${filename} готов`, `${filename} is ready`));
  } catch (err) {
    runtime.exportReport = {
      tone: "md-banner--error",
      message: tr(
        `Не удалось собрать .mrpack: ${err?.message || "ошибка сети или API"}`,
        `Failed to build .mrpack: ${err?.message || "network or API error"}`
      )
    };
    showSnackbar(tr("Ошибка сборки .mrpack", "Failed to build .mrpack"));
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
    runtime.syncError = err?.name === "AbortError"
      ? tr("превышено время ожидания", "request timed out")
      : (err?.message || tr("ошибка сети", "network error"));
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
    showSnackbar(added > 0 ? tr(`Добавлено из Modrinth: ${added}`, `Added from Modrinth: ${added}`) : tr("Новых совместимых модов не найдено", "No new compatible mods found"));
  } catch (err) {
    runtime.searchError = tr(
      `Не удалось выполнить поиск Modrinth: ${err?.message || "ошибка сети"}`,
      `Modrinth search failed: ${err?.message || "network error"}`
    );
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
    showSnackbar(added > 0 ? tr(`Добавлено из Modrinth: ${added}`, `Added from Modrinth: ${added}`) : tr("Новых результатов не найдено", "No new results found"));
  } catch (err) {
    const msg = tr(
      `Не удалось выполнить поиск Modrinth: ${err?.message || "ошибка сети"}`,
      `Modrinth search failed: ${err?.message || "network error"}`
    );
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
  if (totalLabel) totalLabel.textContent = `${state.totalRamGb} ${IS_RU ? "ГБ" : "GB"}`;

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
      ? tr("Задано вручную", "Set manually")
      : `${tr("В настройках:", "Launcher flag:")} -Xmx${Math.round(calc.activeRamGb * 1024)}M`;
  }

  const osVal = document.getElementById("mem-os-value");
  if (osVal) osVal.textContent = formatGb(calc.remainingForOsGb);

  const osHint = document.getElementById("mem-os-hint");
  if (osHint) osHint.textContent = `${tr("Нужный запас:", "Target reserve:")} ${formatGb(calc.reserveGb)}`;

  const mcPct = Math.min(100, (calc.activeRamGb / state.totalRamGb) * 100);
  const reserveTargetPct = Math.min(100 - mcPct, (calc.reserveGb / state.totalRamGb) * 100);
  const freePct = Math.max(0, 100 - mcPct - reserveTargetPct);
  const isOverBudget = calc.activeRamGb > state.totalRamGb - 1;

  const bar = document.getElementById("mem-bar");
  if (bar) bar.setAttribute("aria-label", tr(`Распределение ${state.totalRamGb} ГБ оперативной памяти`, `Allocation of ${state.totalRamGb} GB memory`));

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
  if (legendOs) legendOs.textContent = `${tr("Запас ОС:", "OS reserve:")} ${formatGb(calc.reserveGb)}`;

  const autoSlot = document.getElementById("mem-auto-slot");
  if (autoSlot) {
    autoSlot.innerHTML =
      state.manualRamGb !== null
        ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-reset-manual-ram">${tr(`Вернуть авто (${formatGb(calc.recommendedGb)})`, `Reset to auto (${formatGb(calc.recommendedGb)})`)}</button>`
        : `<span class="md-badge md-badge--primary">${tr("Подобрано автоматически", "Auto-selected")}</span>`;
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
    copyText(profile.args, tr(`Скопированы аргументы: ${profile.name}`, `Copied flags: ${profile.name}`));
  } else if (action === "copy-markdown") {
    copyText(buildMarkdownSummary(calc, jvmProfiles), tr("Сводка Markdown скопирована", "Markdown summary copied"));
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
        copyText(profile.args, tr(`Скопированы аргументы: ${profile.name}`, `Copied flags: ${profile.name}`));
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
      showSnackbar(tr("Список текстурпаков очищен", "Resource packs cleared"));
      return;
    }

    if (event.target.closest("#btn-clear-shaders")) {
      state.selectedShaderIds = [];
      state.shadersEnabled = false;
      runtime.exportReport = null;
      render();
      showSnackbar(tr("Список шейдеров очищен", "Shaders cleared"));
      return;
    }

    if (event.target.closest("#btn-add-emf-etf")) {
      state.selectedModIds = [...new Set([...state.selectedModIds, "stub-emf", "stub-etf"])];
      render();
      showSnackbar(tr("Добавлены EMF и ETF для Fresh Animations", "Added EMF and ETF for Fresh Animations"));
      return;
    }

    if (event.target.closest("#btn-add-iris")) {
      state.selectedModIds = [...new Set([...state.selectedModIds, "stub-iris"])];
      render();
      showSnackbar(tr("Добавлен мод Iris Shaders", "Added Iris Shaders"));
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
          ? tr("Список очищен. Fabric API оставлен, он обязателен", "Cleared. Fabric API kept because it is required")
          : tr("Список выбранных модов очищен", "Selected mods cleared")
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
      showSnackbar(tr("Добавлены базовые моды оптимизации и удобства", "Added essential optimization and QoL mods"));
      return;
    }

    if (event.target.closest("#btn-reset-manual-ram")) {
      state.manualRamGb = null;
      render();
      showSnackbar(tr("Включён автоподбор памяти", "Auto RAM selection enabled"));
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
  document.getElementById("rail-theme-btn").addEventListener("click", toggleTheme);
  document.getElementById("topbar-reset-btn").addEventListener("click", (e) => openResetDialog(e.currentTarget));

  document.getElementById("reset-cancel-btn").addEventListener("click", closeResetDialog);
  document.getElementById("reset-confirm-btn").addEventListener("click", () => {
    state = createDefaultState();
    runtime.exportReport = null;
    closeResetDialog();
    render();
    showSnackbar(tr("Сборка сброшена к настройкам по умолчанию", "Modpack reset to defaults"));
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

  // Follow OS theme changes live when user has not overridden the theme manually
  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = (e) => {
      if (!hasManualThemeOverride()) {
        currentTheme = e.matches ? "dark" : "light";
        applyTheme(currentTheme, false);
      }
    };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onSchemeChange);
    else if (typeof mq.addListener === "function") mq.addListener(onSchemeChange);
  }
}

hydrateStaticIcons();
localizeStaticShell();
applyTheme(currentTheme, false);
bindEvents();
render();
runLiveSync();
