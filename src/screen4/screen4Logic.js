/**
 * Pure domain logic for 第四屏 · 辽源市农田建设数字管理平台 (/screen4).
 * Completely isolated from the first screen (/) and third screen (/expo/project).
 */

export const SCREEN4_PATH = '/screen4';
export const SCREEN4_TITLE = '辽源市农田建设数字管理平台';

export const STATUS_KEYS = ['completed', 'in_progress', 'not_started'];

export const STATUS_CONFIG = {
  completed: { key: 'completed', label: '已完工', color: '#F046A8' },
  in_progress: { key: 'in_progress', label: '施工中', color: '#FACC15' },
  not_started: { key: 'not_started', label: '未进场', color: '#F97316' },
};

export const WARNING_TYPES = [
  {
    key: 'self_check',
    label: '自检',
    shortTag: '自',
    color: '#F59E0B',
    ruleHint: '任一工序自检不合格且未整改或监理未审核',
  },
  {
    key: 'parallel_check',
    label: '平检',
    shortTag: '平',
    color: '#FB923C',
    ruleHint: '任一工序平检不合格且未整改或监理未审核',
  },
  {
    key: 'quality_inspection',
    label: '质量巡查',
    shortTag: '巡',
    color: '#F43F5E',
    ruleHint: '质量巡查不合格且未整改或监理未审核',
  },
];

export const WARNING_KEYS = WARNING_TYPES.map((w) => w.key);

export const BOUNDARY_COLOR = '#18E5F5';
export const PLANNING_COLOR = '#5CF28D';

export function isScreen4Route(pathname = '', hash = '') {
  const cleanPath = String(pathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  if (cleanPath === SCREEN4_PATH || cleanPath.startsWith(`${SCREEN4_PATH}/`)) {
    return true;
  }
  const cleanHash = String(hash || '').trim();
  return (
    cleanHash === `#${SCREEN4_PATH}` ||
    cleanHash.startsWith(`#${SCREEN4_PATH}?`) ||
    cleanHash.startsWith(`#${SCREEN4_PATH}/`)
  );
}

export function normalizeRegionCode(code) {
  if (code === null || code === undefined) return '';
  const trimmed = String(code).trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower === 'null' || lower === 'undefined' || lower === 'none' || trimmed === '0') {
    return '';
  }
  return trimmed;
}

export function parseScreen4Query(search = '', hash = '') {
  let raw = String(search || '');
  if (!raw && String(hash || '').includes('?')) {
    raw = String(hash).slice(String(hash).indexOf('?'));
  }
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  const hasRegionParam = params.has('regionCode') || params.has('areaCode') || params.has('adcode');
  const rawRegion = params.get('regionCode') ?? params.get('areaCode') ?? params.get('adcode');
  return {
    projectId: params.get('projectId') || null,
    areaId: params.get('areaId') || params.get('projectAreaId') || null,
    blockId: params.get('blockId') || null,
    engineeringId: params.get('engineeringId') || params.get('featureId') || 'ALL',
    regionCode: hasRegionParam ? normalizeRegionCode(rawRegion) : null,
  };
}

/**
 * Looks up a GeoJSON administrative feature by region code (adcode).
 * Supports exact 6-digit district/city codes and 9/12-digit GB codes matched to their 6-digit prefix.
 * Returns null when regionCode is empty or does not match any known region.
 */
