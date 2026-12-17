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
  { key: 'photo_omission', label: '拍照遗漏', color: '#F59E0B' },
  { key: 'schedule_lag', label: '进度滞后', color: '#FB923C' },
  { key: 'overdue_fix', label: '超期整改', color: '#F43F5E' },
];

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

export function parseScreen4Query(search = '', hash = '') {
  let raw = String(search || '');
  if (!raw && String(hash || '').includes('?')) {
    raw = String(hash).slice(String(hash).indexOf('?'));
  }
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  return {
    year: params.get('year') || null,
    projectType: params.get('projectType') || null,
    projectId: params.get('projectId') || null,
    areaId: params.get('areaId') || null,
    blockId: params.get('blockId') || null,
  };
}

/**
 * Resolves the 5-level cascade: year -> projectType -> projectId -> areaId -> blockId.
 * When a parent changes, lower levels gracefully snap to the first valid option.
 */
export function resolveScreen4Cascade(catalog, selection = {}) {
  const projects = Array.isArray(catalog?.projects) ? catalog.projects : [];
  const years = Array.from(new Set(projects.map((p) => String(p.year)))).sort((a, b) => b.localeCompare(a));
  const year = years.includes(String(selection.year || '')) ? String(selection.year) : (years[0] || null);

  const byYear = projects.filter((p) => String(p.year) === year);
  const projectTypes = Array.from(new Set(byYear.map((p) => p.projectType)));
  const projectType = projectTypes.includes(selection.projectType)
    ? selection.projectType
    : (projectTypes[0] || null);

  const projectOptions = byYear.filter((p) => p.projectType === projectType);
  const project =
    projectOptions.find((p) => String(p.id) === String(selection.projectId || '')) ||
    projectOptions[0] ||
    null;

  const areaOptions = Array.isArray(project?.areas) ? project.areas : [];
  const area =
    areaOptions.find((a) => String(a.id) === String(selection.areaId || '')) ||
    areaOptions[0] ||
    null;

  const blockOptions = Array.isArray(area?.blocks) ? area.blocks : [];
  const block =
    blockOptions.find((b) => String(b.id) === String(selection.blockId || '')) ||
    blockOptions[0] ||
    null;

  return {
    selection: {
      year,
      projectType,
      projectId: project ? String(project.id) : null,
      areaId: area ? String(area.id) : null,
      blockId: block ? String(block.id) : null,
    },
    options: {
      years,
      projectTypes,
      projects: projectOptions,
      areas: areaOptions,
      blocks: blockOptions,
    },
    project,
    area,
    block,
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

export function toggleAllWarnings(selectedWarnings = []) {
  const all = WARNING_TYPES.map((w) => w.key);
  const allOn = all.every((k) => selectedWarnings.includes(k));
  return allOn ? [] : all;
}

export function toggleSingleWarning(selectedWarnings = [], key) {
  const all = WARNING_TYPES.map((w) => w.key);
  if (!all.includes(key)) return [...selectedWarnings];
  const set = new Set(selectedWarnings);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return all.filter((k) => set.has(k));
}

export function filterEngineeringFeatures(features = [], { statuses = STATUS_KEYS, category = 'ALL' } = {}) {
  const statusSet = new Set(statuses);
  return features.filter((f) => {
    if (!statusSet.has(f.status)) return false;
    if (category && category !== 'ALL' && f.category !== category) return false;
    return true;
  });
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
