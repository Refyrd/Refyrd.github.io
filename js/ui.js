// Rendering helpers for the 5-step Material Design 3 wizard.

import { icon } from "./icons.js";
import { LOADERS, MOD_CATEGORIES, SYSTEM_RAM_OPTIONS, JAVA_VERSIONS } from "./data.js";
import { isLoaderSupported, isModCompatible, isModRequired, formatGb } from "./calculator.js";

export const STEPS = [
  { id: "name", short: "Название", title: "Как назовём сборку?" },
  { id: "platform", short: "Версия", title: "Версия и ядро" },
  { id: "mods", short: "Моды", title: "Выбор модов" },
  { id: "resourcepacks", short: "Паки", title: "Текстурпаки" },
  { id: "shaders", short: "Шейдеры", title: "Шейдеры" },
  { id: "memory", short: "Память", title: "Память ПК" },
  { id: "java", short: "Итог", title: "Готово!" }
];

const QUICK_NAME_IDEAS = ["Моя сборка", "Vanilla Clean", "FPS Boost", "Сборка с друзьями"];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderModIcon(mod, small = false) {
  const imgClass = small ? "mod-real-icon--sm" : "mod-real-icon";
  const px = small ? 18 : 36;
  const fallbackSize = small ? "md-icon--sm" : "";
  if (mod.iconUrl) {
    return `<img src="${escapeHtml(mod.iconUrl)}" alt="" width="${px}" height="${px}" loading="lazy" class="${imgClass}" onerror="this.hidden=true;this.nextElementSibling.hidden=false;" /><span class="mod-fallback-icon" hidden>${icon(mod.icon || "extension", fallbackSize)}</span>`;
  }
  return icon(mod.icon || "extension", fallbackSize);
}

function getCategoryMeta(categoryId) {
  return MOD_CATEGORIES.find((c) => c.id === categoryId) || { id: categoryId, name: categoryId, icon: "extension", desc: "" };
}

