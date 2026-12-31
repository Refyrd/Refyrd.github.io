// Live API sync (Modrinth, Fabric Meta, Quilt Meta, Prism Launcher Meta) and .mrpack builder.

import { tr } from "./i18n.js";

const MODRINTH_API = "https://api.modrinth.com/v2";
const FABRIC_META = "https://meta.fabricmc.net/v2";
const QUILT_META = "https://meta.quiltmc.org/v3";
const PRISM_META = "https://meta.prismlauncher.org/v1";

// Keep client-side search aligned with the site's no-cheat policy.
const BLOCKED_SLUGS = new Set([
  "mouse-tweaks",
  "inventory-profiles-next",
  "inventory-sorter",
  "xaeros-minimap",
  "jade",
  "wthit",
  "xray-ultimate",
  "freecam",
  "tweakeroo",
  "litematica",
  "baritone",
  "meteor-client",
  "wurst",
  "waystones"
]);

const fetchCache = new Map();
const loaderVersionCache = new Map();

async function fetchJson(url, { timeoutMs = 12000, useCache = true } = {}) {
  if (useCache && fetchCache.has(url)) {
    return fetchCache.get(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    const data = await res.json();
    if (useCache) fetchCache.set(url, data);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function inferJavaForMcVersion(versionId) {
  const parts = String(versionId).split(".").map((n) => parseInt(n, 10) || 0);
  const [major, minor = 0, patch = 0] = parts;
  if (major >= 26) return 25;
  if (major === 1) {
    if (minor > 20 || (minor === 20 && patch >= 5)) return 21;
    if (minor >= 18) return 17;
    if (minor === 17) return 17;
  }
  return 8;
}

export function inferBaseRamForMcVersion(versionId) {
  const parts = String(versionId).split(".").map((n) => parseInt(n, 10) || 0);
  const [major, minor = 0] = parts;
  if (major >= 26) return 2560;
  if (major === 1) {
    if (minor >= 21) return 2432;
    if (minor >= 20) return 2240;
    if (minor >= 18) return 2048;
    if (minor >= 16) return 1664;
  }
  return 1408;
}

function buildPrismLoaderMap(indexJson) {
  const map = new Map();
  const versions = Array.isArray(indexJson?.versions) ? indexJson.versions : [];
  for (const entry of versions) {
    const req = entry.requires?.find((r) => r.uid === "net.minecraft");
    const mcVer = req?.equals;
    if (!mcVer) continue;
    const prev = map.get(mcVer);
    const isBetter =
      !prev ||
      (entry.recommended && !prev.recommended) ||
      (entry.type === "release" && prev.type !== "release" && !prev.recommended);
    if (isBetter) {
      map.set(mcVer, {
        version: entry.version,
        recommended: Boolean(entry.recommended),
        type: entry.type || "release"
      });
    }
  }
  return map;
}

function getVersionGroup(versionId, index) {
  if (index === 0) return "Новейшая";
  const parts = String(versionId).split(".").map((n) => parseInt(n, 10) || 0);
  if (parts[0] >= 26) return "Актуальная";
  if (versionId === "1.21.11" || versionId === "1.21.1" || versionId === "1.20.1") return "Популярная LTS";
  if (parts[0] === 1 && parts[1] >= 20) return "Современная";
  if (parts[0] === 1 && parts[1] >= 18) return "Стабильная";
  if (parts[0] === 1 && parts[1] >= 12) return "Классическая";
  return "Ретро";
}

export async function syncVersionsAndLoaders() {
  const [gameTags, fabricGames, quiltGames, neoIndex, forgeIndex] = await Promise.all([
    fetchJson(`${MODRINTH_API}/tag/game_version`),
    fetchJson(`${FABRIC_META}/versions/game`),
    fetchJson(`${QUILT_META}/versions/game`),
    fetchJson(`${PRISM_META}/net.neoforged/index.json`, { timeoutMs: 16000 }),
    fetchJson(`${PRISM_META}/net.minecraftforge/index.json`, { timeoutMs: 18000 })
  ]);

  const fabricSet = new Set(fabricGames.filter((g) => g.stable).map((g) => g.version));
  const quiltSet = new Set(quiltGames.filter((g) => g.stable).map((g) => g.version));
  const neoMap = buildPrismLoaderMap(neoIndex);
  const forgeMap = buildPrismLoaderMap(forgeIndex);

  const releases = gameTags
    .filter((g) => g.version_type === "release")
    .map((g, idx) => {
      const id = g.version;
      const loaders = [];
      if (fabricSet.has(id)) loaders.push("fabric");
      if (neoMap.has(id)) loaders.push("neoforge");
      if (forgeMap.has(id)) loaders.push("forge");
      if (quiltSet.has(id)) loaders.push("quilt");

      return {
        id,
        label: id,
        java: inferJavaForMcVersion(id),
        group: getVersionGroup(id, idx),
        loaders: loaders.length ? loaders : ["forge"],
        loaderVersions: {
          neoforge: neoMap.get(id)?.version || null,
          forge: forgeMap.get(id)?.version || null
        },
        baseRamMb: inferBaseRamForMcVersion(id),
        major: Boolean(g.major),
        date: g.date || ""
      };
    })
    .filter((v) => v.loaders.length > 0);

  return {
    versions: releases,
    neoMap,
    forgeMap,
    syncedAt: new Date().toISOString()
  };
}

export async function fetchCuratedModMetadata(curatedStubs) {
  const slugs = curatedStubs.map((m) => m.slug).filter(Boolean);
  if (!slugs.length) return curatedStubs;
  const idsParam = encodeURIComponent(JSON.stringify(slugs));
  const projects = await fetchJson(`${MODRINTH_API}/projects?ids=${idsParam}`);

  const bySlug = new Map();
  for (const p of projects) {
    bySlug.set(p.slug, p);
  }

  return curatedStubs.map((stub) => {
    const p = bySlug.get(stub.slug);
    if (!p) return { ...stub, apiLoaded: false };
    const side =
      p.server_side === "unsupported"
        ? "Клиент"
        : p.client_side === "unsupported"
          ? "Сервер"
          : "Клиент/Сервер";
    return {
      ...stub,
      projectId: p.id,
      slug: p.slug,
      name: p.title || stub.name,
      iconUrl: p.icon_url || "",
      loaders: Array.isArray(p.loaders) && p.loaders.length ? p.loaders : stub.loaders,
      gameVersions: Array.isArray(p.game_versions) ? p.game_versions : null,
      side,
      downloads: p.downloads || 0,
      apiLoaded: true
    };
  });
}

export async function searchModrinthPacks(query, versionId, projectType) {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const facets = JSON.stringify([
    [`project_type:${projectType}`],
    ...(projectType === "resourcepack" ? [[`versions:${versionId}`]] : [])
  ]);
  const url = `${MODRINTH_API}/search?query=${encodeURIComponent(trimmed)}&facets=${encodeURIComponent(facets)}&limit=12&index=relevance`;
  const data = await fetchJson(url);
  const hits = Array.isArray(data?.hits) ? data.hits : [];
  const prefix = projectType === "resourcepack" ? "rp" : "sh";

  return hits.map((h) => ({
    id: `${prefix}-${h.project_id}`,
    projectId: h.project_id,
    slug: h.slug,
    name: h.title,
    summary: h.description || (projectType === "resourcepack" ? "Текстурпак из Modrinth." : "Шейдер из Modrinth."),
    icon: projectType === "resourcepack" ? "image" : "sun",
    iconUrl: h.icon_url || "",
    tag: projectType === "resourcepack" ? "Текстурпак" : "Шейдер",
    downloads: h.downloads || 0,
    apiLoaded: true,
    fromSearch: true
  }));
}

function guessCategoryFromModrinth(categories = []) {
  const set = new Set(categories);
  if (set.has("optimization")) return "optimization";
  if (set.has("worldgen") || set.has("atmosphere") || set.has("audio") || set.has("decoration") || set.has("shaders")) {
    return "visual";
  }
  return "qol";
}

export async function searchModrinthMods(query, versionId, loaderId) {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const facets = JSON.stringify([
    ["project_type:mod"],
    [`versions:${versionId}`],
    [`categories:${loaderId}`]
  ]);
  const url = `${MODRINTH_API}/search?query=${encodeURIComponent(trimmed)}&facets=${encodeURIComponent(facets)}&limit=12&index=relevance`;
  const data = await fetchJson(url);
  const hits = Array.isArray(data?.hits) ? data.hits : [];

  return hits
    .filter((h) => !BLOCKED_SLUGS.has(h.slug))
    .map((h) => ({
      id: `modrinth-${h.project_id}`,
      projectId: h.project_id,
      slug: h.slug,
      name: h.title,
      summary: h.description || "Мод из каталога Modrinth.",
      icon: "extension",
      iconUrl: h.icon_url || "",
      category: guessCategoryFromModrinth(h.categories),
      ramImpactMb: h.categories?.includes("optimization") ? 60 : 120,
      loaders: [loaderId],
      gameVersions: Array.isArray(h.versions) ? h.versions : [versionId],
      side: h.server_side === "unsupported" ? "Клиент" : "Клиент/Сервер",
      downloads: h.downloads || 0,
      apiLoaded: true,
      fromSearch: true
    }));
}

export async function resolveLoaderVersion(versionId, loaderId, versionInfo) {
  const cacheKey = `${loaderId}:${versionId}`;
  if (loaderVersionCache.has(cacheKey)) return loaderVersionCache.get(cacheKey);

  if (loaderId === "fabric") {
    const list = await fetchJson(`${FABRIC_META}/versions/loader/${encodeURIComponent(versionId)}`);
    const stable = list.find((x) => x.loader?.stable) || list[0];
    const ver = stable?.loader?.version || null;
    if (ver) loaderVersionCache.set(cacheKey, ver);
    return ver;
  }

  if (loaderId === "quilt") {
    const list = await fetchJson(`${QUILT_META}/versions/loader/${encodeURIComponent(versionId)}`);
    const stable = list.find((x) => x.loader?.stable) || list[0];
    const ver = stable?.loader?.version || null;
    if (ver) loaderVersionCache.set(cacheKey, ver);
    return ver;
  }

  const mapped = versionInfo?.loaderVersions?.[loaderId] || null;
  if (mapped) loaderVersionCache.set(cacheKey, mapped);
  return mapped;
}

const LOADER_DEP_KEY = {
  fabric: "fabric-loader",
  quilt: "quilt-loader",
  neoforge: "neoforge",
  forge: "forge"
};

function pickBestVersion(versions) {
  if (!Array.isArray(versions) || versions.length === 0) return null;
  return versions.find((v) => v.version_type === "release") || versions.find((v) => v.version_type === "beta") || versions[0];
}

function toEnvField(side, fallback = "required") {
  if (side === "required" || side === "optional" || side === "unsupported") return side;
  return fallback;
}

export async function buildMrpackIndex({
  packName,
  packDescription,
  versionId,
  loaderId,
  versionInfo,
  selectedMods,
  selectedResourcePacks = [],
  selectedShaders = [],
  onProgress
}) {
  const loaderVersion = await resolveLoaderVersion(versionId, loaderId, versionInfo);
  if (!loaderVersion) {
    throw new Error(
      tr(
        `Не удалось получить версию загрузчика ${loaderId} для Minecraft ${versionId}.`,
        `Could not resolve ${loaderId} loader version for Minecraft ${versionId}.`
      )
    );
  }

  const loadersParam = encodeURIComponent(JSON.stringify([loaderId]));
  const gamesParam = encodeURIComponent(JSON.stringify([versionId]));

  const queue = [
    ...selectedMods.map((m) => ({ projectId: m.projectId || m.slug, name: m.name, side: m.side, dir: "mods", useLoader: true, isDep: false })),
    ...selectedResourcePacks.map((r) => ({ projectId: r.projectId || r.slug, name: r.name, side: "Клиент", dir: "resourcepacks", useLoader: false, isDep: false })),
    ...selectedShaders.map((s) => ({ projectId: s.projectId || s.slug, name: s.name, side: "Клиент", dir: "shaderpacks", useLoader: false, isDep: false }))
  ].filter((x) => Boolean(x.projectId));

  const seen = new Set();
  const files = [];
  const skippedMods = [];
  const addedDependencies = [];

  let processed = 0;
  while (queue.length > 0) {
    const batch = queue.splice(0, 6).filter((item) => {
      if (seen.has(item.projectId)) return false;
      seen.add(item.projectId);
      return true;
    });
    if (batch.length === 0) continue;

    const results = await Promise.all(
      batch.map(async (item) => {
        try {
          const query = item.useLoader
            ? `loaders=${loadersParam}&game_versions=${gamesParam}`
            : item.dir === "resourcepacks"
              ? `game_versions=${gamesParam}`
              : "";
          const url = `${MODRINTH_API}/project/${encodeURIComponent(item.projectId)}/version${query ? `?${query}` : ""}`;
          let versions = await fetchJson(url, { useCache: true });
          if ((!versions || versions.length === 0) && item.dir !== "mods") {
            versions = await fetchJson(`${MODRINTH_API}/project/${encodeURIComponent(item.projectId)}/version`, { useCache: true });
          }
          return { item, version: pickBestVersion(versions) };
        } catch {
          return { item, version: null };
        }
      })
    );

    for (const { item, version } of results) {
      processed += 1;
      if (typeof onProgress === "function") {
        onProgress(tr(`Проверка файлов: ${processed} / ${processed + queue.length}...`, `Checking files: ${processed} / ${processed + queue.length}...`));
      }
      if (!version) {
        if (!item.isDep) skippedMods.push(item.name);
        continue;
      }
      const primaryFile = version.files?.find((f) => f.primary) || version.files?.[0];
      if (!primaryFile || !primaryFile.url || !primaryFile.hashes?.sha1 || !primaryFile.hashes?.sha512) {
        if (!item.isDep) skippedMods.push(item.name);
        continue;
      }

      files.push({
        path: `${item.dir}/${primaryFile.filename}`,
        hashes: {
          sha1: primaryFile.hashes.sha1,
          sha512: primaryFile.hashes.sha512
        },
        env: {
          client: toEnvField(item.side === "Сервер" ? "unsupported" : "required", "required"),
          server: toEnvField(item.side === "Клиент" ? "unsupported" : "required", "required")
        },
        downloads: [primaryFile.url],
        fileSize: primaryFile.size || 0
      });

      if (item.isDep) {
        addedDependencies.push(version.name || primaryFile.filename);
      }

      if (item.dir === "mods" && Array.isArray(version.dependencies)) {
        for (const dep of version.dependencies) {
          if (dep.dependency_type === "required" && dep.project_id && !seen.has(dep.project_id)) {
            queue.push({ projectId: dep.project_id, name: dep.project_id, side: "Клиент/Сервер", dir: "mods", useLoader: true, isDep: true });
          }
        }
      }
    }
  }

  const index = {
    formatVersion: 1,
    game: "minecraft",
    versionId: "1.0.0",
    name: packName || "Minecraft Modpack",
    summary: packDescription || "",
    files,
    dependencies: {
      minecraft: versionId,
      [LOADER_DEP_KEY[loaderId]]: loaderVersion
    }
  };

  return {
    index,
    loaderVersion,
    filesCount: files.length,
    skippedMods,
    addedDependencies
  };
}
