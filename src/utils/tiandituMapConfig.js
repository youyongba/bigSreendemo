export const DEFAULT_TIANDITU_KEY = '5e4fd2fa084214c846ae286b70527741';

export const TIANDITU_BASE_LAYERS = [
  {
    id: 'img',
    label: '卫星影像',
    baseLayer: 'img_w',
    labelLayer: 'cia_w',
  },
  {
    id: 'vec',
    label: '电子矢量',
    baseLayer: 'vec_w',
    labelLayer: 'cva_w',
  },
  {
    id: 'ter',
    label: '地形地貌',
    baseLayer: 'ter_w',
    labelLayer: 'cta_w',
  },
];

export const TIANDITU_SUBDOMAINS = ['0', '1', '2', '3', '4', '5', '6', '7'];

export const TRANSPARENT_TILE_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

export function getTiandituKey(env = typeof import.meta !== 'undefined' ? import.meta.env : undefined) {
  const fromEnv = env?.VITE_TIANDITU_KEY;
  return typeof fromEnv === 'string' && fromEnv.trim() ? fromEnv.trim() : DEFAULT_TIANDITU_KEY;
}

export function buildTiandituTileUrl(layerType, key = DEFAULT_TIANDITU_KEY) {
  const tk = encodeURIComponent(key || DEFAULT_TIANDITU_KEY);
  return `https://t{s}.tianditu.gov.cn/DataServer?T=${layerType}&x={x}&y={y}&l={z}&tk=${tk}`;
}

export function getTiandituLayerConfig(modeId) {
  return TIANDITU_BASE_LAYERS.find((item) => item.id === modeId) ?? TIANDITU_BASE_LAYERS[0];
}

export function toLatLng(coords) {
  if (!Array.isArray(coords) || coords.length < 2) {
    return [43.886841, 125.3245];
  }
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return [43.886841, 125.3245];
  }
  return [lat, lng];
}

export function getRegionFillColor(count, maxCount = 1) {
  const val = Number(count ?? 0);
  if (val <= 0) return '#0F223D';
  const ratio = Math.min(1, val / Math.max(1, maxCount));
  if (ratio >= 0.75) return '#0284C7';
  if (ratio >= 0.45) return '#1D568E';
  return '#163963';
}