function formatFriendlyRamImpact(mb) {
  if (mb < 0) return { label: `Экономит ${Math.abs(mb)} МБ`, tone: "primary" };
  if (mb <= 90) return { label: `Лёгкий · ~${mb} МБ`, tone: "neutral" };
  if (mb < 500) return { label: `Средний · ~${mb} МБ`, tone: "secondary" };
  return { label: `Повышенный · ~${mb} МБ`, tone: "warning" };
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

// Step 1: Name and topic selector buttons (Optimization / Convenience / Visual)
export function renderNameView(state) {
  const activeCategories = Array.isArray(state.modCategories) ? state.modCategories : [];

  const ideaChips = QUICK_NAME_IDEAS.map(
    (idea) => `
      <button type="button" class="md-chip md-chip--pill md-state ${state.packName === idea ? "md-chip--selected" : ""}" data-quick-name="${escapeHtml(idea)}">
        ${escapeHtml(idea)}
      </button>
    `
  ).join("");

  const topicButtons = MOD_CATEGORIES.map((cat) => {
    const selected = activeCategories.includes(cat.id);
    return `
      <button
        type="button"
        class="topic-card md-state ${selected ? "topic-card--selected" : ""}"
        data-category="${cat.id}"
        aria-pressed="${selected}"
      >
        <div class="topic-card__top">
          <span class="topic-card__icon">${icon(cat.icon)}</span>
          <span class="topic-card__check" aria-hidden="true">${icon("check", "md-icon--sm")}</span>
        </div>
        <span class="topic-card__title">${escapeHtml(cat.name)}</span>
        <p class="topic-card__desc">${escapeHtml(cat.desc)}</p>
      </button>
    `;
  }).join("");

  const topicHint = activeCategories.length
    ? `На этапе выбора модов будут показаны разделы: ${activeCategories.map((id) => getCategoryMeta(id).name).join(", ")}.`
    : "Если ничего не выбирать, на этапе модов покажутся все 3 раздела.";

  return `
    <div class="section-header">
      <div>
        <h1 class="md-headline-medium" id="heading-name" style="margin: 0;">1. Как назовём сборку?</h1>
        <p class="md-body-large">Пройдём 7 простых шагов. В конце вы скачаете .mrpack и получите подходящие аргументы Java.</p>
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
      <div class="row-between">
        <div>
          <h2 class="md-title-medium" style="margin: 0;">Какие категории модов нужны?</h2>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">${escapeHtml(topicHint)}</p>
        </div>
        ${
          activeCategories.length
            ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" data-category="all">Сбросить выбор</button>`
            : ""
        }
      </div>
      <div class="topic-grid" role="group" aria-label="Темы сборки">${topicButtons}</div>
    </div>

    <div class="md-banner md-banner--info">
      ${icon("info")}
      <span>Версии, ядра, моды и иконки синхронизируются с Modrinth, Fabric, Quilt и Prism Meta. Без рекламы и лишнего.</span>
    </div>

    ${stepFooter({ prev: null, next: "platform", stepNumber: 1, nextLabel: "Дальше: версия и ядро" })}
  `;
}

// Step 2: Minecraft version and loader (live synced with APIs)
export function renderPlatformView(state, calc, runtime) {
  const allVersions = runtime.versions;
  const versionQuery = state.versionSearch.trim().toLowerCase();

  let shownVersions = allVersions;
  if (versionQuery) {
    shownVersions = allVersions.filter((v) => v.id.toLowerCase().includes(versionQuery) || v.group.toLowerCase().includes(versionQuery));
  } else if (!state.showAllVersions) {
    const popularSet = new Set(["26.4.1", "26.1.2", "1.21.11", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.19.2", "1.18.2", "1.16.5", "1.12.2", "1.7.10"]);
    const picked = allVersions.filter((v, idx) => idx < 6 || popularSet.has(v.id) || v.id === state.versionId);
    shownVersions = picked.slice(0, 18);
  }

  const versionCards = shownVersions.length
    ? shownVersions
        .map((ver) => {
          const selected = state.versionId === ver.id;
          return `
            <button type="button" class="version-card md-state ${selected ? "version-card--selected" : ""}" data-version="${escapeHtml(ver.id)}" aria-pressed="${selected}">
              <span class="version-card__number">${escapeHtml(ver.label)}</span>
              <span class="version-card__meta">Java ${ver.java} · ${escapeHtml(ver.group)}</span>
            </button>
          `;
        })
        .join("")
    : `<div class="md-empty" style="grid-column: 1 / -1;"><div class="md-title-medium">Версия не найдена</div></div>`;

  const syncNotice =
    runtime.syncState === "loading"
      ? `<div class="md-banner md-banner--info">${icon("info")}<span>Загружаем свежий список версий и поддерживаемых ядер...</span></div>`
      : runtime.syncState === "error"
        ? `<div class="md-banner md-banner--warning">${icon("warning")}<div class="row-between" style="flex: 1;"><span>Не удалось связаться с API (${escapeHtml(runtime.syncError || "офлайн")}). Показан локальный список.</span><button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-retry-sync">Повторить</button></div></div>`
        : "";

  const loaderCards = LOADERS.map((loader) => {
    const supported = isLoaderSupported(state.versionId, loader.id, allVersions);
    const selected = state.loaderId === loader.id;
    const exactVer = calc.version.loaderVersions?.[loader.id];
    const verBadge = exactVer ? `v${escapeHtml(exactVer)}` : `~${loader.overheadMb} МБ`;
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
                ? `<span class="md-badge md-badge--primary">${icon("check", "md-icon--sm")} ${verBadge}</span>`
                : `<span class="md-badge md-badge--neutral">${verBadge}</span>`
          }
        </div>
        <p class="loader-card__desc">${escapeHtml(loader.note)}</p>
      </button>
    `;
  }).join("");

  return `
    <div class="section-header">
      <div>
        <h1 class="md-headline-medium" id="heading-platform" style="margin: 0;">2. Версия Minecraft и ядро</h1>
        <p class="md-body-large">Выберите версию игры и загрузчик. Доступные ядра проверяются автоматически.</p>
      </div>
      <span class="md-badge md-badge--secondary">Релизов: ${allVersions.length}</span>
    </div>

    ${syncNotice}

    <div class="md-card stack-md">
      <div class="row-between">
        <div>
          <h2 class="md-title-medium" style="margin: 0;">Версия игры</h2>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">Под выбранную версию автоматически подберётся нужная Java</p>
        </div>
        <span class="md-badge md-badge--primary">Выбрано: ${escapeHtml(calc.version.label)} · Java ${calc.version.java}</span>
      </div>

      <div class="mods-toolbar">
        <div class="md-search">
          <span class="md-search__icon">${icon("search")}</span>
          <input
            type="search"
            id="input-version-search"
            class="md-search__input"
            placeholder="Найти версию, например 26.4.1 или 1.21.11..."
            value="${escapeHtml(state.versionSearch)}"
          />
        </div>
        <button type="button" class="md-chip md-chip--pill md-state ${state.showAllVersions ? "md-chip--selected" : ""}" id="toggle-all-versions" aria-pressed="${state.showAllVersions}">
          ${state.showAllVersions ? icon("check", "md-icon--sm") : ""}
          <span>Все релизы (${allVersions.length})</span>
        </button>
      </div>

      <div class="version-grid">${versionCards}</div>
    </div>

    <div class="md-card stack-md">
      <div>
        <h2 class="md-title-medium" style="margin: 0;">Ядро (загрузчик модов)</h2>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
          Если не уверены: берите <strong>Fabric</strong> для высокого FPS и лёгких модов или <strong>NeoForge / Forge</strong> для совместимости с нужными модами.
        </p>
      </div>
      <div class="loader-grid">${loaderCards}</div>
    </div>

    ${stepFooter({ prev: "name", next: "mods", stepNumber: 2, nextLabel: "Дальше: выбор модов" })}
  `;
}

// Step 3: Mods grouped inside bordered category enclosures with real Modrinth icons and search
export function renderModsView(state, calc, runtime) {
  const query = state.modSearch.trim().toLowerCase();
  const activeCategories = Array.isArray(state.modCategories) ? state.modCategories : [];
  const allMods = runtime.mods;

  const requiredMods = allMods.filter((m) => isModRequired(m, state.versionId, state.loaderId));
  const optionalStubs = allMods.filter((m) => !isModRequired(m, state.versionId, state.loaderId));

  const categoryCounts = {};
  for (const cat of MOD_CATEGORIES) {
    categoryCounts[cat.id] = optionalStubs.filter(
      (m) => m.category === cat.id && (!state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId))
    ).length;
  }

  const allCount = optionalStubs.filter((m) => !state.onlyCompatible || isModCompatible(m, state.versionId, state.loaderId)).length;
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

  const visibleCategoryIds = activeCategories.length > 0 ? activeCategories : MOD_CATEGORIES.map((c) => c.id);

  const filteredMods = optionalStubs.filter((mod) => {
    if (!visibleCategoryIds.includes(mod.category)) return false;
    if (state.onlyCompatible && !isModCompatible(mod, state.versionId, state.loaderId)) return false;
    if (state.onlySelected && !state.selectedModIds.includes(mod.id)) return false;
    if (query) {
      const meta = getCategoryMeta(mod.category);
      const haystack = `${mod.name} ${mod.summary} ${meta.name}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const requiredHtml = requiredMods.length
    ? `
      <section class="mod-group" aria-labelledby="mod-group-required">
        <div class="mod-group__header">
          <div class="mod-group__title-wrap">
            <span class="mod-group__icon">${icon("lock")}</span>
            <div>
              <h2 class="mod-group__title" id="mod-group-required">Обязательная база</h2>
              <p class="mod-group__desc">Нужна для запуска модов на ${escapeHtml(calc.loader.name)}. Отключить нельзя.</p>
            </div>
          </div>
          <span class="md-badge md-badge--primary">Всегда включено</span>
        </div>
        <div class="mod-grid">
          ${requiredMods
            .map((mod) => {
              const ramInfo = formatFriendlyRamImpact(mod.ramImpactMb);
              return `
                <button type="button" class="mod-card mod-card--required" disabled aria-pressed="true">
                  <div>
                    <div class="mod-card__top">
                      <div class="mod-card__head">
                        <span class="mod-card__icon">${renderModIcon(mod)}</span>
                        <div style="min-width: 0;">
                          <h3 class="mod-card__title">${escapeHtml(mod.name)}</h3>
                          <span class="md-body-small" style="color: var(--md-sys-color-on-primary-container); opacity: 0.85;">${escapeHtml(mod.side)}</span>
                        </div>
                      </div>
                      <span class="md-badge md-badge--primary">${icon("lock", "md-icon--sm")} Обязательно</span>
                    </div>
                    <p class="mod-card__desc">${escapeHtml(mod.summary)}</p>
                  </div>
                  <div class="mod-card__meta">
                    <span class="md-badge md-badge--neutral">${escapeHtml(ramInfo.label)}</span>
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      </section>
    `
    : "";

  const renderModCard = (mod) => {
    const selected = state.selectedModIds.includes(mod.id);
    const compatible = isModCompatible(mod, state.versionId, state.loaderId);
    const ramInfo = formatFriendlyRamImpact(mod.ramImpactMb);
    const tierBadge =
      mod.tier === "recommended"
        ? `<span class="md-badge md-badge--primary">Рекомендуется</span>`
        : mod.tier === "optional"
          ? `<span class="md-badge md-badge--outline">Опционально</span>`
          : "";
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
              <span class="mod-card__icon">${renderModIcon(mod)}</span>
              <div style="min-width: 0;">
                <h3 class="mod-card__title">${escapeHtml(mod.name)}</h3>
                <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">${escapeHtml(mod.side)}</span>
              </div>
            </div>
            <span class="mod-card__check" aria-hidden="true">${icon("check", "md-icon--sm")}</span>
          </div>
          <p class="mod-card__desc">${escapeHtml(mod.summary)}</p>
        </div>
        <div class="mod-card__meta">
          ${tierBadge}
          <span class="md-badge md-badge--${ramInfo.tone}">${escapeHtml(ramInfo.label)}</span>
          ${compatible ? "" : `<span class="md-badge md-badge--error">Не подходит под ${escapeHtml(state.versionId)} / ${escapeHtml(calc.loader.name)}</span>`}
        </div>
      </button>
    `;
  };

  const groupsHtml = MOD_CATEGORIES.filter((cat) => visibleCategoryIds.includes(cat.id))
    .map((cat) => {
      const items = filteredMods.filter((m) => m.category === cat.id);
      if (items.length === 0) return "";
      const selectedInGroup = items.filter((m) => state.selectedModIds.includes(m.id)).length;

      let bodyHtml = "";
      if (cat.id === "optimization") {
        const recItems = items.filter((m) => m.tier === "recommended");
        const optItems = items.filter((m) => m.tier !== "recommended");
        bodyHtml = [
          recItems.length
            ? `<div class="mod-subgroup">
                <div class="mod-subgroup__label">
                  <span>Рекомендуемые</span>
                  <span class="md-badge md-badge--primary">${recItems.length}</span>
                </div>
                <div class="mod-grid">${recItems.map(renderModCard).join("")}</div>
              </div>`
            : "",
          optItems.length
            ? `<div class="mod-subgroup">
                <div class="mod-subgroup__label">
                  <span>Опциональные (по желанию)</span>
                  <span class="md-badge md-badge--neutral">${optItems.length}</span>
                </div>
                <div class="mod-grid">${optItems.map(renderModCard).join("")}</div>
              </div>`
            : ""
        ]
          .filter(Boolean)
          .join("");
      } else {
        bodyHtml = `<div class="mod-grid">${items.map(renderModCard).join("")}</div>`;
      }

      return `
        <section class="mod-group" aria-labelledby="mod-group-${cat.id}">
          <div class="mod-group__header">
            <div class="mod-group__title-wrap">
              <span class="mod-group__icon">${icon(cat.icon)}</span>
              <div>
                <h2 class="mod-group__title" id="mod-group-${cat.id}">${escapeHtml(cat.name)}</h2>
                <p class="mod-group__desc">${escapeHtml(cat.desc)}</p>
              </div>
            </div>
            <span class="md-badge md-badge--secondary">${selectedInGroup} / ${items.length}</span>
          </div>
          ${bodyHtml}
        </section>
      `;
    })
    .filter(Boolean)
    .join("");

  const modsArea =
    filteredMods.length > 0
      ? `<div class="mod-groups">${groupsHtml}</div>`
      : `
        <div class="md-empty">
          ${icon("search", "md-icon--lg")}
          <div class="md-title-medium">Ничего не нашлось</div>
          <p class="md-body-small" style="margin: 0;">Попробуйте другое слово или сбросьте фильтры.</p>
          <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-clear-mod-filters" style="margin-top: 8px;">Показать все</button>
        </div>
      `;

  const incompatibleSelected = calc.incompatibleMods.length;

  return `
    <div class="section-header">
      <div>
        <h1 class="md-headline-medium" id="heading-mods" style="margin: 0;">3. Какие моды добавить?</h1>
        <p class="md-body-large">Моды и их иконки синхронизируются с Modrinth и разделены на оптимизацию, удобство и визуал.</p>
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

      <div class="row-between">
        <div class="md-chip-group" role="group" aria-label="Категории модов">${categoryChips}</div>
        <div class="row-wrap">
          <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-select-recommended">Добавить базовые</button>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-clear-mods">Очистить</button>
        </div>
      </div>

      ${
        state.modSearch.trim().length >= 2
          ? `<div class="row-between" style="padding: 10px 14px; border-radius: var(--md-sys-shape-corner-medium); background: var(--md-sys-color-surface-container);">
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">
                ${runtime.searchBusy ? "Ищем совместимые моды на Modrinth..." : `Не нашли «${escapeHtml(state.modSearch.trim())}» в базовом списке?`}
              </span>
              <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="btn-modrinth-search" ${runtime.searchBusy ? "disabled" : ""}>
                ${icon("search", "md-icon--sm")}
                <span>Найти на Modrinth</span>
              </button>
            </div>`
          : ""
      }

      ${runtime.searchError ? `<div class="md-banner md-banner--warning">${icon("warning")}<span>${escapeHtml(runtime.searchError)}</span></div>` : ""}

      ${requiredHtml}
      ${modsArea}
    </div>

    ${stepFooter({ prev: "platform", next: "resourcepacks", stepNumber: 3, nextLabel: "Дальше: текстурпаки" })}
  `;
}

