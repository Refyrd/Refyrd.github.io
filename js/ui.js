/* Rendering helpers for the friendly 5-step Material Design 3 wizard. */

import { icon } from "./icons.js";
import { MC_VERSIONS, LOADERS, MOD_CATEGORIES, MOD_STUBS, PRESETS, SYSTEM_RAM_OPTIONS } from "./data.js";
import { isLoaderSupported, isModCompatible, formatGb } from "./calculator.js";

export const STEPS = [
  { id: "name", short: "Название", title: "Как назовём сборку?" },
  { id: "platform", short: "Версия", title: "Версия и ядро" },
  { id: "mods", short: "Моды", title: "Выбор модов" },
  { id: "memory", short: "Память", title: "Память ПК" },
  { id: "java", short: "Java и итог", title: "Готово!" }
];

const QUICK_NAME_IDEAS = ["Моя сборка", "Vanilla+", "FPS Boost", "Выживание с друзьями"];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getCategoryName(categoryId) {
  return MOD_CATEGORIES.find((c) => c.id === categoryId)?.name || categoryId;
}

function formatFriendlyRamImpact(mb) {
  if (mb < 0) return { label: `Экономит ${Math.abs(mb)} МБ`, tone: "primary" };
  if (mb <= 90) return { label: `Лёгкий · ~${mb} МБ`, tone: "neutral" };
  return { label: `Средний · ~${mb} МБ`, tone: "secondary" };
}

function stepFooter({ prev, next, stepNumber, nextLabel = "Далее", nextPrimary = true }) {
  return `
    <div class="step-nav">
      ${
        prev
          ? `<button type="button" class="md-btn md-btn--outlined md-state" data-nav="${prev}">
              ${icon("arrowBack", "md-icon--sm")}
              <span>Назад</span>
            </button>`
          : `<span></span>`
      }
      <span class="step-nav__info">Этап ${stepNumber} из ${STEPS.length}</span>
      ${
        next
          ? `<button type="button" class="md-btn ${nextPrimary ? "md-btn--filled" : "md-btn--tonal"} md-state" data-nav="${next}">
              <span>${escapeHtml(nextLabel)}</span>
              ${icon("arrowForward", "md-icon--sm")}
            </button>`
          : `<button type="button" class="md-btn md-btn--filled md-state" data-action="copy-active-jvm">
              ${icon("copy", "md-icon--sm")}
              <span>Скопировать аргументы</span>
            </button>`
      }
    </div>
  `;
}

export function renderStepper(activeView, visitedSteps = []) {
  const activeIndex = Math.max(0, STEPS.findIndex((s) => s.id === activeView));
  const progressPct = ((activeIndex + 1) / STEPS.length) * 100;

  const buttons = STEPS.map((step, index) => {
    const isActive = index === activeIndex;
    const isDone = !isActive && (index < activeIndex || visitedSteps.includes(step.id));
    const cls = isActive ? "stepper-step--active" : isDone ? "stepper-step--done" : "";
    return `
      <button
        type="button"
        class="stepper-step md-state ${cls}"
        data-nav="${step.id}"
        ${isActive ? 'aria-current="step"' : ""}
        title="Этап ${index + 1}: ${escapeHtml(step.short)}"
      >
        <span class="stepper-step__num">${isDone ? icon("check", "md-icon--sm") : index + 1}</span>
        <span class="stepper-step__label">${escapeHtml(step.short)}</span>
      </button>
    `;
  }).join("");

  return `
    <div class="stepper-meta">
      <span class="md-label-large" style="color: var(--md-sys-color-primary);">Этап ${activeIndex + 1} из ${STEPS.length}</span>
      <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Можно переключаться на любой шаг</span>
    </div>
    <div class="stepper-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${activeIndex + 1}">
      <div class="stepper-progress__bar" style="width: ${progressPct}%;"></div>
    </div>
    <div class="stepper-row">${buttons}</div>
  `;
}