export function findRegionFeatureByCode(regionCode, cityGeoMap = {}, provinceGeoJson = null) {
  const code = normalizeRegionCode(regionCode);
  if (!code) return null;

  const candidates = [code];
  if (/^\d{7,}$/.test(code)) {
    candidates.push(code.slice(0, 6));
  }

  for (const target of candidates) {
    // 1. District / county level across all cities
    for (const [cityName, geo] of Object.entries(cityGeoMap || {})) {
      const features = Array.isArray(geo?.features) ? geo.features : [];
      const hit = features.find((f) => String(f?.properties?.adcode ?? f?.properties?.code ?? '') === target);
      if (hit) {
        return {
          level: 'district',
          cityName,
          adcode: String(hit.properties?.adcode ?? target),
          name: hit.properties?.name || '',
          feature: hit,
        };
      }
    }

    // 2. City / prefecture level
    const cityFeatures = Array.isArray(provinceGeoJson?.features) ? provinceGeoJson.features : [];
    const cityHit = cityFeatures.find(
      (f) => String(f?.properties?.adcode ?? f?.properties?.code ?? '') === target
    );
    if (cityHit) {
      return {
        level: 'city',
        cityName: cityHit.properties?.name || '',
        adcode: String(cityHit.properties?.adcode ?? target),
        name: cityHit.properties?.name || '',
        feature: cityHit,
      };
    }

    // 3. Province level (Jilin: 220000)
    if (target === '220000' && cityFeatures.length > 0) {
      return {
        level: 'province',
        cityName: '辽源市',
        adcode: '220000',
        name: '吉林省',
        feature: provinceGeoJson,
      };
    }
  }

  return null;
}

export function hasProjectAreas(project) {
  return Array.isArray(project?.areas) && project.areas.length > 0;
}

/**
 * Resolves the adaptive cascade:
 * - When project has areas: projectId -> areaId -> blockId -> engineeringId
 * - When project has no areas: projectId -> blockId -> engineeringId
 * On initial load (or after changing a parent), engineeringId defaults to 'ALL' so every
 * engineering coordinate under the first block (of the first area, if present) is displayed.
 */
export function resolveScreen4Cascade(catalog, selection = {}) {
  const projectOptions = Array.isArray(catalog?.projects) ? catalog.projects : [];
  const project =
    projectOptions.find((p) => String(p.id) === String(selection.projectId || '')) ||
    projectOptions[0] ||
    null;

  const hasAreas = hasProjectAreas(project);
  const areaOptions = hasAreas ? project.areas : [];
  const area = hasAreas
    ? areaOptions.find((a) => String(a.id) === String(selection.areaId || '')) || areaOptions[0] || null
    : null;

  const blockOptions = hasAreas
    ? (Array.isArray(area?.blocks) ? area.blocks : [])
    : (Array.isArray(project?.blocks) ? project.blocks : []);
  const block =
    blockOptions.find((b) => String(b.id) === String(selection.blockId || '')) ||
    blockOptions[0] ||
    null;

  const engineeringOptions = Array.isArray(block?.engineeringFeatures) ? block.engineeringFeatures : [];
  const requestedEngId = String(selection.engineeringId ?? 'ALL');
  const engineering =
    requestedEngId && requestedEngId !== 'ALL'
      ? engineeringOptions.find((f) => String(f.id) === requestedEngId) || null
      : null;
  const engineeringId = engineering ? String(engineering.id) : 'ALL';

  return {
    hasAreas,
    selection: {
      projectId: project ? String(project.id) : null,
      areaId: area ? String(area.id) : null,
      blockId: block ? String(block.id) : null,
      engineeringId,
    },
    options: {
      projects: projectOptions,
      areas: areaOptions,
      blocks: blockOptions,
      engineerings: engineeringOptions,
    },
    project,
    area,
    block,
    engineering,
  };
}

export function computeBlockProgress(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { total: 0, completed: 0, percent: 0 };
  }
  let total = 0;
  let completed = 0;
  for (const item of items) {
    const t = Math.max(0, Number(item?.total) || 0);
    const c = Math.max(0, Math.min(t, Number(item?.completed) || 0));
    total += t;
    completed += c;
  }
  if (total <= 0) return { total: 0, completed: 0, percent: 0 };
  return {
    total,
    completed,
    percent: Math.round((completed / total) * 100),
  };
}

export function getStatusMasterState(selectedStatuses = []) {
  const valid = selectedStatuses.filter((k) => STATUS_KEYS.includes(k));
  const uniqueCount = new Set(valid).size;
  return {
    checked: uniqueCount === STATUS_KEYS.length,
    indeterminate: uniqueCount > 0 && uniqueCount < STATUS_KEYS.length,
  };
}

