// Application state, 5-step wizard navigation, localStorage persistence, and exports.

import { icon } from "./icons.js";
import { DEFAULT_MOD_IDS, SYSTEM_RAM_OPTIONS, MOD_STUBS, JAVA_VERSIONS } from "./data.js";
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
  STEPS,
  renderStepper,
  renderNameView,
  renderPlatformView,
  renderModsView,
  renderMemoryView,
  renderJavaResultView
} from "./ui.js";

const STORAGE_KEY = "mc_pack_builder_v4";
const THEME_KEY = "mc_pack_builder_theme";
const VALID_VIEWS = new Set(STEPS.map((s) => s.id));
const VALID_CATEGORIES = new Set(["optimization", "qol", "visual"]);

const LEGACY_VIEW_MAP = {
  general: "name",
  runtime: "memory",
  summary: "java"
};

function createDefaultState() {
  return {
    activeView: "name",
    visitedSteps: ["name"],
    packName: "Vanilla Clean",
    packAuthor: "",
    packDescription: "Лёгкая сборка для оптимизации, удобства и аккуратного визуала.",
    versionId: "1.21.1",
    loaderId: "fabric",
    selectedModIds: [...DEFAULT_MOD_IDS],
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
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("mc_pack_builder_v3");
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const merged = { ...createDefaultState(), ...parsed };
    if (LEGACY_VIEW_MAP[merged.activeView]) {
      merged.activeView = LEGACY_VIEW_MAP[merged.activeView];
    }
    if (!VALID_VIEWS.has(merged.activeView)) merged.activeView = "name";
    if (!Array.isArray(merged.visitedSteps)) merged.visitedSteps = [merged.activeView];
    const validModIds = new Set(MOD_STUBS.map((m) => m.id));
    merged.selectedModIds = Array.isArray(merged.selectedModIds)
      ? merged.selectedModIds.filter((id) => validModIds.has(id))
      : [];
    merged.modCategories = Array.isArray(merged.modCategories)
      ? merged.modCategories.filter((c) => VALID_CATEGORIES.has(c))
      : [];
    if (!SYSTEM_RAM_OPTIONS.includes(merged.totalRamGb)) merged.totalRamGb = 16;
    if (!isLoaderSupported(merged.versionId, merged.loaderId)) {
      merged.loaderId = getVersionInfo(merged.versionId).loaders[0];
    }
    if (merged.selectedJavaVersion !== null && !JAVA_VERSIONS.includes(merged.selectedJavaVersion)) {
      merged.selectedJavaVersion = null;
    }
    merged.selectedModIds = enforceRequiredMods(merged.selectedModIds, merged.versionId, merged.loaderId);
    return merged;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted environments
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
  }, 2800);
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

function getComputed() {
  state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId);
  const calc = calculateRamRecommendation({
    versionId: state.versionId,
    loaderId: state.loaderId,
    selectedModIds: state.selectedModIds,
    totalRamGb: state.totalRamGb,
    shadersEnabled: state.shadersEnabled,
    hdTexturesEnabled: state.hdTexturesEnabled,
    localServerEnabled: state.localServerEnabled,
    manualRamGb: state.manualRamGb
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
    `## Выбранные моды-заглушки (${calc.compatibleMods.length})`,
    ...(calc.compatibleMods.length ? calc.compatibleMods.map((m) => `- ${m.name}`) : ["- Нет выбранных модов"]),
    "",
    `## Аргументы Java (${profile.name})`,
    "```text",
    profile.args,
    "```"
  ];
  return lines.filter((line) => line !== null).join("\n");
}

