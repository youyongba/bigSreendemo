/**
 * Pure domain logic for 农田建设监管大屏（三屏 · 天地图） (/expo/project).
 * Kept free of DOM, Leaflet, Vite asset imports, and side effects for fast unit testing.
 */

export const STATUS_LIST = ['completed', 'in_progress', 'not_started'];

export const STATUS_META = {
  completed: {
    key: 'completed',
    label: '已完工',
    stroke: '#F472B6',
    fill: '#F472B6',
    hex: '#F472B6',
    dotClass: 'bg-pink-400',
    textClass: 'text-pink-300',
    tintClass: 'text-pink-300 bg-pink-500/15 border-pink-400/35',
  },
  in_progress: {
    key: 'in_progress',
    label: '施工中',
    stroke: '#FACC15',
    fill: '#FACC15',
    hex: '#FACC15',
    dotClass: 'bg-yellow-400',
    textClass: 'text-yellow-300',
    tintClass: 'text-yellow-300 bg-yellow-500/15 border-yellow-400/35',
  },
  not_started: {
    key: 'not_started',
    label: '未进场',
    stroke: '#FB923C',
    fill: '#FB923C',
    hex: '#FB923C',
    dotClass: 'bg-orange-400',
    textClass: 'text-orange-300',
    tintClass: 'text-orange-300 bg-orange-500/15 border-orange-400/35',
  },
};

export const DEFAULT_CITY_NAME = '长春市';
export const DEFAULT_CITY_CENTER = [43.886841, 125.324501];

export const TRACK_COLORS = ['#38BDF8', '#A78BFA', '#2EE69A', '#F472B6'];
export const MAX_PATROL_TRACKS = 4;
export const MAX_ACCURACY_METERS = 20;

export const ALLOWED_GEOMETRY_TYPES = new Set([
  'Polygon',
  'MultiPolygon',
  'LineString',
  'MultiLineString',
]);