export function toggleAllStatuses(selectedStatuses = []) {
  const { checked } = getStatusMasterState(selectedStatuses);
  return checked ? [] : [...STATUS_KEYS];
}

export function toggleSingleStatus(selectedStatuses = [], key) {
  if (!STATUS_KEYS.includes(key)) return [...selectedStatuses];
  const set = new Set(selectedStatuses);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return STATUS_KEYS.filter((k) => set.has(k));
}

export function getWarningMasterState(selectedWarnings = []) {
  const valid = selectedWarnings.filter((k) => WARNING_KEYS.includes(k));
  const uniqueCount = new Set(valid).size;
  return {
    checked: uniqueCount === WARNING_KEYS.length && WARNING_KEYS.length > 0,
    indeterminate: uniqueCount > 0 && uniqueCount < WARNING_KEYS.length,
  };
}

export function toggleAllWarnings(selectedWarnings = []) {
  const { checked } = getWarningMasterState(selectedWarnings);
  return checked ? [] : [...WARNING_KEYS];
}

export function toggleSingleWarning(selectedWarnings = [], key) {
  if (!WARNING_KEYS.includes(key)) return [...selectedWarnings];
  const set = new Set(selectedWarnings);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return WARNING_KEYS.filter((k) => set.has(k));
}

export function filterEngineeringFeatures(
  features = [],
  { statuses = STATUS_KEYS, category = 'ALL', engineeringId = 'ALL' } = {}
) {
  const statusSet = new Set(statuses);
  const targetEng = engineeringId ? String(engineeringId) : 'ALL';
  return features.filter((f) => {
    if (targetEng !== 'ALL' && String(f.id) !== targetEng) return false;
    if (!statusSet.has(f.status)) return false;
    if (category && category !== 'ALL' && f.category !== category) return false;
    return true;
  });
}

export function getFeatureCenter(feature) {
  if (Array.isArray(feature?.centerLatLng) && feature.centerLatLng.length === 2) {
    return feature.centerLatLng;
  }
  const coords = Array.isArray(feature?.coords) ? feature.coords : [];
  if (coords.length === 0) return [42.68, 125.45];
  if (coords.length === 1) return coords[0];
  const mid = coords[Math.floor(coords.length / 2)];
  return [Number(mid[0]), Number(mid[1])];
}