/* STEP 1: Name & Quick Start */
export function renderNameView(state) {
  const ideaChips = QUICK_NAME_IDEAS.map(
    (idea) => `
      <button type="button" class="md-chip md-chip--pill md-state ${state.packName === idea ? "md-chip--selected" : ""}" data-quick-name="${escapeHtml(idea)}">
        ${escapeHtml(idea)}
      </button>
    `
  ).join("");

  const presetCards = PRESETS.map((preset) => {
    const active = state.activePresetId === preset.id;
    return `
      <button type="button" class="preset-card md-state ${active ? "preset-card--active" : ""}" data-preset="${preset.id}">
        <div class="preset-card__title">
          ${icon(preset.icon, "md-icon--sm")}
          <span>${escapeHtml(preset.name)}</span>
        </div>
        <p class="preset-card__desc">${escapeHtml(preset.desc)}</p>
        <div class="row-wrap" style="margin-top: auto;">
          <span class="md-badge md-badge--outline">${escapeHtml(preset.version)}</span>
          <span class="md-badge md-badge--outline">${escapeHtml(preset.loader)}</span>
          <span class="md-badge md-badge--neutral">${preset.mods.length} модов</span>
        </div>
      </button>
    `;
  }).join("");

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-medium" id="heading-name">1. Как назовём сборку?</h2>
        <p class="md-body-large">Пройдём 5 простых шагов. В конце вы получите расчёт памяти и подходящие аргументы Java.</p>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="md-field" style="--field-bg: var(--md-sys-color-surface-container-low);">
        <div class="md-field__box">
          <input
            type="text"
            id="input-pack-name"
            class="md-field__input"
            maxlength="60"
            placeholder=" "
            value="${escapeHtml(state.packName)}"
          />
          <label for="input-pack-name" class="md-field__label">Название сборки</label>
        </div>
        <div class="md-field__support">
          <span>Любое понятное название, его можно поменять позже</span>
          <span id="pack-name-counter">${state.packName.length}/60</span>
        </div>
      </div>

      <div class="stack-sm">
        <span class="md-label-medium" style="color: var(--md-sys-color-on-surface-variant);">Быстрые варианты:</span>
        <div class="md-chip-group">${ideaChips}</div>
      </div>

      <details class="md-details">
        <summary>
          <span>Добавить автора или описание (необязательно)</span>
          <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
        </summary>
        <div class="md-details__body">
          <div class="md-field" style="--field-bg: var(--md-sys-color-surface-container);">
            <div class="md-field__box">
              <input
                type="text"
                id="input-pack-author"
                class="md-field__input"
                maxlength="40"
                placeholder=" "
                value="${escapeHtml(state.packAuthor)}"
              />
              <label for="input-pack-author" class="md-field__label">Автор</label>
            </div>
          </div>

          <div class="md-field" style="--field-bg: var(--md-sys-color-surface-container);">
            <div class="md-field__box">
              <textarea
                id="input-pack-desc"
                class="md-field__textarea"
                maxlength="240"
                placeholder=" "
              >${escapeHtml(state.packDescription)}</textarea>
              <label for="input-pack-desc" class="md-field__label md-field__label--textarea">Короткое описание</label>
            </div>
          </div>
        </div>
      </details>
    </div>

    <div class="md-card stack-md">
      <div>
        <h3 class="md-title-medium" style="margin: 0;">Или начните с готового шаблона</h3>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
          Шаблон сам заполнит версию, ядро и подходящий набор модов-заглушек. Его можно спокойно менять дальше.
        </p>
      </div>
      <div class="preset-grid">${presetCards}</div>
    </div>

    <div class="md-banner md-banner--info">
      ${icon("info")}
      <span>Сейчас сайт работает как оболочка с заглушками вместо модов, без подключения к API и без рекламы.</span>
    </div>

    ${stepFooter({ prev: null, next: "platform", stepNumber: 1, nextLabel: "Дальше: версия и ядро" })}
  `;
}

/* STEP 2: Minecraft Version & Loader */
export function renderPlatformView(state, calc) {
  const versionCards = MC_VERSIONS.map((ver) => {
    const selected = state.versionId === ver.id;
    return `
      <button type="button" class="version-card md-state ${selected ? "version-card--selected" : ""}" data-version="${ver.id}" aria-pressed="${selected}">
        <span class="version-card__number">${escapeHtml(ver.label)}</span>
        <span class="version-card__meta">Java ${ver.java} · ${escapeHtml(ver.group)}</span>
      </button>
    `;
  }).join("");

  const loaderCards = LOADERS.map((loader) => {
    const supported = isLoaderSupported(state.versionId, loader.id);
    const selected = state.loaderId === loader.id;
    return `
      <button
        type="button"
        class="loader-card md-state ${selected ? "loader-card--selected" : ""}"
        data-loader="${loader.id}"
        aria-pressed="${selected}"
        ${supported ? "" : "disabled"}
      >
        <div class="loader-card__top">
          <span class="loader-card__name">${escapeHtml(loader.name)}</span>
          ${
            !supported
              ? `<span class="md-badge md-badge--error">Нет для ${escapeHtml(state.versionId)}</span>`
              : selected
                ? `<span class="md-badge md-badge--primary">${icon("check", "md-icon--sm")} Выбрано</span>`
                : `<span class="md-badge md-badge--neutral">~${loader.overheadMb} МБ</span>`
          }
        </div>
        <p class="loader-card__desc">${escapeHtml(loader.note)}</p>
      </button>
    `;
  }).join("");

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-medium" id="heading-platform">2. Версия Minecraft и ядро</h2>
        <p class="md-body-large">Выберите, на какой версии игры и с каким загрузчиком будет работать сборка.</p>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <div>
          <h3 class="md-title-medium" style="margin: 0;">Версия игры</h3>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">Под выбранную версию мы автоматически подберём нужную Java</p>
        </div>
        <span class="md-badge md-badge--primary">Выбрано: ${escapeHtml(calc.version.label)} · Java ${calc.version.java}</span>
      </div>
      <div class="version-grid">${versionCards}</div>
    </div>

    <div class="md-card stack-md">
      <div>
        <h3 class="md-title-medium" style="margin: 0;">Ядро (загрузчик модов)</h3>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
          Если не уверены: берите <strong>Fabric</strong> для высокого FPS и лёгких модов или <strong>NeoForge / Forge</strong> для крупных сборок.
        </p>
      </div>
      <div class="loader-grid">${loaderCards}</div>
    </div>

    ${stepFooter({ prev: "name", next: "mods", stepNumber: 2, nextLabel: "Дальше: выбор модов" })}
  `;
}