export function getTodayIso(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(baseIso, deltaDays) {
  const parts = String(baseIso || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return getTodayIso();
  }
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
  return getTodayIso(dt);
}

export function isExpoRoute(pathname = '', hash = '') {
  const cleanPath = String(pathname || '').replace(/\/+$/, '');
  if (cleanPath === '/expo/project' || cleanPath.startsWith('/expo/project/')) {
    return true;
  }
  const cleanHash = String(hash || '');
  return cleanHash === '#/expo/project' || cleanHash.startsWith('#/expo/project?') || cleanHash.startsWith('#/expo/project/');
}

export function parseExpoQuery(search = '', hash = '') {
  const merged = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const hashStr = String(hash || '');
  const qIdx = hashStr.indexOf('?');
  if (qIdx >= 0) {
    const hashParams = new URLSearchParams(hashStr.slice(qIdx + 1));
    for (const [k, v] of hashParams.entries()) {
      if (!merged.has(k)) merged.set(k, v);
    }
  }

  const readStr = (key) => {
    const v = merged.get(key);
    if (v === null) return null;
    const trimmed = v.trim();
    return trimmed.length ? trimmed : null;
  };

  const queryAutoRaw = readStr('queryAuto');
  const enableIngestRaw = readStr('enableIngest');
  const hasLoopRaw = readStr('hasLoop');

  return {
    year: readStr('year'),
    projectTypeCode: readStr('projectTypeCode'),
    projectId: readStr('projectId'),
    areaId: readStr('areaId'),
    blockId: readStr('blockId'),
    queryAuto: queryAutoRaw === '1' || queryAutoRaw === 'true',
    typeCodeUnion: readStr('typeCodeUnion'),
    enableIngest: enableIngestRaw === '1' || enableIngestRaw === 'true',
    hasLoop:
      hasLoopRaw === null
        ? null
        : !(hasLoopRaw === '0' || hasLoopRaw === 'false'),
  };
}

export function buildExpoQuery({
  year,
  projectTypeCode,
  projectId,
  areaId,
  blockId,
  enableIngest = false,
  hasLoop = true,
}) {
  const sp = new URLSearchParams();
  if (year) sp.set('year', String(year));
  if (projectTypeCode) sp.set('projectTypeCode', String(projectTypeCode));
  if (projectId) sp.set('projectId', String(projectId));
  if (areaId) sp.set('areaId', String(areaId));
  if (blockId) sp.set('blockId', String(blockId));
  if (enableIngest) sp.set('enableIngest', '1');
  if (hasLoop === false) sp.set('hasLoop', '0');
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export function shouldFocusDefaultCity(query) {
  return Boolean(
    !query?.projectId && !query?.areaId && !query?.blockId && !query?.queryAuto
  );
}

function findProjectByIds(projects, { projectId, areaId, blockId }) {
  if (blockId) {
    for (const p of projects) {
      for (const a of p.areas || []) {
        if ((a.blocks || []).some((b) => String(b.id) === String(blockId))) {
          return { project: p, area: a, blockId: String(blockId) };
        }
      }
    }
  }
  if (areaId) {
    for (const p of projects) {
      const a = (p.areas || []).find((item) => String(item.id) === String(areaId));
      if (a) return { project: p, area: a, blockId: null };
    }
  }
  if (projectId) {
    const p = projects.find((item) => String(item.id) === String(projectId));
    if (p) return { project: p, area: null, blockId: null };
  }
  return null;
}

/**
 * Resolves the 5-level cascade: 年度 → 项目类型 → 项目 → 项目区 → 标段.
 * Supports upward parent inference when a deep link specifies projectId/areaId/blockId
 * without parent codes (e.g. ?year=2025&projectId=20), and strict top-down reset when
 * callers pass null for lower levels.
 */
export function resolveCascadeSelection(catalog, desired = {}, { inferParents = false } = {}) {
  const years = (catalog?.years || []).map(String);
  const projectTypes = catalog?.projectTypes || [];
  const allProjects = catalog?.projects || [];

  let targetYear = desired.year ? String(desired.year) : null;
  let targetType = desired.projectTypeCode ? String(desired.projectTypeCode) : null;
  let targetProjectId = desired.projectId ? String(desired.projectId) : null;
  let targetAreaId = desired.areaId ? String(desired.areaId) : null;
  let targetBlockId = desired.blockId ? String(desired.blockId) : null;

  if (inferParents && (targetProjectId || targetAreaId || targetBlockId)) {
    const scoped = targetYear
      ? allProjects.filter((p) => String(p.year) === targetYear)
      : allProjects;
    const hit =
      findProjectByIds(scoped, {
        projectId: targetProjectId,
        areaId: targetAreaId,
        blockId: targetBlockId,
      }) ||
      findProjectByIds(allProjects, {
        projectId: targetProjectId,
        areaId: targetAreaId,
        blockId: targetBlockId,
      });

    if (hit) {
      if (!targetYear) targetYear = String(hit.project.year);
      if (!targetType && String(hit.project.year) === targetYear) {
        targetType = String(hit.project.projectTypeCode);
      }
      if (!targetProjectId) targetProjectId = String(hit.project.id);
      if (!targetAreaId && hit.area) targetAreaId = String(hit.area.id);
    }
  }

  const year = years.includes(targetYear) ? targetYear : years[0] || null;
  const projectTypeCode = projectTypes.some((t) => String(t.code) === targetType)
    ? targetType
    : projectTypes[0]?.code || null;

  const projects =
    year && projectTypeCode
      ? allProjects.filter(
          (p) => String(p.year) === year && String(p.projectTypeCode) === projectTypeCode
        )
      : [];

  const project =
    projects.find((p) => String(p.id) === targetProjectId) || projects[0] || null;

  const areas = project?.areas || [];
  const area = areas.find((a) => String(a.id) === targetAreaId) || areas[0] || null;

  const blocks = area?.blocks || [];
  const block = blocks.find((b) => String(b.id) === targetBlockId) || blocks[0] || null;

  let emptyReason = null;
  if (!year) emptyReason = '暂无可选建设年度';
  else if (!projectTypeCode) emptyReason = '当前年度暂无项目类型';
  else if (!project) emptyReason = '当前年度及类型下暂无项目数据';
  else if (!area) emptyReason = '该项目下暂无项目区数据';
  else if (!block) emptyReason = '该项目区下暂无标段数据';

  return {
    year,
    projectTypeCode,
    projectId: project ? String(project.id) : null,
    areaId: area ? String(area.id) : null,
    blockId: block ? String(block.id) : null,
    options: {
      years,
      projectTypes,
      projects,
      areas,
      blocks,
    },
    current: {
      project,
      area,
      block,
    },
    emptyReason,
  };
}

export function findAutoLocateTarget(block, typeCodeUnion) {
  if (!block || !typeCodeUnion) return null;
  const code = String(typeCodeUnion).trim();
  if (!code) return null;
  const feature = (block.features || []).find(
    (f) => String(f.typeCodeUnion || '').trim() === code
  );
  if (!feature) return null;
  return {
    feature,
    shouldTriggerQualityAlert: Boolean(feature.hasPendingQualityDefect),
  };
}

export function getStatusCheckboxState(selectedStatuses) {
  const set = new Set(selectedStatuses || []);
  const count = STATUS_LIST.filter((s) => set.has(s)).length;
  return {
    checked: count === STATUS_LIST.length,
    indeterminate: count > 0 && count < STATUS_LIST.length,
    count,
  };
}

export function toggleAllStatuses(selectedStatuses) {
  const { checked } = getStatusCheckboxState(selectedStatuses);
  return checked ? [] : [...STATUS_LIST];
}

export function toggleSingleStatus(selectedStatuses, statusKey) {
  if (!STATUS_LIST.includes(statusKey)) return [...(selectedStatuses || [])];
  const set = new Set(selectedStatuses || []);
  if (set.has(statusKey)) set.delete(statusKey);
  else set.add(statusKey);
  return STATUS_LIST.filter((s) => set.has(s));
}

/**
 * Unified non-destructive style calculation for engineering GIS features (Section 4.4).
 * Ensures hover, selection, category highlight, and quality alert flash cleanly compose and restore.
 */
export function computeFeatureVisualState(
  feature,
  {
    selectedStatuses = STATUS_LIST,
    highlightedCategory = 'ALL',
    hoveredCode = null,
    selectedCode = null,
    qualityAlertActive = false,
    alertFlashOn = false,
    showLabels = false,
  } = {}
) {
  const statusKey = STATUS_META[feature?.status] ? feature.status : 'not_started';
  const meta = STATUS_META[statusKey];
  const visible = Array.isArray(selectedStatuses) && selectedStatuses.includes(statusKey);
  const code = feature?.typeCodeUnion || feature?.id;
  const geomType = feature?.geometry?.type || 'Polygon';
  const isPolyline = geomType === 'LineString' || geomType === 'MultiLineString';

  if (!visible) {
    return {
      visible: false,
      strokeColor: meta.stroke,
      fillColor: meta.fill,
      weight: isPolyline ? 4 : 2,
      opacity: 0,
      fillOpacity: 0,
      dashArray: null,
      dimmed: false,
      isAlerting: false,
      isHighlighted: false,
      showLabel: false,
    };
  }

  const hasCategoryFilter =
    Boolean(highlightedCategory) && highlightedCategory !== 'ALL';
  const matchesCategory = !hasCategoryFilter || feature?.category === highlightedCategory;
  const dimmed = hasCategoryFilter && !matchesCategory;
  const isHovered = Boolean(hoveredCode && code === hoveredCode);
  const isSelected = Boolean(selectedCode && code === selectedCode);
  const isAlerting = Boolean(qualityAlertActive && feature?.hasPendingQualityDefect);

  let strokeColor = meta.stroke;
  let fillColor = meta.fill;
  let weight = isPolyline ? 5 : 2.2;
  let opacity = dimmed ? 0.2 : 0.94;
  let fillOpacity = isPolyline ? 0 : dimmed ? 0.08 : 0.36;
  let dashArray = statusKey === 'not_started' && !isPolyline ? '6 4' : null;

  if (hasCategoryFilter && matchesCategory) {
    weight = isPolyline ? 6.5 : 3;
    fillOpacity = isPolyline ? 0 : 0.52;
  }

  if (isAlerting) {
    strokeColor = alertFlashOn ? '#FF4D4F' : '#EF4444';
    fillColor = '#EF4444';
    weight = isPolyline ? (alertFlashOn ? 7.5 : 5.5) : alertFlashOn ? 3.8 : 2.6;
    opacity = alertFlashOn ? 1 : 0.72;
    fillOpacity = isPolyline ? 0 : alertFlashOn ? 0.62 : 0.26;
    dashArray = null;
  }

  if (isSelected) {
    strokeColor = '#FFFFFF';
    weight = isPolyline ? 7.5 : 3.6;
    opacity = 1;
    fillOpacity = isPolyline ? 0 : Math.max(fillOpacity, 0.56);
    dashArray = null;
  } else if (isHovered) {
    strokeColor = '#F0FDF9';
    weight = isPolyline ? 7 : 3.4;
    opacity = 1;
    fillOpacity = isPolyline ? 0 : Math.max(fillOpacity, 0.54);
  }

  return {
    visible: true,
    strokeColor,
    fillColor,
    weight,
    opacity,
    fillOpacity,
    dashArray,
    dimmed,
    isAlerting,
    isHighlighted: isHovered || isSelected || (hasCategoryFilter && matchesCategory),
    showLabel: Boolean(showLabels) && !dimmed,
  };
}

export function filterFeaturesBySearch(features, keyword) {
  const list = Array.isArray(features) ? features : [];
  const q = String(keyword || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter((f) => {
    const haystack = [f.name, f.typeCodeUnion, f.category, f.spec]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function capProgressPercent(raw) {
  if (raw === null || raw === undefined || raw === '') {
    return { displayText: '—', rawValue: null, barPercent: 0, isOver: false };
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    return { displayText: '—', rawValue: null, barPercent: 0, isOver: false };
  }
  const rounded = Math.round(num * 10) / 10;
  return {
    displayText: `${rounded}%`,
    rawValue: rounded,
    barPercent: Math.max(0, Math.min(100, rounded)),
    isOver: rounded > 100,
  };
}

export function formatYuan(amount) {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  const isInt = Math.abs(num - Math.round(num)) < 0.005;
  const formatted = isInt
    ? Math.round(num).toLocaleString('en-US')
    : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${formatted} 元`;
}

export function shouldShowIngestButton({ block, isIngested, enableIngestOverride = false }) {
  if (!block || isIngested) return false;
  return Boolean(block.canIngest || enableIngestOverride);
}

function hasValidCoordinates(geometry) {
  if (!geometry || !ALLOWED_GEOMETRY_TYPES.has(geometry.type)) return false;
  const coords = geometry.coordinates;
  if (!Array.isArray(coords) || coords.length === 0) return false;

  const isPair = (pt) =>
    Array.isArray(pt) &&
    pt.length >= 2 &&
    typeof pt[0] === 'number' &&
    typeof pt[1] === 'number' &&
    Number.isFinite(pt[0]) &&
    Number.isFinite(pt[1]);

  if (geometry.type === 'LineString') {
    return coords.length >= 2 && coords.every(isPair);
  }
  if (geometry.type === 'Polygon') {
    return Array.isArray(coords[0]) && coords[0].length >= 3 && coords[0].every(isPair);
  }
  if (geometry.type === 'MultiLineString') {
    return coords.some((line) => Array.isArray(line) && line.length >= 2 && line.every(isPair));
  }
  if (geometry.type === 'MultiPolygon') {
    return coords.some(
      (poly) =>
        Array.isArray(poly) &&
        Array.isArray(poly[0]) &&
        poly[0].length >= 3 &&
        poly[0].every(isPair)
    );
  }
  return false;
}

/**
 * F36 pre-ingestion guard: checks layer readiness, non-empty features, and complete GIS attributes.
 * Never throws on missing/null structures.
 */
export function validateBlockForIngestion({ block, layerReady, features } = {}) {
  if (!block) {
    return { valid: false, message: '未选中有效标段，无法执行入库操作。' };
  }
  if (!layerReady) {
    return { valid: false, message: '标段工程 GIS 图层尚未加载完成，请稍后重试。' };
  }
  if (!Array.isArray(features) || features.length === 0) {
    return { valid: false, message: '当前标段无工程要素数据，禁止提交入库。' };
  }

  for (let i = 0; i < features.length; i += 1) {
    const f = features[i];
    if (!f || typeof f !== 'object') {
      return { valid: false, message: `第 ${i + 1} 条工程要素数据异常，无法入库。` };
    }
    if (!String(f.name || '').trim()) {
      return { valid: false, message: `第 ${i + 1} 条工程要素缺少工程名称，请补全后再入库。` };
    }
    if (!String(f.typeCodeUnion || '').trim()) {
      return {
        valid: false,
        message: `工程「${f.name}」缺少联合工程编码（typeCodeUnion），请补全后再入库。`,
      };
    }
    if (!hasValidCoordinates(f.geometry)) {
      return {
        valid: false,
        message: `工程「${f.name}」的空间几何数据不完整，无法入库。`,
      };
    }
  }

  return { valid: true, message: '' };
}

export function filterPointsByAccuracy(points, maxAccuracy = MAX_ACCURACY_METERS) {
  if (!Array.isArray(points)) return [];
  return points.filter(
    (p) =>
      p &&
      typeof p.lat === 'number' &&
      typeof p.lng === 'number' &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lng) &&
      typeof p.accuracy === 'number' &&
      Number.isFinite(p.accuracy) &&
      p.accuracy <= maxAccuracy
  );
}

/**
 * F43–F46 combined patrol track filtering with accuracy <= 20m and max 4 tracks cap.
 */
export function selectPatrolTracks({
  tracks = [],
  startDate = '',
  endDate = '',
  supervisorId = 'ALL',
  regulatorId = 'NONE',
  maxTracks = MAX_PATROL_TRACKS,
  maxAccuracy = MAX_ACCURACY_METERS,
} = {}) {
  const list = Array.isArray(tracks) ? tracks : [];
  const inRange = list.filter((t) => {
    if (!t || !t.date) return false;
    if (startDate && t.date < startDate) return false;
    if (endDate && t.date > endDate) return false;
    return true;
  });

  const matched = [];
  for (const t of inRange) {
    if (t.role === 'supervisor') {
      if (supervisorId === 'NONE') continue;
      if (supervisorId !== 'ALL' && String(t.personId) !== String(supervisorId)) continue;
      matched.push(t);
    } else if (t.role === 'regulator') {
      if (regulatorId === 'NONE') continue;
      if (regulatorId !== 'ALL' && String(t.personId) !== String(regulatorId)) continue;
      matched.push(t);
    }
  }

  // Deterministic order: supervisors first, then regulators, newest date first, then id.
  matched.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'supervisor' ? -1 : 1;
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return String(a.id).localeCompare(String(b.id));
  });

  let rawPointsCount = 0;
  let validPointsCount = 0;
  const usable = [];
  for (const t of matched) {
    const raw = Array.isArray(t.points) ? t.points : [];
    const valid = filterPointsByAccuracy(raw, maxAccuracy);
    rawPointsCount += raw.length;
    validPointsCount += valid.length;
    if (valid.length >= 2) {
      usable.push({ ...t, points: valid });
    }
  }

  const totalMatched = usable.length;
  const wasCapped = totalMatched > maxTracks;
  const visibleTracks = usable.slice(0, maxTracks).map((t, idx) => ({
    ...t,
    color: TRACK_COLORS[idx % TRACK_COLORS.length],
  }));

  return {
    visibleTracks,
    totalMatched,
    wasCapped,
    droppedCount: Math.max(0, totalMatched - visibleTracks.length),
    rawPointsCount,
    validPointsCount,
  };
}

export function computeLegendOffset({ leftOpen, isWide = false } = {}) {
  if (!leftOpen) return 86;
  return isWide ? 316 : 288;
}

export function clampOverlayPosition({
  x,
  y,
  width,
  height,
  containerWidth,
  containerHeight,
  padding = 12,
  leftInset = 0,
  rightInset = 0,
  topInset = 12,
  bottomInset = 72,
}) {
  const minX = leftInset + padding;
  const maxX = Math.max(minX, containerWidth - rightInset - width - padding);
  const minY = topInset;
  const maxY = Math.max(minY, containerHeight - bottomInset - height - padding);

  // Prefer placing to the upper-right of the clicked anchor point, flip left if tight.
  let targetX = x + 34;
  if (targetX + width > containerWidth - rightInset - padding) {
    targetX = x - width - 34;
  }
  let targetY = y - Math.round(height * 0.42);

  return {
    left: Math.round(Math.min(maxX, Math.max(minX, targetX))),
    top: Math.round(Math.min(maxY, Math.max(minY, targetY))),
  };
}

export function getFeatureBoundsCoords(feature) {
  const geom = feature?.geometry;
  if (!geom || !Array.isArray(geom.coordinates)) return [];
  const pairs = [];
  const collect = (arr) => {
    if (!Array.isArray(arr) || arr.length === 0) return;
    if (typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      pairs.push([arr[1], arr[0]]);
    } else {
      for (const item of arr) collect(item);
    }
  };
  collect(geom.coordinates);
  return pairs;
}

export function getFeatureCenter(feature) {
  const pairs = getFeatureBoundsCoords(feature);
  if (pairs.length === 0) return [...DEFAULT_CITY_CENTER];
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of pairs) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
}

export function groupWorkersByCrew(workers) {
  const list = Array.isArray(workers) ? workers : [];
  const map = new Map();
  for (const w of list) {
    const crewName = w.crewName || '未分组班组';
    if (!map.has(crewName)) map.set(crewName, []);
    map.get(crewName).push(w);
  }
  return Array.from(map.entries()).map(([crewName, members]) => ({
    crewName,
    members,
  }));
}
