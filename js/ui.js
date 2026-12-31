/* Rendering helpers for each Material Design 3 view and summary side sheet. */

import { icon } from "./icons.js";
import { MC_VERSIONS, LOADERS, MOD_CATEGORIES, MOD_STUBS, PRESETS, SYSTEM_RAM_OPTIONS } from "./data.js";
import { isLoaderSupported, isModCompatible, formatGb } from "./calculator.js";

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

function formatRamImpact(mb) {
  if (mb === 0) return "0 МБ";
  return mb > 0 ? `+${mb} МБ RAM` : `${mb} МБ RAM`;
}

export function renderGeneralView(state, calc) {
  const versionCards = MC_VERSIONS.map((ver) => {
    const selected = state.versionId === ver.id;
    return `
      <button type="button" class="version-card md-state ${selected ? "version-card--selected" : ""}" data-version="${ver.id}" aria-pressed="${selected}">
        <span class="version-card__number">${escapeHtml(ver.label)}</span>
        <span class="version-card__meta">Java ${ver.java} · ${escapeHtml(ver.group)}</span>
      </button>
    `;
  }).join("");

  const loaderButtons = LOADERS.map((loader) => {
    const supported = isLoaderSupported(state.versionId, loader.id);
    const selected = state.loaderId === loader.id;
    return `
      <button
        type="button"
        class="md-segmented__btn md-state ${selected ? "md-segmented__btn--selected" : ""}"
        data-loader="${loader.id}"
        aria-pressed="${selected}"
        ${supported ? "" : "disabled"}
        title="${supported ? escapeHtml(loader.note) : `Недоступно для Minecraft ${escapeHtml(state.versionId)}`}"
      >
        ${selected ? icon("check", "md-icon--sm") : ""}
        <span>${escapeHtml(loader.name)}</span>
      </button>
    `;
  }).join("");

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
        <h2 class="md-headline-small" id="heading-general">Параметры сборки</h2>
        <p class="md-body-medium">Задайте название, выберите версию Minecraft и ядро. Сейчас используются локальные заглушки без API.</p>
      </div>
    </div>

    <div class="md-banner md-banner--info">
      ${icon("info")}
      <span>
        Прототип оболочки: список модов временно представлен заглушками для проверки интерфейса, расчёта памяти и подбора флагов Java.
      </span>
    </div>

    <div class="md-card stack-md">
      <div>
        <h3 class="md-title-medium" style="margin: 0;">Основное</h3>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">Как будет называться ваш профиль сборки</p>
      </div>

      <div class="grid-2">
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
            <span>Например: Cozy Vanilla+ или FPS Boost</span>
            <span id="pack-name-counter">${state.packName.length}/60</span>
          </div>
        </div>

        <div class="md-field" style="--field-bg: var(--md-sys-color-surface-container-low);">
          <div class="md-field__box">
            <input
              type="text"
              id="input-pack-author"
              class="md-field__input"
              maxlength="40"
              placeholder=" "
              value="${escapeHtml(state.packAuthor)}"
            />
            <label for="input-pack-author" class="md-field__label">Автор (необязательно)</label>
          </div>
          <div class="md-field__support">
            <span>Сохранится при экспорте черновика JSON</span>
          </div>
        </div>
      </div>

      <div class="md-field" style="--field-bg: var(--md-sys-color-surface-container-low);">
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

    <div class="md-card stack-md">
      <div class="row-between">
        <div>
          <h3 class="md-title-medium" style="margin: 0;">Быстрые пресеты</h3>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">Заполняют версию, ядро и базовый набор заглушек одним кликом</p>
        </div>
      </div>
      <div class="preset-grid">${presetCards}</div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <div>
          <h3 class="md-title-medium" style="margin: 0;">Версия Minecraft</h3>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">От версии зависит рекомендуемая Java и доступные ядра</p>
        </div>
        <span class="md-badge md-badge--primary">Выбрана: ${escapeHtml(calc.version.label)} · Java ${calc.version.java}</span>
      </div>
      <div class="version-grid">${versionCards}</div>
    </div>

    <div class="md-card stack-md">
      <div>
        <h3 class="md-title-medium" style="margin: 0;">Ядро (загрузчик модов)</h3>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">${escapeHtml(calc.loader.note)}</p>
      </div>
      <div class="md-segmented" role="group" aria-label="Выбор ядра">
        ${loaderButtons}
      </div>
      <div class="row-wrap">
        <span class="md-badge md-badge--neutral">База версии: ~${calc.version.baseRamMb} МБ</span>
        <span class="md-badge md-badge--neutral">Накладные расходы ${escapeHtml(calc.loader.name)}: ~${calc.loader.overheadMb} МБ</span>
      </div>
    </div>

    <div class="step-nav">
      <span></span>
      <button type="button" class="md-btn md-btn--filled md-state" data-nav="mods">
        <span>Перейти к модам</span>
        ${icon("arrowForward", "md-icon--sm")}
      </button>
    </div>
  `;
}

export function renderModsView(state, calc) {
  const query = state.modSearch.trim().toLowerCase();

  const categoryCounts = {};
  for (const cat of MOD_CATEGORIES) {
    if (cat.id === "all") {
      categoryCounts[cat.id] = MOD_STUBS.filter((m) => !state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId)).length;
    } else {
      categoryCounts[cat.id] = MOD_STUBS.filter(
        (m) => m.category === cat.id && (!state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId))
      ).length;
    }
  }

  const categoryChips = MOD_CATEGORIES.map((cat) => {
    const selected = state.modCategory === cat.id;
    return `
      <button type="button" class="md-chip md-state ${selected ? "md-chip--selected" : ""}" data-category="${cat.id}" aria-pressed="${selected}">
        <span>${escapeHtml(cat.name)}</span>
        <span class="md-chip__count">${categoryCounts[cat.id]}</span>
      </button>
    `;
  }).join("");

  const filteredMods = MOD_STUBS.filter((mod) => {
    if (state.modCategory !== "all" && mod.category !== state.modCategory) return false;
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
          const ramBadgeClass = mod.ramImpactMb < 0 ? "md-badge--primary" : mod.ramImpactMb >= 400 ? "md-badge--warning" : "md-badge--neutral";
          return `
            <button
              type="button"
              class="mod-card md-state ${selected ? "mod-card--selected" : ""} ${compatible ? "" : "mod-card--incompatible"}"
              data-toggle-mod="${mod.id}"
              aria-pressed="${selected}"
            >
              <div>
                <div class="mod-card__top">
                  <div style="min-width: 0;">
                    <h3 class="mod-card__title">${escapeHtml(mod.name)}</h3>
                    <div class="row-wrap" style="margin-top: 4px; gap: 6px;">
                      <span class="md-badge md-badge--outline">${escapeHtml(getCategoryName(mod.category))}</span>
                      <span class="md-badge md-badge--neutral">${escapeHtml(mod.side)}</span>
                    </div>
                  </div>
                  <span class="mod-card__check" aria-hidden="true">${icon("check", "md-icon--sm")}</span>
                </div>
                <p class="mod-card__desc">${escapeHtml(mod.summary)}</p>
              </div>
              <div class="mod-card__meta">
                <span class="md-badge ${ramBadgeClass}">${formatRamImpact(mod.ramImpactMb)}</span>
                ${compatible ? "" : `<span class="md-badge md-badge--error">Не для ${escapeHtml(state.versionId)} / ${escapeHtml(calc.loader.name)}</span>`}
              </div>
            </button>
          `;
        })
        .join("")}</div>`
    : `
      <div class="md-empty">
        ${icon("search", "md-icon--lg")}
        <div class="md-title-medium">Моды не найдены</div>
        <p class="md-body-small" style="margin: 0;">Попробуйте изменить поисковый запрос или отключить фильтры совместимости.</p>
        <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-clear-mod-filters" style="margin-top: 8px;">Сбросить фильтры</button>
      </div>
    `;

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-small" id="heading-mods">Выбор модов</h2>
        <p class="md-body-medium">Категории-заглушки для оценки объёма сборки. Отрицательное значение RAM означает оптимизацию памяти.</p>
      </div>
      <div class="row-wrap">
        <span class="md-badge md-badge--secondary">Совместимых выбрано: ${calc.compatibleMods.length}</span>
      </div>
    </div>

    ${
      incompatibleSelected > 0
        ? `
          <div class="md-banner md-banner--warning">
            ${icon("warning")}
            <div class="row-between" style="flex: 1;">
              <span>В выборе осталось ${incompatibleSelected} несовместимых заглушек для ${escapeHtml(state.versionId)} (${escapeHtml(calc.loader.name)}). Они не учитываются в расчёте RAM.</span>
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
            placeholder="Поиск по названию, описанию или категории..."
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
          <span>Только совместимые</span>
        </button>

        <button type="button" class="md-chip md-chip--pill md-state ${state.onlySelected ? "md-chip--selected" : ""}" id="toggle-selected" aria-pressed="${state.onlySelected}">
          ${state.onlySelected ? icon("check", "md-icon--sm") : ""}
          <span>Только выбранные</span>
        </button>
      </div>

      <div class="md-chip-group" role="group" aria-label="Категории модов">
        ${categoryChips}
      </div>

      <div class="row-between">
        <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">
          Показано: ${filteredMods.length} · Суммарное влияние выбранных модов: ${formatRamImpact(calc.modsWeightMb)}
        </span>
        <div class="row-wrap">
          <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-select-recommended">Оптимизация + QoL</button>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-clear-mods">Очистить выбор</button>
        </div>
      </div>

      ${modsGrid}
    </div>

    <div class="step-nav">
      <button type="button" class="md-btn md-btn--outlined md-state" data-nav="general">
        ${icon("arrowBack", "md-icon--sm")}
        <span>К параметрам</span>
      </button>
      <button type="button" class="md-btn md-btn--filled md-state" data-nav="runtime">
        <span>К памяти и Java</span>
        ${icon("arrowForward", "md-icon--sm")}
      </button>
    </div>
  `;
}

export function renderRuntimeView(state, calc, jvmProfiles) {
  const ramIdx = Math.max(0, SYSTEM_RAM_OPTIONS.indexOf(state.totalRamGb));
  const sliderFill = (ramIdx / (SYSTEM_RAM_OPTIONS.length - 1)) * 100;

  const quickRamChips = [8, 16, 32, 64]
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

  return `
    <div class="section-header">
      <div>
        <h2 class="md-headline-small" id="heading-runtime">Оперативная память и Java</h2>
        <p class="md-body-medium">Укажите объём RAM вашего ПК — система рассчитает выделение под сборку и подберёт оптимальные профили аргументов.</p>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <div>
          <h3 class="md-title-medium" style="margin: 0;">Сколько RAM установлено на ПК</h3>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">Используется для расчёта безопасного резерва под Windows и фоновые программы</p>
        </div>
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
          <span class="md-label-small" style="color: var(--md-sys-color-on-surface-variant);">4 ГБ</span>
          <div class="md-chip-group">${quickRamChips}</div>
          <span class="md-label-small" style="color: var(--md-sys-color-on-surface-variant);">64 ГБ</span>
        </div>
      </div>

      <div class="grid-2">
        <label class="md-switch-row">
          <span class="md-switch-row__meta">
            <span class="md-title-small">Шейдеры</span>
            <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">+1,0 ГБ на буферы и тени</span>
          </span>
          <span class="md-switch">
            <input type="checkbox" id="switch-shaders" ${state.shadersEnabled ? "checked" : ""} />
            <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
          </span>
        </label>

        <label class="md-switch-row">
          <span class="md-switch-row__meta">
            <span class="md-title-small">HD ресурспаки (64x–256x)</span>
            <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">+0,75 ГБ под текстурный атлас</span>
          </span>
          <span class="md-switch">
            <input type="checkbox" id="switch-hd" ${state.hdTexturesEnabled ? "checked" : ""} />
            <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
          </span>
        </label>
      </div>

      <label class="md-switch-row">
        <span class="md-switch-row__meta">
          <span class="md-title-small">Локальный сервер / игра по LAN</span>
          <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">+1,25 ГБ на дополнительные тики и игроков</span>
        </span>
        <span class="md-switch">
          <input type="checkbox" id="switch-server" ${state.localServerEnabled ? "checked" : ""} />
          <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
        </span>
      </label>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <h3 class="md-title-medium" style="margin: 0;">Рекомендация выделения памяти</h3>
        ${
          state.manualRamGb !== null
            ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-reset-manual-ram">Вернуть авто (${formatGb(calc.recommendedGb)})</button>`
            : `<span class="md-badge md-badge--primary">Автоподбор</span>`
        }
      </div>

      <div class="stat-grid">
        <div class="stat-tile stat-tile--highlight">
          <span class="stat-tile__label">Выделить Minecraft (-Xmx)</span>
          <span class="stat-tile__value">${formatGb(calc.activeRamGb)}</span>
          <span class="stat-tile__hint">${state.manualRamGb !== null ? "Задано вручную" : `Идеал расчёта: ${formatGb(calc.idealGb)}`}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Остаётся системе</span>
          <span class="stat-tile__value">${formatGb(calc.remainingForOsGb)}</span>
          <span class="stat-tile__hint">Рекомендуемый резерв: ${formatGb(calc.reserveGb)}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Рекомендуемая Java</span>
          <span class="stat-tile__value">Java ${calc.version.java}</span>
          <span class="stat-tile__hint">Для Minecraft ${escapeHtml(calc.version.label)}</span>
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
            Резерв ОС: ${formatGb(calc.reserveGb)}
          </span>
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: var(--md-sys-color-secondary-container);"></span>
            Свободный запас
          </span>
        </div>
      </div>

      <div class="md-slider-wrap">
        <div class="row-between">
          <label for="slider-manual-ram" class="md-label-medium" style="color: var(--md-sys-color-on-surface-variant);">
            Ручная корректировка -Xmx (опционально)
          </label>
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

      <div class="md-banner ${bannerTone}">
        ${icon(bannerIcon)}
        <div>
          <strong>${escapeHtml(calc.statusTitle)}.</strong> ${escapeHtml(calc.statusMessage)}
        </div>
      </div>
    </div>

    <div class="stack-md">
      <div class="row-between">
        <div>
          <h3 class="md-title-large" style="margin: 0;">Подходящие профили аргументов Java</h3>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
            Подобрано ${jvmProfiles.length} варианта(ов) под Minecraft ${escapeHtml(calc.version.label)} (Java ${calc.version.java}) и ${formatGb(calc.activeRamGb)}.
          </p>
        </div>
      </div>
      <div class="jvm-list">${profileCards}</div>
    </div>

    <div class="step-nav">
      <button type="button" class="md-btn md-btn--outlined md-state" data-nav="mods">
        ${icon("arrowBack", "md-icon--sm")}
        <span>К модам</span>
      </button>
      <button type="button" class="md-btn md-btn--tonal md-state nav-item--mobile-only" data-nav="summary">
        <span>Открыть итог</span>
        ${icon("arrowForward", "md-icon--sm")}
      </button>
    </div>
  `;
}

export function renderSummaryContent(state, calc, jvmProfiles, isMobileView = false) {
  const activeProfile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];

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
              <ul class="summary-mod-list">
                ${items
                  .map(
                    (m) => `
                      <li class="summary-mod-item">
                        <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(m.name)}</span>
                        <span class="md-label-small" style="color: var(--md-sys-color-on-surface-variant);">${formatRamImpact(m.ramImpactMb).replace(" RAM", "")}</span>
                      </li>
                    `
                  )
                  .join("")}
              </ul>
            </div>
          `
        )
        .join("")
    : `<p class="md-body-small" style="margin: 0; color: var(--md-sys-color-on-surface-variant);">Моды пока не выбраны — расчёт идёт для базовой версии.</p>`;

  const headingId = isMobileView ? 'id="heading-summary"' : "";

  return `
    <div class="row-between">
      <h2 class="md-title-large" ${headingId} style="margin: 0;">Сводка сборки</h2>
      <span class="md-badge md-badge--primary">Черновик</span>
    </div>

    <div class="stack-sm">
      <div class="summary-kv">
        <span class="summary-kv__label">Название</span>
        <span class="summary-kv__value">${escapeHtml(state.packName || "Без названия")}</span>
      </div>
      ${
        state.packAuthor
          ? `<div class="summary-kv">
              <span class="summary-kv__label">Автор</span>
              <span class="summary-kv__value">${escapeHtml(state.packAuthor)}</span>
            </div>`
          : ""
      }
      <div class="summary-kv">
        <span class="summary-kv__label">Версия</span>
        <span class="summary-kv__value">${escapeHtml(calc.version.label)}</span>
      </div>
      <div class="summary-kv">
        <span class="summary-kv__label">Ядро</span>
        <span class="summary-kv__value">${escapeHtml(calc.loader.name)}</span>
      </div>
      <div class="summary-kv">
        <span class="summary-kv__label">Java</span>
        <span class="summary-kv__value">Java ${calc.version.java}</span>
      </div>
      <div class="summary-kv">
        <span class="summary-kv__label">ОЗУ ПК</span>
        <span class="summary-kv__value">${state.totalRamGb} ГБ</span>
      </div>
      <div class="summary-kv">
        <span class="summary-kv__label">Выделить (-Xmx)</span>
        <span class="summary-kv__value" style="color: var(--md-sys-color-primary);">${formatGb(calc.activeRamGb)}</span>
      </div>
      <div class="summary-kv">
        <span class="summary-kv__label">Профиль JVM</span>
        <span class="summary-kv__value">${escapeHtml(activeProfile.name)}</span>
      </div>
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
        <span>Скачать JSON-черновик</span>
      </button>
    </div>

    <hr class="md-divider" />

    <div class="stack-sm">
      <div class="row-between">
        <span class="md-title-small">Выбранные моды</span>
        <span class="md-badge md-badge--neutral">${calc.compatibleMods.length}</span>
      </div>
      ${modsHtml}
    </div>
  `;
}
