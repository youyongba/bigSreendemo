import { filterPointsByAccuracy, getFeatureCenter, MAX_ACCURACY_METERS } from './expoLogic.js';

const INGEST_STORAGE_KEY = 'expo_ingested_blocks_v1';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function loadIngestedBlockIds() {
  try {
    const raw = window.localStorage.getItem(INGEST_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed.map(String));
    return new Set();
  } catch {
    return new Set();
  }
}

export function saveIngestedBlockId(blockId) {
  const next = loadIngestedBlockIds();
  next.add(String(blockId));
  try {
    window.localStorage.setItem(INGEST_STORAGE_KEY, JSON.stringify(Array.from(next)));
  } catch {
    // Ignore storage quota errors in restricted preview iframes.
  }
  return next;
}

export async function fetchPhotoOmissions(block) {
  await delay(260);
  if (!block) return [];
  const items = [];
  for (const f of block.features || []) {
    const list = Array.isArray(f.photoOmissions) ? f.photoOmissions : [];
    if (list.length > 0) {
      const sorted = [...list].sort((a, b) =>
        String(b.recordTime || '').localeCompare(String(a.recordTime || ''))
      );
      items.push({
        id: `om-${f.id || f.typeCodeUnion}`,
        featureKey: f.typeCodeUnion || f.id,
        featureName: f.name,
        category: f.category,
        latLng: getFeatureCenter(f),
        records: sorted,
      });
    }
  }
  return items;
}

export async function fetchTabOverview(tabKey, payload) {
  await delay(100);
  return { tabKey, loadedAt: Date.now(), data: payload };
}

export async function refreshRecorderOnlineStatuses(managers, platformConnected) {
  await delay(120);
  const map = {};
  for (const m of managers || []) {
    map[m.id] = Boolean(platformConnected && m.deviceId && m.online);
  }
  return map;
}

export async function fetchDeviceTrack(block, person, dateIso) {
  await delay(180);
  if (!block || !person || !person.deviceId) {
    return {
      points: [],
      rawCount: 0,
      filteredOutCount: 0,
      message: '该人员未绑定执法记录仪设备。',
    };
  }
  const byDevice = block.deviceTracks?.[person.deviceId];
  const raw = Array.isArray(byDevice?.[dateIso]) ? byDevice[dateIso] : [];
  const valid = filterPointsByAccuracy(raw, MAX_ACCURACY_METERS);
  return {
    points: valid,
    rawCount: raw.length,
    filteredOutCount: Math.max(0, raw.length - valid.length),
    message:
      valid.length >= 2
        ? ''
        : raw.length > 0
          ? `${dateIso} 轨迹点均超出 ${MAX_ACCURACY_METERS}m 精度阈值，无有效轨迹。`
          : `${person.name} 在 ${dateIso} 暂无记录仪轨迹记录。`,
  };
}

export async function submitBlockIngest(block) {
  await delay(260);
  if (!block?.id) {
    return { ok: false, message: '标段标识缺失，入库失败。' };
  }
  const updated = saveIngestedBlockId(block.id);
  return {
    ok: true,
    ingestedIds: updated,
    message: `「${block.name}」已通过 GIS 校验并完成入库。`,
  };
}