/* STEP 3: Mods (Stubs, multi-category select, icons beside names) */
export function renderModsView(state, calc) {
  const query = state.modSearch.trim().toLowerCase();
  const activeCategories = Array.isArray(state.modCategories) ? state.modCategories : [];

  const categoryCounts = {};
  for (const cat of MOD_CATEGORIES) {
    categoryCounts[cat.id] = MOD_STUBS.filter(
      (m) => m.category === cat.id && (!state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId))
    ).length;
  }

  const allCount = MOD_STUBS.filter((m) => !state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId)).length;
  const allSelected = activeCategories.length === 0;

  const categoryChips = [
    `<button type="button" class="md-chip md-state ${allSelected ? "md-chip--selected" : ""}" data-category="all" aria-pressed="${allSelected}">
      ${allSelected ? icon("check", "md-icon--sm") : ""}
      <span>Все</span>
      <span class="md-chip__count">${allCount}</span>
    </button>`,
    ...MOD_CATEGORIES.map((cat) => {
      const selected = activeCategories.includes(cat.id);
      return `
        <button type="button" class="md-chip md-state ${selected ? "md-chip--selected" : ""}" data-category="${cat.id}" aria-pressed="${selected}">
          ${selected ? icon("check", "md-icon--sm") : ""}
          <span>${escapeHtml(cat.name)}</span>
          <span class="md-chip__count">${categoryCounts[cat.id]}</span>
        </button>
      `;
    })
  ].join("");

  const filteredMods = MOD_STUBS.filter((mod) => {
    if (activeCategories.length > 0 && !activeCategories.includes(mod.category)) return false;
    if (state.onlyCompatible && !isModCompatible(mod, state.versionId, state.loaderId)) return false;
    if (state.onlySelected && !state.selectedModIds.includes(mod.id)) return false;
    if (query) {
      const haystack = `${mod.name} ${mod.summary} ${getCategoryName(mod.category)}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const incompatibleSelected = calc.incompatibleMods.length;

  const modsGrid = filteredMods.length
    ? `<div class="mod-grid">${filteredMods
        .map((mod) => {
          const selected = state.selectedModIds.includes(mod.id);
          const compatible = isModCompatible(mod, state.versionId, state.loaderId);
          const ramInfo = formatFriendlyRamImpact(mod.ramImpactMb);
          return `
            <button
              type="button"
              class="mod-card md-state ${selected ? "mod-card--selected" : ""} ${compatible ? "" : "mod-card--incompatible"}"
              data-toggle-mod="${mod.id}"
              aria-pressed="${selected}"
            >
              <div>
                <div class="mod-card__top">
                  <div class="mod-card__head">
                    <span class="mod-card__icon">${icon(mod.icon || "extension")}</span>
                    <div style="min-width: 0;">
                      <h3 class="mod-card__title">${escapeHtml(mod.name)}</h3>
                      <div class="row-wrap" style="margin-top: 4px; gap: 6px;">
                        <span class="md-badge md-badge--outline">${escapeHtml(getCategoryName(mod.category))}</span>
                        <span class="md-badge md-badge--neutral">${escapeHtml(mod.side)}</span>
                      </div>
                    </div>
                  </div>
                  <span class="mod-card__check" aria-hidden="true">${icon("check", "md-icon--sm")}</span>
                </div>
                <p class="mod-card__desc">${escapeHtml(mod.summary)}</p>
              </div>
              <div class="mod-card__meta">
                <span class="md-badge md-badge--${ramInfo.tone}">${escapeHtml(ramInfo.label)}</span>
                ${compatible ? "" : `<span class="md-badge md-badge--error">Не подходит под ${escapeHtml(state.versionId)} / ${escapeHtml(calc.loader.name)}</span>`}
              </div>
            </button>
          `;
        })
        .join("")}</div>`
    : `
      <div class="md-empty">
        ${icon("search", "md-icon--lg")}
        <div class="md-title-medium">Ничего не нашлось</div>
        <p class="md-body-small" style="margin: 0;">Попробуйте другое слово или сбросьте фильтры.</p>
        <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-clear-mod-filters" style="margin-top: 8px;">Показать все</button>
      </div>
    `;

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-medium" id="heading-mods">3. Какие моды добавить?</h2>
        <p class="md-body-large">Только лёгкие клиентские и оптимизационные заглушки, без читов и тяжёлого контента. Можно выбрать сразу несколько категорий.</p>
      </div>
      <span class="md-badge md-badge--secondary">Выбрано: ${calc.compatibleMods.length}</span>
    </div>

    ${
      incompatibleSelected > 0
        ? `
          <div class="md-banner md-banner--warning">
            ${icon("warning")}
            <div class="row-between" style="flex: 1;">
              <span>Есть ${incompatibleSelected} модов от другой версии или ядра. Они не учитываются в расчёте.</span>
              <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-prune-incompatible">Убрать лишние</button>
            </div>
          </div>
        `
        : ""
    }

    <div class="md-card stack-md">
      <div class="mods-toolbar">
        <div class="md-search">
          <span class="md-search__icon">${icon("search")}</span>
          <input
            type="search"
            id="input-mod-search"
            class="md-search__input"
            placeholder="Найти мод по названию или задаче..."
            value="${escapeHtml(state.modSearch)}"
          />
          ${
            state.modSearch
              ? `<button type="button" class="md-icon-btn md-search__clear md-state" id="btn-clear-search" aria-label="Очистить поиск">${icon("close", "md-icon--sm")}</button>`
              : ""
          }
        </div>

        <button type="button" class="md-chip md-chip--pill md-state ${state.onlyCompatible ? "md-chip--selected" : ""}" id="toggle-compatible" aria-pressed="${state.onlyCompatible}">
          ${state.onlyCompatible ? icon("check", "md-icon--sm") : ""}
          <span>Только подходящие</span>
        </button>

        <button type="button" class="md-chip md-chip--pill md-state ${state.onlySelected ? "md-chip--selected" : ""}" id="toggle-selected" aria-pressed="${state.onlySelected}">
          ${state.onlySelected ? icon("check", "md-icon--sm") : ""}
          <span>Выбранные</span>
        </button>
      </div>

      <div class="stack-sm">
        <span class="md-label-small" style="color: var(--md-sys-color-on-surface-variant);">Категории (можно выбрать несколько):</span>
        <div class="md-chip-group" role="group" aria-label="Категории модов">
          ${categoryChips}
        </div>
      </div>

      <div class="row-between">
        <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">
          Показано: ${filteredMods.length}
        </span>
        <div class="row-wrap">
          <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-select-recommended">Добавить рекомендуемые</button>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-clear-mods">Очистить</button>
        </div>
      </div>

      ${modsGrid}
    </div>

    ${stepFooter({ prev: "platform", next: "memory", stepNumber: 3, nextLabel: "Дальше: память ПК" })}
  `;
}

/* STEP 4: System RAM & Allocation */
export function renderMemoryView(state, calc) {
  const ramIdx = Math.max(0, SYSTEM_RAM_OPTIONS.indexOf(state.totalRamGb));
  const sliderFill = (ramIdx / (SYSTEM_RAM_OPTIONS.length - 1)) * 100;

  const quickRamChips = [4, 8, 16, 32, 64]
    .map((gb) => {
      const selected = state.totalRamGb === gb;
      return `
        <button type="button" class="md-chip md-chip--pill md-state ${selected ? "md-chip--selected" : ""}" data-total-ram="${gb}" aria-pressed="${selected}">
          ${gb} ГБ
        </button>
      `;
    })
    .join("");

  const mcPct = Math.min(100, (calc.activeRamGb / state.totalRamGb) * 100);
  const reserveTargetPct = Math.min(100 - mcPct, (calc.reserveGb / state.totalRamGb) * 100);
  const freePct = Math.max(0, 100 - mcPct - reserveTargetPct);
  const isOverBudget = calc.activeRamGb > state.totalRamGb - 1;

  const manualMax = Math.max(2, state.totalRamGb - 1);
  const manualVal = state.manualRamGb !== null ? state.manualRamGb : calc.recommendedGb;
  const manualPct = ((Math.min(manualMax, Math.max(1.5, manualVal)) - 1.5) / Math.max(0.5, manualMax - 1.5)) * 100;

  const bannerTone =
    calc.status === "error"
      ? "md-banner--error"
      : calc.status === "warning"
        ? "md-banner--warning"
        : calc.status === "info"
          ? "md-banner--info"
          : "md-banner--success";

  const bannerIcon = calc.status === "error" || calc.status === "warning" ? "warning" : "info";

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-medium" id="heading-memory">4. Сколько оперативной памяти у вашего ПК?</h2>
        <p class="md-body-large">Мы оставим запас для Windows и программ, а остальное безопасно выделим под Minecraft.</p>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <span class="md-title-medium">Оперативная память (ОЗУ)</span>
        <span class="md-headline-small" style="color: var(--md-sys-color-primary);">${state.totalRamGb} ГБ</span>
      </div>

      <div class="md-slider-wrap">
        <input
          type="range"
          id="slider-total-ram"
          class="md-slider"
          min="0"
          max="${SYSTEM_RAM_OPTIONS.length - 1}"
          step="1"
          value="${ramIdx}"
          aria-label="Общий объём оперативной памяти ПК"
          style="--slider-fill: ${sliderFill}%;"
        />
        <div class="row-between">
          <div class="md-chip-group">${quickRamChips}</div>
        </div>
      </div>

      <details class="md-details">
        <summary>
          <span class="row-wrap" style="gap: 8px;">${icon("help", "md-icon--sm")} Где посмотреть, сколько у меня памяти?</span>
          <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
        </summary>
        <div class="md-details__body">
          <span>На Windows 11 нажмите <strong>Ctrl + Shift + Esc</strong> → вкладка <strong>Производительность</strong> → раздел <strong>Память</strong>. В правом верхнем углу указан общий объём (например, 16,0 ГБ).</span>
        </div>
      </details>

      <div class="stack-sm">
        <span class="md-title-small">Планируете что-нибудь ещё?</span>
        <div class="grid-2">
          <label class="md-switch-row">
            <span class="md-switch-row__meta">
              <span class="md-title-small">Шейдеры</span>
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~1 ГБ</span>
            </span>
            <span class="md-switch">
              <input type="checkbox" id="switch-shaders" ${state.shadersEnabled ? "checked" : ""} />
              <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
            </span>
          </label>

          <label class="md-switch-row">
            <span class="md-switch-row__meta">
              <span class="md-title-small">Текстуры HD</span>
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~0,75 ГБ</span>
            </span>
            <span class="md-switch">
              <input type="checkbox" id="switch-hd" ${state.hdTexturesEnabled ? "checked" : ""} />
              <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
            </span>
          </label>
        </div>

        <label class="md-switch-row">
          <span class="md-switch-row__meta">
            <span class="md-title-small">Открыть мир для друзей / локальный сервер</span>
            <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~1,25 ГБ для игроков</span>
          </span>
          <span class="md-switch">
            <input type="checkbox" id="switch-server" ${state.localServerEnabled ? "checked" : ""} />
            <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
          </span>
        </label>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <h3 class="md-title-medium" style="margin: 0;">Наш совет для вашей сборки</h3>
        ${
          state.manualRamGb !== null
            ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-reset-manual-ram">Вернуть авто (${formatGb(calc.recommendedGb)})</button>`
            : `<span class="md-badge md-badge--primary">Подобрано автоматически</span>`
        }
      </div>

      <div class="stat-grid">
        <div class="stat-tile stat-tile--highlight">
          <span class="stat-tile__label">Выделить Minecraft</span>
          <span class="stat-tile__value">${formatGb(calc.activeRamGb)}</span>
          <span class="stat-tile__hint">${state.manualRamGb !== null ? "Вы выбрали вручную" : `В настройках: -Xmx${Math.round(calc.activeRamGb * 1024)}M`}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Останется системе</span>
          <span class="stat-tile__value">${formatGb(calc.remainingForOsGb)}</span>
          <span class="stat-tile__hint">Нужный запас: ${formatGb(calc.reserveGb)}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Нужная версия Java</span>
          <span class="stat-tile__value">Java ${calc.version.java}</span>
          <span class="stat-tile__hint">Для ${escapeHtml(calc.version.label)}</span>
        </div>
      </div>

      <div class="stack-sm">
        <div class="ram-bar" role="img" aria-label="Распределение ${state.totalRamGb} ГБ оперативной памяти">
          <div class="ram-bar__seg ${isOverBudget ? "ram-bar__seg--over" : "ram-bar__seg--mc"}" style="width: ${mcPct.toFixed(1)}%;"></div>
          <div class="ram-bar__seg ram-bar__seg--os" style="width: ${reserveTargetPct.toFixed(1)}%;"></div>
          <div class="ram-bar__seg ram-bar__seg--free" style="width: ${freePct.toFixed(1)}%;"></div>
        </div>
        <div class="ram-legend">
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: ${isOverBudget ? "var(--md-sys-color-error)" : "var(--md-sys-color-primary)"};"></span>
            Minecraft: ${formatGb(calc.activeRamGb)}
          </span>
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: var(--md-sys-color-tertiary);"></span>
            Запас Windows: ${formatGb(calc.reserveGb)}
          </span>
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: var(--md-sys-color-secondary-container);"></span>
            Свободно
          </span>
        </div>
      </div>

      <div class="md-banner ${bannerTone}">
        ${icon(bannerIcon)}
        <div>
          <strong>${escapeHtml(calc.statusTitle)}.</strong> ${escapeHtml(calc.statusMessage)}
        </div>
      </div>

      <details class="md-details" ${state.manualRamGb !== null ? "open" : ""}>
        <summary>
          <span>Хочу указать выделение памяти вручную</span>
          <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
        </summary>
        <div class="md-details__body">
          <div class="md-slider-wrap">
            <div class="row-between">
              <label for="slider-manual-ram" class="md-label-medium">Сколько выделить (-Xmx)</label>
              <span class="md-label-large">${formatGb(calc.activeRamGb)}</span>
            </div>
            <input
              type="range"
              id="slider-manual-ram"
              class="md-slider"
              min="1.5"
              max="${manualMax}"
              step="0.5"
              value="${Math.min(manualMax, Math.max(1.5, manualVal))}"
              style="--slider-fill: ${manualPct}%;"
            />
          </div>
        </div>
      </details>
    </div>

    ${stepFooter({ prev: "mods", next: "java", stepNumber: 4, nextLabel: "Дальше: аргументы Java" })}
  `;
}

/* STEP 5: Best Java Arguments & Summary */
export function renderJavaResultView(state, calc, jvmProfiles) {
  const activeProfile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];

  const profileCards = jvmProfiles
    .map((profile) => {
      const active = state.selectedJvmProfileId === profile.id;
      return `
        <article class="jvm-card ${active ? "jvm-card--active" : ""}">
          <div class="jvm-card__header">
            <div>
              <div class="row-wrap" style="gap: 8px;">
                <h3 class="jvm-card__title">${escapeHtml(profile.name)}</h3>
                <span class="md-badge md-badge--${profile.badgeTone}">${escapeHtml(profile.badge)}</span>
                <span class="md-badge md-badge--outline">${escapeHtml(profile.javaTag)}</span>
              </div>
              <p class="jvm-card__summary">${escapeHtml(profile.summary)}</p>
            </div>
            <div class="row-wrap">
              <button
                type="button"
                class="md-btn ${active ? "md-btn--tonal" : "md-btn--outlined"} md-btn--sm md-state"
                data-select-jvm="${profile.id}"
              >
                ${active ? icon("check", "md-icon--sm") : ""}
                <span>${active ? "Выбран" : "Выбрать"}</span>
              </button>
              <button
                type="button"
                class="md-btn md-btn--filled md-btn--sm md-state"
                data-copy-jvm="${profile.id}"
              >
                ${icon("copy", "md-icon--sm")}
                <span>Копировать</span>
              </button>
            </div>
          </div>

          <pre class="md-code-block" style="margin: 0;"><code>${escapeHtml(profile.args)}</code></pre>

          <ul class="jvm-card__notes">
            ${profile.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}
          </ul>
        </article>
      `;
    })
    .join("");

  const groupedMods = {};
  for (const mod of calc.compatibleMods) {
    if (!groupedMods[mod.category]) groupedMods[mod.category] = [];
    groupedMods[mod.category].push(mod);
  }

  const modsHtml = calc.compatibleMods.length
    ? Object.entries(groupedMods)
        .map(
          ([catId, items]) => `
            <div>
              <div class="summary-mod-group__title">${escapeHtml(getCategoryName(catId))} (${items.length})</div>
              <div class="md-chip-group" style="margin-top: 6px;">
                ${items
                  .map(
                    (m) => `
                      <span class="mod-chip-item">
                        ${icon(m.icon || "extension", "md-icon--sm")}
                        <span>${escapeHtml(m.name)}</span>
                      </span>
                    `
                  )
                  .join("")}
              </div>
            </div>
          `
        )
        .join("")
    : `<p class="md-body-small" style="margin: 0; color: var(--md-sys-color-on-surface-variant);">Моды не выбраны. Параметры рассчитаны для чистой версии игры.</p>`;

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-medium" id="heading-java">5. Готово! Ваши аргументы Java и итог</h2>
        <p class="md-body-large">Мы подобрали лучшие варианты аргументов именно под Minecraft ${escapeHtml(calc.version.label)} и ${formatGb(calc.activeRamGb)}.</p>
      </div>
    </div>

    <div class="result-hero">
      <div class="row-between">
        <div>
          <span class="md-label-medium" style="opacity: 0.85;">Сборка готова</span>
          <h3 class="md-headline-small" style="margin: 2px 0 0;">${escapeHtml(state.packName || "Без названия")}</h3>
        </div>
        <button type="button" class="md-btn md-btn--filled md-state" data-action="copy-active-jvm">
          ${icon("copy", "md-icon--sm")}
          <span>Копировать аргументы</span>
        </button>
      </div>

      <div class="result-hero__stats">
        <div class="result-pill">
          <span class="result-pill__label">Версия и ядро</span>
          <span class="result-pill__value">${escapeHtml(calc.version.label)} · ${escapeHtml(calc.loader.name)}</span>
        </div>
        <div class="result-pill">
          <span class="result-pill__label">Выделить RAM</span>
          <span class="result-pill__value">${formatGb(calc.activeRamGb)}</span>
        </div>
        <div class="result-pill">
          <span class="result-pill__label">Нужная Java</span>
          <span class="result-pill__value">Java ${calc.version.java}</span>
        </div>
        <div class="result-pill">
          <span class="result-pill__label">Модов выбрано</span>
          <span class="result-pill__value">${calc.compatibleMods.length} шт.</span>
        </div>
      </div>
    </div>

    <details class="md-details">
      <summary>
        <span class="row-wrap" style="gap: 8px;">${icon("help", "md-icon--sm")} Куда вставить эти аргументы?</span>
        <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
      </summary>
      <div class="md-details__body">
        <span>1. Откройте настройки вашей сборки в лаунчере (Prism Launcher, Modrinth App, ATLauncher или официальном лаунчере).</span>
        <span>2. Найдите поле <strong>Аргументы Java / JVM Arguments</strong> и вставьте скопированную строку вместо старых <code>-Xmx</code>.</span>
        <span>3. Убедитесь, что выбрана <strong>Java ${calc.version.java}</strong>. Тогда аргументы заработают без ошибок.</span>
      </div>
    </details>

    <div class="stack-md">
      <div>
        <h3 class="md-title-large" style="margin: 0;">Выберите подходящий профиль</h3>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
          Если не хотите разбираться, оставьте первый профиль (${escapeHtml(activeProfile.name)}).
        </p>
      </div>
      <div class="jvm-list">${profileCards}</div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <h3 class="md-title-medium" style="margin: 0;">Сохранить или поделиться</h3>
        <div class="row-wrap">
          <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" data-action="copy-markdown">
            ${icon("terminal", "md-icon--sm")}
            <span>Копировать описание (MD)</span>
          </button>
          <button type="button" class="md-btn md-btn--outlined md-btn--sm md-state" data-action="export-json">
            ${icon("download", "md-icon--sm")}
            <span>Скачать JSON</span>
          </button>
        </div>
      </div>

      <hr class="md-divider" />

      <div class="stack-sm">
        <div class="row-between">
          <span class="md-title-small">Состав сборки (${calc.compatibleMods.length})</span>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" data-nav="mods">Изменить моды</button>
        </div>
        ${modsHtml}
      </div>
    </div>

    ${stepFooter({ prev: "memory", next: null, stepNumber: 5 })}
  `;
}

export function renderSummarySheet(state, calc, jvmProfiles) {
  const activeProfile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];

  return `
    <div class="row-between">
      <h2 class="md-title-large" style="margin: 0;">Ваша сборка</h2>
      <span class="md-badge md-badge--primary">Черновик</span>
    </div>

    <div class="stack-sm">
      <button type="button" class="summary-link md-state" data-nav="name">
        <span class="summary-kv__label">1. Название</span>
        <span class="summary-kv__value">${escapeHtml(state.packName || "Без названия")}</span>
      </button>
      <button type="button" class="summary-link md-state" data-nav="platform">
        <span class="summary-kv__label">2. Версия и ядро</span>
        <span class="summary-kv__value">${escapeHtml(calc.version.label)} · ${escapeHtml(calc.loader.name)}</span>
      </button>
      <button type="button" class="summary-link md-state" data-nav="mods">
        <span class="summary-kv__label">3. Моды</span>
        <span class="summary-kv__value">${calc.compatibleMods.length} шт.</span>
      </button>
      <button type="button" class="summary-link md-state" data-nav="memory">
        <span class="summary-kv__label">4. Память (-Xmx)</span>
        <span class="summary-kv__value" style="color: var(--md-sys-color-primary);">${formatGb(calc.activeRamGb)} из ${state.totalRamGb} ГБ</span>
      </button>
      <button type="button" class="summary-link md-state" data-nav="java">
        <span class="summary-kv__label">5. Java</span>
        <span class="summary-kv__value">Java ${calc.version.java} · ${escapeHtml(activeProfile.name)}</span>
      </button>
    </div>

    <hr class="md-divider" />

    <div class="stack-sm">
      <button type="button" class="md-btn md-btn--filled md-btn--block md-state" data-action="copy-active-jvm">
        ${icon("copy", "md-icon--sm")}
        <span>Копировать аргументы Java</span>
      </button>
      <button type="button" class="md-btn md-btn--tonal md-btn--block md-state" data-action="copy-markdown">
        ${icon("terminal", "md-icon--sm")}
        <span>Копировать сводку (MD)</span>
      </button>
      <button type="button" class="md-btn md-btn--outlined md-btn--block md-state" data-action="export-json">
        ${icon("download", "md-icon--sm")}
        <span>Скачать JSON</span>
      </button>
    </div>

    <hr class="md-divider" />

    <p class="md-body-small" style="margin: 0; color: var(--md-sys-color-on-surface-variant);">
      Нажмите на любой пункт выше, чтобы сразу перейти к нужному этапу и изменить его.
    </p>
  `;
}