function renderPackCatalogView({
  headingId,
  title,
  subtitle,
  items,
  selectedIds,
  query,
  searchId,
  clearSearchId,
  searchBtnId,
  clearAllBtnId,
  toggleAttr,
  searchBusy,
  searchError,
  noticeHtml,
  prev,
  next,
  stepNumber,
  nextLabel
}) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter((item) => `${item.name} ${item.summary} ${item.tag || ""}`.toLowerCase().includes(q))
    : items;

  const cards = filtered.length
    ? `<div class="mod-grid">${filtered
        .map((item) => {
          const selected = selectedIds.includes(item.id);
          return `
            <button
              type="button"
              class="mod-card md-state ${selected ? "mod-card--selected" : ""}"
              ${toggleAttr}="${escapeHtml(item.id)}"
              aria-pressed="${selected}"
            >
              <div>
                <div class="mod-card__top">
                  <div class="mod-card__head">
                    <span class="mod-card__icon">${renderModIcon(item)}</span>
                    <div style="min-width: 0;">
                      <h3 class="mod-card__title">${escapeHtml(item.name)}</h3>
                      <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">${escapeHtml(item.tag || "")}</span>
                    </div>
                  </div>
                  <span class="mod-card__check" aria-hidden="true">${icon("check", "md-icon--sm")}</span>
                </div>
                <p class="mod-card__desc">${escapeHtml(item.summary)}</p>
              </div>
              <div class="mod-card__meta">
                <span class="md-badge md-badge--${selected ? "primary" : "neutral"}">${selected ? "В сборке" : "Не выбран"}</span>
              </div>
            </button>
          `;
        })
        .join("")}</div>`
    : `<div class="md-empty">${icon("search", "md-icon--lg")}<div class="md-title-medium">Ничего не нашлось</div><p class="md-body-small" style="margin: 0;">Попробуйте поиск по Modrinth ниже.</p></div>`;

  return `
    <div class="section-header">
      <div>
        <h1 class="md-headline-medium" id="${headingId}" style="margin: 0;">${escapeHtml(title)}</h1>
        <p class="md-body-large">${escapeHtml(subtitle)}</p>
      </div>
      <span class="md-badge md-badge--secondary">Выбрано: ${selectedIds.length}</span>
    </div>

    ${noticeHtml || ""}

    <div class="md-card stack-md">
      <div class="mods-toolbar">
        <div class="md-search">
          <span class="md-search__icon">${icon("search")}</span>
          <input
            type="search"
            id="${searchId}"
            class="md-search__input"
            placeholder="Поиск по названию или стилю..."
            value="${escapeHtml(query)}"
          />
          ${
            query
              ? `<button type="button" class="md-icon-btn md-search__clear md-state" id="${clearSearchId}" aria-label="Очистить поиск">${icon("close", "md-icon--sm")}</button>`
              : ""
          }
        </div>
        ${
          selectedIds.length
            ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="${clearAllBtnId}">Очистить</button>`
            : ""
        }
      </div>

      ${
        query.trim().length >= 2
          ? `<div class="row-between" style="padding: 10px 14px; border-radius: var(--md-sys-shape-corner-medium); background: var(--md-sys-color-surface-container);">
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">
                ${searchBusy ? "Ищем на Modrinth..." : `Найти «${escapeHtml(query.trim())}» в каталоге Modrinth`}
              </span>
              <button type="button" class="md-btn md-btn--tonal md-btn--sm md-state" id="${searchBtnId}" ${searchBusy ? "disabled" : ""}>
                ${icon("search", "md-icon--sm")}
                <span>Найти на Modrinth</span>
              </button>
            </div>`
          : ""
      }

      ${searchError ? `<div class="md-banner md-banner--warning">${icon("warning")}<span>${escapeHtml(searchError)}</span></div>` : ""}

      ${cards}
    </div>

    ${stepFooter({ prev, next, stepNumber, nextLabel })}
  `;
}

// Step 4: Resource packs (separate from mods)
export function renderResourcePacksView(state, runtime) {
  const needsEmf = state.selectedResourcePackIds.includes("rp-fresh-animations") &&
    (!state.selectedModIds.includes("stub-emf") || !state.selectedModIds.includes("stub-etf"));

  const noticeHtml = needsEmf
    ? `<div class="md-banner md-banner--info">
        ${icon("info")}
        <div class="row-between" style="flex: 1;">
          <span>Для работы <strong>Fresh Animations</strong> нужны моды EMF и ETF.</span>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-add-emf-etf">Добавить EMF + ETF</button>
        </div>
      </div>`
    : "";

  return renderPackCatalogView({
    headingId: "heading-resourcepacks",
    title: "4. Текстурпаки",
    subtitle: "Отдельный список ресурспаков: попадут в папку resourcepacks/ при скачивании .mrpack.",
    items: runtime.resourcePacks,
    selectedIds: state.selectedResourcePackIds,
    query: state.rpSearch,
    searchId: "input-rp-search",
    clearSearchId: "btn-clear-rp-search",
    searchBtnId: "btn-rp-modrinth-search",
    clearAllBtnId: "btn-clear-rps",
    toggleAttr: "data-toggle-rp",
    searchBusy: runtime.rpSearchBusy,
    searchError: runtime.rpSearchError,
    noticeHtml,
    prev: "mods",
    next: "shaders",
    stepNumber: 4,
    nextLabel: "Дальше: шейдеры"
  });
}

// Step 5: Shaders (separate from mods)
export function renderShadersView(state, runtime) {
  const hasIris = state.selectedModIds.includes("stub-iris");
  const canSuggestIris = state.selectedShaderIds.length > 0 && !hasIris && state.loaderId !== "forge";

  const noticeHtml = canSuggestIris
    ? `<div class="md-banner md-banner--warning">
        ${icon("warning")}
        <div class="row-between" style="flex: 1;">
          <span>Вы выбрали шейдеры, но мод <strong>Iris Shaders</strong> ещё не добавлен.</span>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-add-iris">Добавить Iris</button>
        </div>
      </div>`
    : "";

  return renderPackCatalogView({
    headingId: "heading-shaders",
    title: "5. Шейдеры",
    subtitle: "Отдельный список шейдеров: попадут в папку shaderpacks/ при скачивании .mrpack.",
    items: runtime.shaders,
    selectedIds: state.selectedShaderIds,
    query: state.shaderSearch,
    searchId: "input-shader-search",
    clearSearchId: "btn-clear-shader-search",
    searchBtnId: "btn-shader-modrinth-search",
    clearAllBtnId: "btn-clear-shaders",
    toggleAttr: "data-toggle-shader",
    searchBusy: runtime.shaderSearchBusy,
    searchError: runtime.shaderSearchError,
    noticeHtml,
    prev: "resourcepacks",
    next: "memory",
    stepNumber: 5,
    nextLabel: "Дальше: память ПК"
  });
}

// Step 4: System RAM and allocation recommendation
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
        <h1 class="md-headline-medium" id="heading-memory" style="margin: 0;">6. Сколько оперативной памяти у вашего ПК?</h1>
        <p class="md-body-large">Оставим запас для Windows и фоновых программ, а для игры подберём реальный рабочий объём.</p>
      </div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <span class="md-title-medium">Оперативная память (ОЗУ)</span>
        <span class="md-headline-small" id="mem-total-label" style="color: var(--md-sys-color-primary);">${state.totalRamGb} ГБ</span>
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
        <div class="md-chip-group">${quickRamChips}</div>
      </div>

      <details class="md-details">
        <summary>
          <span class="row-wrap" style="gap: 8px;">${icon("help", "md-icon--sm")} Где посмотреть, сколько у меня памяти?</span>
          <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
        </summary>
        <div class="md-details__body">
          <span>На Windows 11 нажмите <strong>Ctrl + Shift + Esc</strong>, откройте вкладку <strong>Производительность</strong> и выберите <strong>Память</strong>. В правом верхнем углу указан общий объём (например, 16,0 ГБ или 32,0 ГБ).</span>
        </div>
      </details>

      <div class="stack-sm">
        <span class="md-title-small">Планируете что-нибудь ещё?</span>
        <div class="grid-2">
          <label class="md-switch-row">
            <span class="md-switch-row__meta">
              <span class="md-title-small">Шейдеры</span>
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~1,5 ГБ</span>
            </span>
            <span class="md-switch">
              <input type="checkbox" id="switch-shaders" ${state.shadersEnabled ? "checked" : ""} />
              <span class="md-switch__track"><span class="md-switch__thumb"></span></span>
            </span>
          </label>

          <label class="md-switch-row">
            <span class="md-switch-row__meta">
              <span class="md-title-small">Текстуры HD</span>
              <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~1 ГБ</span>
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
            <span class="md-body-small" style="color: var(--md-sys-color-on-surface-variant);">Нужно ещё ~1,5 ГБ для игроков</span>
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
        <h2 class="md-title-medium" style="margin: 0;">Наш расчёт для вашей сборки</h2>
        <span id="mem-auto-slot">
          ${
            state.manualRamGb !== null
              ? `<button type="button" class="md-btn md-btn--text md-btn--sm md-state" id="btn-reset-manual-ram">Вернуть авто (${formatGb(calc.recommendedGb)})</button>`
              : `<span class="md-badge md-badge--primary">Подобрано автоматически</span>`
          }
        </span>
      </div>

      <div class="stat-grid">
        <div class="stat-tile stat-tile--highlight">
          <span class="stat-tile__label">Выделить Minecraft</span>
          <span class="stat-tile__value" id="mem-active-value">${formatGb(calc.activeRamGb)}</span>
          <span class="stat-tile__hint" id="mem-active-hint">${state.manualRamGb !== null ? "Задано вручную" : `В настройках: -Xmx${Math.round(calc.activeRamGb * 1024)}M`}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Останется системе</span>
          <span class="stat-tile__value" id="mem-os-value">${formatGb(calc.remainingForOsGb)}</span>
          <span class="stat-tile__hint" id="mem-os-hint">Нужный запас: ${formatGb(calc.reserveGb)}</span>
        </div>
        <div class="stat-tile">
          <span class="stat-tile__label">Нужная версия Java</span>
          <span class="stat-tile__value">Java ${calc.version.java}</span>
          <span class="stat-tile__hint">Для ${escapeHtml(calc.version.label)}</span>
        </div>
      </div>

      <div class="stack-sm">
        <div class="ram-bar" id="mem-bar" role="img" aria-label="Распределение ${state.totalRamGb} ГБ оперативной памяти">
          <div class="ram-bar__seg ${isOverBudget ? "ram-bar__seg--over" : "ram-bar__seg--mc"}" id="mem-bar-mc" style="width: ${mcPct.toFixed(1)}%;"></div>
          <div class="ram-bar__seg ram-bar__seg--os" id="mem-bar-os" style="width: ${reserveTargetPct.toFixed(1)}%;"></div>
          <div class="ram-bar__seg ram-bar__seg--free" id="mem-bar-free" style="width: ${freePct.toFixed(1)}%;"></div>
        </div>
        <div class="ram-legend">
          <span class="ram-legend__item">
            <span class="ram-legend__dot" id="mem-dot-mc" style="background: ${isOverBudget ? "var(--md-sys-color-error)" : "var(--md-sys-color-primary)"};"></span>
            <span id="mem-legend-mc">Minecraft: ${formatGb(calc.activeRamGb)}</span>
          </span>
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: var(--md-sys-color-tertiary);"></span>
            <span id="mem-legend-os">Запас Windows: ${formatGb(calc.reserveGb)}</span>
          </span>
          <span class="ram-legend__item">
            <span class="ram-legend__dot" style="background: var(--md-sys-color-secondary-container);"></span>
            Свободно
          </span>
        </div>
      </div>

      <div class="md-banner ${bannerTone}" id="mem-status-banner">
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
              <span class="md-label-large" id="mem-manual-value">${formatGb(calc.activeRamGb)}</span>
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

    ${stepFooter({ prev: "shaders", next: "java", stepNumber: 6, nextLabel: "Дальше: аргументы Java" })}
  `;
}