function exportDraftJson(calc, jvmProfiles) {
  const activeJava = state.selectedJavaVersion || calc.version.java;
  const profile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];
  const payload = {
    format: "mc-pack-builder-draft",
    schemaVersion: 2,
    isStubCatalog: true,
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
    modsStub: calc.compatibleMods.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      ramImpactMb: m.ramImpactMb
    }))
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug =
    (state.packName || "modpack")
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, "-")
      .replace(/^-|-$/g, "") || "modpack";
  a.href = url;
  a.download = `${slug}-draft.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showSnackbar("JSON-черновик сохранён");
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
    memory: document.getElementById("view-memory"),
    java: document.getElementById("view-java")
  };

  Object.entries(views).forEach(([key, section]) => {
    section.hidden = key !== state.activeView;
  });

  if (state.activeView === "name") {
    views.name.innerHTML = renderNameView(state);
  } else if (state.activeView === "platform") {
    views.platform.innerHTML = renderPlatformView(state, calc);
  } else if (state.activeView === "mods") {
    views.mods.innerHTML = renderModsView(state, calc);
  } else if (state.activeView === "memory") {
    views.memory.innerHTML = renderMemoryView(state, calc);
  } else if (state.activeView === "java") {
    views.java.innerHTML = renderJavaResultView(state, calc, jvmProfiles);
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
      if (!isLoaderSupported(nextVersion, state.loaderId)) {
        state.loaderId = getVersionInfo(nextVersion).loaders[0];
      }
      state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId);
      render();
      return;
    }

    const loaderBtn = event.target.closest("[data-loader]");
    if (loaderBtn && !loaderBtn.disabled) {
      state.loaderId = loaderBtn.getAttribute("data-loader");
      state.selectedModIds = enforceRequiredMods(state.selectedModIds, state.versionId, state.loaderId);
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
      const mod = MOD_STUBS.find((m) => m.id === modId);
      if (mod && isModRequired(mod, state.versionId, state.loaderId)) return;
      if (state.selectedModIds.includes(modId)) {
        state.selectedModIds = state.selectedModIds.filter((id) => id !== modId);
      } else {
        state.selectedModIds = [...state.selectedModIds, modId];
      }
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
      render({ id: "input-mod-search", start: 0, end: 0 });
      return;
    }

    if (event.target.closest("#btn-clear-mod-filters")) {
      state.modSearch = "";
      state.modCategories = [];
      state.onlySelected = false;
      render();
      return;
    }

    if (event.target.closest("#btn-clear-mods")) {
      state.selectedModIds = enforceRequiredMods([], state.versionId, state.loaderId);
      render();
      showSnackbar(
        state.loaderId === "fabric"
          ? "Список очищен. Fabric API оставлен, он обязателен"
          : "Список выбранных модов очищен"
      );
      return;
    }

    if (event.target.closest("#btn-select-recommended")) {
      const compatibleAdditions = MOD_STUBS.filter(
        (m) => DEFAULT_MOD_IDS.includes(m.id) && isModCompatible(m, state.versionId, state.loaderId)
      ).map((m) => m.id);
      const foamfix = MOD_STUBS.find((m) => m.id === "stub-foamfix" && isModCompatible(m, state.versionId, state.loaderId));
      if (foamfix) compatibleAdditions.push(foamfix.id);
      state.selectedModIds = [...new Set([...state.selectedModIds, ...compatibleAdditions])];
      render();
      showSnackbar("Добавлены базовые моды оптимизации и удобства");
      return;
    }

    if (event.target.closest("#btn-prune-incompatible")) {
      const { calc } = getComputed();
      state.selectedModIds = calc.compatibleMods.map((m) => m.id);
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

    if (target.id === "input-mod-search") {
      const start = target.selectionStart;
      const end = target.selectionEnd;
      state.modSearch = target.value;
      render({ id: "input-mod-search", start, end });
      return;
    }

    if (target.id === "slider-total-ram") {
      const idx = Number(target.value);
      state.totalRamGb = SYSTEM_RAM_OPTIONS[idx] || 16;
      if (state.manualRamGb !== null && state.manualRamGb > state.totalRamGb - 1) {
        state.manualRamGb = Math.max(1.5, state.totalRamGb - 1);
      }
      render({ id: "slider-total-ram" });
      return;
    }

    if (target.id === "slider-manual-ram") {
      state.manualRamGb = Number(target.value);
      render({ id: "slider-manual-ram" });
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