export function formatCoord(latLng) {
  if (!Array.isArray(latLng) || latLng.length < 2) return '--';
  const lat = Number(latLng[0]);
  const lng = Number(latLng[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '--';
  return `${lng.toFixed(4)}°E, ${lat.toFixed(4)}°N`;
}

/**
 * A QA check record triggers a warning iff:
 * result === 'unqualified' AND (rectified !== true OR supervisorReviewed !== true).
 */
export function isRecordPendingWarning(record) {
  if (!record || record.result !== 'unqualified') return false;
  return record.rectified !== true || record.supervisorReviewed !== true;
}

export function getPendingStatusLabel(record) {
  if (!record) return '';
  if (record.rectified !== true) return '未整改';
  if (record.supervisorReviewed !== true) return '监理未审核';
  return '已闭环';
}

function buildWarningEntry(type, feature, matches) {
  const hasUnrectified = matches.some((m) => m.rectified !== true);
  const hasUnreviewed = matches.some((m) => m.supervisorReviewed !== true);
  const statusLabel = hasUnrectified ? '未整改' : '监理未审核';
  const sorted = [...matches].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const primary = sorted[0];
  const extraCount = sorted.length - 1;
  const triggerText =
    extraCount > 0 ? `${primary.name} 等${sorted.length}项` : (primary.name || '检验不合格');
  return {
    id: `${type}:${feature.id}`,
    type,
    featureId: String(feature.id),
    featureCode: feature.code || '--',
    featureName: feature.name || '未命名工程',
    category: feature.category || '--',
    township: feature.township || '',
    latLng: getFeatureCenter(feature),
    statusLabel,
    hasUnrectified,
    hasUnreviewed,
    triggerText,
    latestDate: primary.date || '--',
    summary: primary.issue || '存在不合格项，待整改复核。',
    details: sorted,
  };
}

/**
 * Computes the three warning groups directly from engineering feature QA records,
 * deduplicated to one entry per engineering feature per warning category:
 * - self_check: >= 1 process with selfCheck unqualified AND (!rectified || !supervisorReviewed)
 * - parallel_check: >= 1 process with parallelCheck unqualified AND (!rectified || !supervisorReviewed)
 * - quality_inspection: >= 1 qualityInspection unqualified AND (!rectified || !supervisorReviewed)
 */
export function computeWarningGroups(features = []) {
  const groups = {
    self_check: [],
    parallel_check: [],
    quality_inspection: [],
  };
  if (!Array.isArray(features)) return groups;

  for (const feature of features) {
    if (!feature) continue;
    const processes = Array.isArray(feature.processes) ? feature.processes : [];
    const selfMatches = [];
    const parallelMatches = [];

    for (const proc of processes) {
      if (isRecordPendingWarning(proc?.selfCheck)) {
        selfMatches.push({
          name: proc.name || '施工工序',
          date: proc.selfCheck.date || '',
          issue: proc.selfCheck.issue || '',
          rectified: proc.selfCheck.rectified === true,
          supervisorReviewed: proc.selfCheck.supervisorReviewed === true,
          statusLabel: getPendingStatusLabel(proc.selfCheck),
        });
      }
      if (isRecordPendingWarning(proc?.parallelCheck)) {
        parallelMatches.push({
          name: proc.name || '施工工序',
          date: proc.parallelCheck.date || '',
          issue: proc.parallelCheck.issue || '',
          rectified: proc.parallelCheck.rectified === true,
          supervisorReviewed: proc.parallelCheck.supervisorReviewed === true,
          statusLabel: getPendingStatusLabel(proc.parallelCheck),
        });
      }
    }

    if (selfMatches.length > 0) {
      groups.self_check.push(buildWarningEntry('self_check', feature, selfMatches));
    }
    if (parallelMatches.length > 0) {
      groups.parallel_check.push(buildWarningEntry('parallel_check', feature, parallelMatches));
    }

    const inspections = Array.isArray(feature.qualityInspections) ? feature.qualityInspections : [];
    const qualityMatches = [];
    for (const insp of inspections) {
      if (isRecordPendingWarning(insp)) {
        qualityMatches.push({
          name: insp.name || '质量巡查',
          date: insp.date || '',
          inspector: insp.inspector || '',
          issue: insp.issue || '',
          rectified: insp.rectified === true,
          supervisorReviewed: insp.supervisorReviewed === true,
          statusLabel: getPendingStatusLabel(insp),
        });
      }
    }
    if (qualityMatches.length > 0) {
      groups.quality_inspection.push(buildWarningEntry('quality_inspection', feature, qualityMatches));
    }
  }

  return groups;
}

export function formatAmountPlain(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '--';
  return `${num.toFixed(2).replace(/\.?0+$/, '')}元`;
}

export function formatAmountWan(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '--';
  return `${(num / 10000).toFixed(2)} 万元`;
}

export function clampPopover(x, y, cardW, cardH, viewW, viewH, insets = {}) {
  const leftMin = insets.left ?? 16;
  const rightMin = insets.right ?? 16;
  const topMin = insets.top ?? 16;
  const bottomMin = insets.bottom ?? 16;
  const maxX = Math.max(leftMin, viewW - cardW - rightMin);
  const maxY = Math.max(topMin, viewH - cardH - bottomMin);
  return {
    x: Math.round(Math.min(Math.max(x + 14, leftMin), maxX)),
    y: Math.round(Math.min(Math.max(y - cardH / 2, topMin), maxY)),
  };
}