// Step 5: Best Java arguments, .mrpack download, and final summary
export function renderJavaResultView(state, calc, jvmProfiles, runtime) {
  const activeJava = state.selectedJavaVersion || calc.version.java;
  const activeProfile = jvmProfiles.find((p) => p.id === state.selectedJvmProfileId) || jvmProfiles[0];
  const javaTooOld = activeJava < calc.version.java;

  const javaChips = JAVA_VERSIONS.map((ver) => {
    const selected = activeJava === ver;
    const isRecommended = ver === calc.version.java;
    return `
      <button
        type="button"
        class="md-chip md-chip--pill md-state ${selected ? "md-chip--selected" : ""}"
        data-java-version="${ver}"
        aria-pressed="${selected}"
      >
        ${selected ? icon("check", "md-icon--sm") : ""}
        <span>Java ${ver}${isRecommended ? " (реком.)" : ""}</span>
      </button>
    `;
  }).join("");

  const powerPickId = activeJava >= 25 ? "zgc-modern" : activeJava >= 21 ? "zgc-gen" : activeJava >= 17 ? "shenandoah" : "aikar-g1gc";
  const quickTierButtons = [
    { id: "compact-low-ram", label: "Слабые ПК (экономия)", hint: "4–8 ГБ ОЗУ" },
    { id: "universal-g1gc", label: "Любой / средний ПК", hint: "Универсально" },
    { id: "aikar-g1gc", label: "Тонкая настройка", hint: "Aikar G1GC" },
    { id: powerPickId, label: "Мощные ПК", hint: activeJava >= 21 ? "ZGC" : activeJava >= 17 ? "Shenandoah" : "Aikar" }
  ]
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
    .map((item) => {
      const selected = state.selectedJvmProfileId === item.id;
      return `
        <button type="button" class="md-chip md-chip--pill md-state ${selected ? "md-chip--selected" : ""}" data-select-jvm="${item.id}" aria-pressed="${selected}">
          ${selected ? icon("check", "md-icon--sm") : ""}
          <span>${escapeHtml(item.label)}: ${escapeHtml(item.hint)}</span>
        </button>
      `;
    })
    .join("");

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
              <p class="md-body-small" style="margin: 6px 0 0; color: var(--md-sys-color-primary); font-weight: 500;">Подойдёт для: ${escapeHtml(profile.audience)}</p>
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

  const modsHtml = calc.compatibleMods.length
    ? MOD_CATEGORIES.map((cat) => {
        const items = calc.compatibleMods.filter((m) => m.category === cat.id);
        if (!items.length) return "";
        return `
          <div>
            <div class="mod-group-label">${escapeHtml(cat.name)} (${items.length})</div>
            <div class="md-chip-group" style="margin-top: 6px;">
              ${items
                .map(
                  (m) => `
                    <span class="mod-chip-item">
                      ${renderModIcon(m, true)}
                      <span>${escapeHtml(m.name)}</span>
                    </span>
                  `
                )
                .join("")}
            </div>
          </div>
        `;
      })
        .filter(Boolean)
        .join("")
    : `<p class="md-body-small" style="margin: 0; color: var(--md-sys-color-on-surface-variant);">Моды не выбраны. Параметры рассчитаны для чистой версии игры.</p>`;

  const selectedRps = (runtime.resourcePacks || []).filter((r) => state.selectedResourcePackIds.includes(r.id));
  const selectedShaders = (runtime.shaders || []).filter((s) => state.selectedShaderIds.includes(s.id));

  const extraPacksHtml = [
    selectedRps.length
      ? `<div>
          <div class="mod-group-label">Текстурпаки (${selectedRps.length})</div>
          <div class="md-chip-group" style="margin-top: 6px;">
            ${selectedRps.map((r) => `<span class="mod-chip-item">${renderModIcon(r, true)}<span>${escapeHtml(r.name)}</span></span>`).join("")}
          </div>
        </div>`
      : "",
    selectedShaders.length
      ? `<div>
          <div class="mod-group-label">Шейдеры (${selectedShaders.length})</div>
          <div class="md-chip-group" style="margin-top: 6px;">
            ${selectedShaders.map((s) => `<span class="mod-chip-item">${renderModIcon(s, true)}<span>${escapeHtml(s.name)}</span></span>`).join("")}
          </div>
        </div>`
      : ""
  ]
    .filter(Boolean)
    .join("");

  return `
    <div class="section-header">
      <div>
        <h1 class="md-headline-medium" id="heading-java" style="margin: 0;">7. Готово! Ваши аргументы Java и итог</h1>
        <p class="md-body-large">Подобрали лучшие профили под Minecraft ${escapeHtml(calc.version.label)} и ${formatGb(calc.activeRamGb)}.</p>
      </div>
    </div>

    <div class="result-hero">
      <div class="row-between">
        <div>
          <span class="md-label-medium" style="opacity: 0.85;">Сборка готова</span>
          <h2 class="md-headline-small" style="margin: 2px 0 0;">${escapeHtml(state.packName || "Без названия")}</h2>
        </div>
        <div class="row-wrap">
          <button type="button" class="md-btn md-btn--filled md-state" data-action="download-mrpack" ${runtime.exportBusy ? "disabled" : ""}>
            ${icon("download", "md-icon--sm")}
            <span>${runtime.exportBusy ? escapeHtml(runtime.exportStatus || "Сборка .mrpack...") : "Скачать .mrpack"}</span>
          </button>
          <button type="button" class="md-btn md-btn--tonal md-state" data-action="copy-active-jvm">
            ${icon("copy", "md-icon--sm")}
            <span>Копировать JVM</span>
          </button>
        </div>
      </div>

      ${
        runtime.exportReport
          ? `<div class="md-banner ${runtime.exportReport.tone}">
              ${icon(runtime.exportReport.tone === "md-banner--error" || runtime.exportReport.tone === "md-banner--warning" ? "warning" : "info")}
              <span>${escapeHtml(runtime.exportReport.message)}</span>
            </div>`
          : ""
      }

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
          <span class="result-pill__label">Версия Java</span>
          <span class="result-pill__value">Java ${activeJava}</span>
        </div>
        <div class="result-pill">
          <span class="result-pill__label">Модов выбрано</span>
          <span class="result-pill__value">${calc.compatibleMods.length} шт.</span>
        </div>
      </div>
    </div>

    <div class="md-card stack-sm">
      <div class="row-between">
        <div>
          <h2 class="md-title-medium" style="margin: 0;">Под какую версию Java подобрать флаги?</h2>
          <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
            Флаги меняются под выбранную JVM: например, в Java 24/25 нет <code>-XX:+ZGenerational</code>.
          </p>
        </div>
      </div>
      <div class="md-chip-group" role="group" aria-label="Версия Java">${javaChips}</div>
      ${
        javaTooOld
          ? `<div class="md-banner md-banner--warning">
              ${icon("warning")}
              <span>Для Minecraft ${escapeHtml(calc.version.label)} нужна минимум <strong>Java ${calc.version.java}</strong>. На Java ${activeJava} игра не запустится.</span>
            </div>`
          : ""
      }
    </div>

    <details class="md-details">
      <summary>
        <span class="row-wrap" style="gap: 8px;">${icon("help", "md-icon--sm")} Куда вставить эти аргументы?</span>
        <span class="md-details__chevron">${icon("chevronDown", "md-icon--sm")}</span>
      </summary>
      <div class="md-details__body">
        <span>1. Откройте настройки вашей сборки в лаунчере (Prism Launcher, Modrinth App, ATLauncher или официальном лаунчере).</span>
        <span>2. Найдите поле <strong>Аргументы Java / JVM Arguments</strong> и вставьте скопированную строку вместо старых <code>-Xmx</code>.</span>
        <span>3. Убедитесь, что в лаунчере выбрана <strong>Java ${activeJava}</strong>. Тогда аргументы заработают без ошибок.</span>
      </div>
    </details>

    <div class="stack-md">
      <div>
        <h2 class="md-title-large" style="margin: 0;">Профили по универсальности</h2>
        <p class="md-body-small" style="margin: 2px 0 0; color: var(--md-sys-color-on-surface-variant);">
          Сначала идут универсальные и экономичные, ниже тонкая настройка и профили для мощных ПК. Сейчас выбран: ${escapeHtml(activeProfile.name)}.
        </p>
      </div>
      <div class="md-chip-group" role="group" aria-label="Быстрый выбор профиля по мощности ПК">${quickTierButtons}</div>
      <div class="jvm-list">${profileCards}</div>
    </div>

    <div class="md-card stack-md">
      <div class="row-between">
        <h2 class="md-title-medium" style="margin: 0;">Сохранить или поделиться</h2>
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
          <span class="md-title-small">Состав сборки (моды: ${calc.compatibleMods.length}, паки: ${selectedRps.length}, шейдеры: ${selectedShaders.length})</span>
          <button type="button" class="md-btn md-btn--text md-btn--sm md-state" data-nav="mods">Изменить моды</button>
        </div>
        ${modsHtml}
        ${extraPacksHtml}
      </div>
    </div>

    ${stepFooter({ prev: "memory", next: null, stepNumber: 7 })}
  `;
}
