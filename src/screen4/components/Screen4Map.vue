<template>
  <div class="s4-map-root relative h-full w-full overflow-hidden">
    <div
      ref="mapEl"
      data-testid="s4-leaflet-map"
      class="h-full w-full outline-none"
      role="region"
      aria-label="辽源市农田建设 GIS 地图"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { JILIN_GEO_JSON } from '../../data/jilinGeo.js';
import { JILIN_CITY_GEO_MAP } from '../../data/jilinSubMaps.js';
import {
  BOUNDARY_COLOR,
  filterEngineeringFeatures,
  findRegionFeatureByCode,
  getFeatureCenter,
  normalizeRegionCode,
  PLANNING_COLOR,
  STATUS_CONFIG,
  STATUS_KEYS,
  WARNING_TYPES,
} from '../screen4Logic.js';

const DEFAULT_TIANDITU_TK = '5e4fd2fa084214c846ae286b70527741';
const TRANSPARENT_TILE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const LIAOYUAN_CENTER = [42.78, 125.38];

const WARNING_PIN_CLASS = {
  self_check: 's4-warn-pin--self',
  parallel_check: 's4-warn-pin--parallel',
  quality_inspection: 's4-warn-pin--quality',
};

const props = defineProps({
  regionCode: { type: String, default: '' },
  block: { type: Object, default: null },
  selectedStatuses: { type: Array, default: () => [...STATUS_KEYS] },
  selectedCategory: { type: String, default: 'ALL' },
  selectedEngineeringId: { type: String, default: 'ALL' },
  showPlanningZone: { type: Boolean, default: true },
  showFeatureNames: { type: Boolean, default: false },
  showQualityAlerts: { type: Boolean, default: false },
  warningItems: { type: Array, default: () => [] },
  selectedWarnings: { type: Array, default: () => [] },
  activeWarningId: { type: String, default: '' },
  activeManagerTrackIds: { type: Array, default: () => [] },
  showSatellite: { type: Boolean, default: false },
  leftPanelOpen: { type: Boolean, default: true },
});

const emit = defineEmits(['select-feature', 'select-alert', 'blank-click', 'satellite-fallback']);

const mapEl = ref(null);
let map = null;
let resizeObserver = null;
let tileBaseLayer = null;
let tileLabelLayer = null;
let boundaryGroup = null;
let planningGroup = null;
let featureGroup = null;
let trackGroup = null;
let alertGroup = null;
let warningGroup = null;
let hoveredId = null;
let userInteracted = false;
let matchedRegion = null;
let visibleFeatureCount = 0;
let visibleWarningPinCount = 0;

const featureLayers = new Map();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTiandituToken() {
  return String(import.meta.env?.VITE_TIANDITU_TK || DEFAULT_TIANDITU_TK).trim();
}

function makeTdtUrl(layerCode, tk) {
  return `https://t{s}.tianditu.gov.cn/${layerCode}_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layerCode}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILECOL={x}&TILEROW={y}&TILEMATRIX={z}&tk=${encodeURIComponent(tk)}`;
}

function getMapPadding() {
  const w = mapEl.value?.clientWidth || 1440;
  const h = mapEl.value?.clientHeight || 900;
  const leftPad = props.leftPanelOpen ? (w >= 1536 ? 378 : 316) : 48;
  const rightPad = w >= 1536 ? 450 : 396;
  const topPad = h <= 820 ? 124 : w >= 1536 ? 156 : 138;
  const bottomPad = w >= 1536 ? 78 : 64;
  return { leftPad, rightPad, topPad, bottomPad };
}

function detachSatellite() {
  if (!map) return;
  if (tileBaseLayer) {
    tileBaseLayer.off('tileload tileerror');
    map.removeLayer(tileBaseLayer);
    tileBaseLayer = null;
  }
  if (tileLabelLayer) {
    tileLabelLayer.off('tileload tileerror');
    map.removeLayer(tileLabelLayer);
    tileLabelLayer = null;
  }
}

function syncSatellite() {
  if (!map) return;
  detachSatellite();
  if (!props.showSatellite) return;
  const tk = getTiandituToken();
  if (!tk) return;

  let loaded = 0;
  let failed = 0;
  const opts = {
    subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
    maxZoom: 18,
    maxNativeZoom: 17,
    errorTileUrl: TRANSPARENT_TILE,
    referrerPolicy: 'no-referrer-when-downgrade',
  };
  const nextBase = L.tileLayer(makeTdtUrl('img', tk), { ...opts, zIndex: 1, opacity: 0.72 });
  const nextLabel = L.tileLayer(makeTdtUrl('cia', tk), { ...opts, zIndex: 2, opacity: 0.85 });

  nextBase.on('tileload', () => {
    if (tileBaseLayer !== nextBase) return;
    loaded += 1;
  });
  nextBase.on('tileerror', () => {
    if (tileBaseLayer !== nextBase) return;
    failed += 1;
    if (loaded === 0 && failed >= 6) {
      detachSatellite();
      emit('satellite-fallback');
    }
  });

  tileBaseLayer = nextBase;
  tileLabelLayer = nextLabel;
  tileBaseLayer.addTo(map);
  tileLabelLayer.addTo(map);
}

function renderBoundaries() {
  if (!map || !boundaryGroup) return;
  boundaryGroup.clearLayers();

  matchedRegion = findRegionFeatureByCode(props.regionCode, JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  let activeLayer = null;

  // 吉林省地市级轮廓（若项目区域编码为市级/省级则对应高亮，否则柔和退后）
  if (JILIN_GEO_JSON) {
    L.geoJSON(JILIN_GEO_JSON, {
      interactive: false,
      style: (feat) => {
        const code = String(feat?.properties?.adcode ?? '');
        const isActiveCity = matchedRegion?.level === 'city' && code === matchedRegion.adcode;
        const isActiveProvince = matchedRegion?.level === 'province';
        if (isActiveCity || isActiveProvince) {
          return {
            color: BOUNDARY_COLOR,
            weight: isActiveCity ? 2.6 : 2.0,
            opacity: 1,
            fill: true,
            fillColor: BOUNDARY_COLOR,
            fillOpacity: isActiveCity ? 0.12 : 0.08,
            className: 's4-county-boundary-active',
          };
        }
        return {
          color: BOUNDARY_COLOR,
          weight: 1.0,
          opacity: 0.22,
          fill: false,
        };
      },
      onEachFeature: (feat, layer) => {
        const code = String(feat?.properties?.adcode ?? '');
        if (matchedRegion?.level === 'city' && code === matchedRegion.adcode) {
          activeLayer = layer;
        }
      },
    }).addTo(boundaryGroup);
  }

  // 县区级轮廓：按项目区域编码高亮匹配县区；无区域编码或未匹配时不进行任何高亮
  const displayCity = matchedRegion?.cityName || '辽源市';
  const cityGeo = JILIN_CITY_GEO_MAP?.[displayCity];
  if (cityGeo) {
    L.geoJSON(cityGeo, {
      interactive: false,
      style: (feat) => {
        const code = String(feat?.properties?.adcode ?? '');
        const isActive = matchedRegion?.level === 'district' && code === matchedRegion.adcode;
        if (isActive) {
          return {
            color: BOUNDARY_COLOR,
            weight: 2.6,
            opacity: 1,
            fill: true,
            fillColor: BOUNDARY_COLOR,
            fillOpacity: 0.14,
            className: 's4-county-boundary-active',
          };
        }
        return {
          color: BOUNDARY_COLOR,
          weight: 1.0,
          opacity: 0.26,
          fill: false,
        };
      },
      onEachFeature: (feat, layer) => {
        const code = String(feat?.properties?.adcode ?? '');
        if (matchedRegion?.level === 'district' && code === matchedRegion.adcode) {
          activeLayer = layer;
        }
      },
    }).addTo(boundaryGroup);
  }

  if (activeLayer && typeof activeLayer.bringToFront === 'function') {
    activeLayer.bringToFront();
  }
  syncDataset();
}

function renderPlanningZone() {
  if (!planningGroup) return;
  planningGroup.clearLayers();
  if (!props.showPlanningZone || !props.block?.planningPolygons?.length) return;

  for (const poly of props.block.planningPolygons) {
    L.polygon(poly.coords, {
      color: PLANNING_COLOR,
      weight: 0.95,
      opacity: 0.9,
      fillColor: PLANNING_COLOR,
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(planningGroup);
  }
}

function renderFeatures() {
  if (!featureGroup || !map) return;
  for (const { layer } of featureLayers.values()) {
    if (layer.getTooltip()) {
      layer.closeTooltip();
      layer.unbindTooltip();
    }
  }
  featureGroup.clearLayers();
  featureLayers.clear();
  hoveredId = null;

  const isSingleSelected = Boolean(props.selectedEngineeringId) && props.selectedEngineeringId !== 'ALL';
  const visible = filterEngineeringFeatures(props.block?.engineeringFeatures || [], {
    statuses: props.selectedStatuses,
    category: props.selectedCategory,
    engineeringId: props.selectedEngineeringId,
  });
  visibleFeatureCount = visible.length;

  for (const feat of visible) {
    const color = STATUS_CONFIG[feat.status]?.color || '#F046A8';
    const baseWeight = isSingleSelected ? 4.4 : props.selectedCategory !== 'ALL' ? 2.9 : 1.85;

    if (isSingleSelected) {
      L.polyline(feat.coords, {
        color: '#66FFBE',
        weight: 10,
        opacity: 0.34,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(featureGroup);
    }

    const line = L.polyline(feat.coords, {
      color,
      weight: baseWeight,
      opacity: isSingleSelected ? 1 : 0.96,
      lineCap: 'round',
      lineJoin: 'round',
      bubblingMouseEvents: false,
    });

    line.on('mouseover', () => {
      hoveredId = feat.id;
      line.setStyle({ weight: baseWeight + 1.8, opacity: 1 });
      line.bringToFront();
      if (mapEl.value) mapEl.value.style.cursor = 'pointer';
    });
    line.on('mouseout', () => {
      if (hoveredId === feat.id) hoveredId = null;
      line.setStyle({ weight: baseWeight, opacity: isSingleSelected ? 1 : 0.96 });
      if (mapEl.value) mapEl.value.style.cursor = '';
    });
    line.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      const pt = map.latLngToContainerPoint(e.latlng);
      emit('select-feature', {
        feature: feat,
        point: { x: pt.x, y: pt.y },
        size: { width: mapEl.value?.clientWidth || 1440, height: mapEl.value?.clientHeight || 900 },
      });
    });

    if (isSingleSelected || (props.showFeatureNames && feat.showLabel)) {
      line.bindTooltip(escapeHtml(feat.name), {
        permanent: true,
        direction: 'top',
        offset: [0, -8],
        className: 's4-map-tooltip',
        interactive: false,
      });
    }

    line.addTo(featureGroup);

    if (isSingleSelected) {
      const center = getFeatureCenter(feat);
      L.circleMarker(center, {
        radius: 6,
        color: '#FFFFFF',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
        interactive: false,
        pane: 's4OverlayPane',
      }).addTo(featureGroup);
    }

    featureLayers.set(feat.id, { layer: line, feature: feat });
  }
  syncDataset();
}

function renderManagerTracks() {
  if (!trackGroup) return;
  trackGroup.clearLayers();
  const activeSet = new Set(props.activeManagerTrackIds || []);
  if (!activeSet.size || !props.block?.managers?.length) return;

  const palette = ['#38BDF8', '#34F5AD', '#FDE047'];
  props.block.managers.forEach((m, idx) => {
    if (!activeSet.has(m.id) || !Array.isArray(m.track) || m.track.length < 2) return;
    const color = palette[idx % palette.length];
    const line = L.polyline(m.track, {
      color,
      weight: 3,
      opacity: 0.95,
      dashArray: '7 5',
    }).addTo(trackGroup);
    line.bindTooltip(escapeHtml(`${m.name}（${m.role}）巡查轨迹`), {
      sticky: true,
      className: 's4-map-tooltip',
    });

    L.circleMarker(m.track[0], {
      radius: 5,
      color: '#F0FFF9',
      weight: 1.5,
      fillColor: color,
      fillOpacity: 1,
      interactive: false,
    }).addTo(trackGroup);
    L.circleMarker(m.track[m.track.length - 1], {
      radius: 6,
      color: '#021C14',
      weight: 1.5,
      fillColor: color,
      fillOpacity: 1,
      interactive: false,
    }).addTo(trackGroup);
  });
}

function renderQualityAlerts() {
  if (!alertGroup || !map) return;
  alertGroup.clearLayers();
  if (!props.showQualityAlerts || !props.block?.qualityAlerts?.length) return;

  for (const qa of props.block.qualityAlerts) {
    const icon = L.divIcon({
      className: 's4-marker-shell',
      html: `<button type="button" class="s4-alert-pin" aria-label="${escapeHtml(`质量巡查告警：${qa.title}`)}" title="${escapeHtml(qa.title)}">!</button>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    const marker = L.marker(qa.latLng, { icon, pane: 's4OverlayPane', zIndexOffset: 600 });
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      const pt = map.latLngToContainerPoint(qa.latLng);
      emit('select-alert', {
        kind: 'quality',
        item: qa,
        point: { x: pt.x, y: pt.y },
        size: { width: mapEl.value?.clientWidth || 1440, height: mapEl.value?.clientHeight || 900 },
      });
    });
    marker.addTo(alertGroup);
  }
}

function renderWarnings() {
  if (!warningGroup || !map) return;
  warningGroup.clearLayers();
  visibleWarningPinCount = 0;

  const activeTypes = new Set(props.selectedWarnings || []);
  const items = Array.isArray(props.warningItems) ? props.warningItems : [];
  if (!activeTypes.size || !items.length) {
    syncDataset();
    return;
  }

  const typeMetaMap = Object.fromEntries(WARNING_TYPES.map((w) => [w.key, w]));
  for (const w of items) {
    if (!activeTypes.has(w.type) || !Array.isArray(w.latLng)) continue;
    const meta = typeMetaMap[w.type] || { label: '预警', shortTag: '!' };
    const colorClass = WARNING_PIN_CLASS[w.type] || '';
    const isFocused = props.activeWarningId === w.id;
    const icon = L.divIcon({
      className: 's4-marker-shell',
      html: `<button type="button" class="s4-warn-pin ${colorClass}" style="${isFocused ? 'transform:scale(1.18);' : ''}" aria-label="${escapeHtml(`${meta.label}预警：${w.featureName}（${w.statusLabel}）`)}" title="${escapeHtml(`${meta.label} · ${w.featureName}（${w.statusLabel}）`)}">${escapeHtml(meta.shortTag)}</button>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    const marker = L.marker(w.latLng, {
      icon,
      pane: 's4OverlayPane',
      zIndexOffset: isFocused ? 720 : 560,
    });
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      const pt = map.latLngToContainerPoint(w.latLng);
      emit('select-alert', {
        kind: 'warning',
        typeLabel: meta.label,
        item: w,
        point: { x: pt.x, y: pt.y },
        size: { width: mapEl.value?.clientWidth || 1440, height: mapEl.value?.clientHeight || 900 },
      });
    });
    marker.addTo(warningGroup);
    visibleWarningPinCount += 1;
  }
  syncDataset();
}

function syncDataset() {
  if (!map || !mapEl.value) return;
  const c = map.getCenter();
  mapEl.value.dataset.zoom = String(Number(map.getZoom().toFixed(2)));
  mapEl.value.dataset.center = `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`;
  mapEl.value.dataset.regionCode = normalizeRegionCode(props.regionCode);
  mapEl.value.dataset.regionName = matchedRegion?.name || '';
  mapEl.value.dataset.regionHighlighted = String(Boolean(matchedRegion));
  mapEl.value.dataset.visibleFeatures = String(visibleFeatureCount);
  mapEl.value.dataset.warningPins = String(visibleWarningPinCount);
}

function getBlockBounds() {
  const bounds = L.latLngBounds([]);
  for (const feat of props.block?.engineeringFeatures || []) {
    for (const pt of feat.coords || []) bounds.extend(pt);
  }
  if (!bounds.isValid()) {
    for (const poly of props.block?.planningPolygons || []) {
      for (const pt of poly.coords || []) bounds.extend(pt);
    }
  }
  return bounds;
}

function fitActiveView({ animate = false } = {}) {
  if (!map) return;
  const { leftPad, rightPad, topPad, bottomPad } = getMapPadding();
  map.stop();

  // 1. 选中具体工程时，聚焦定位到该工程坐标
  if (props.selectedEngineeringId && props.selectedEngineeringId !== 'ALL') {
    const target = (props.block?.engineeringFeatures || []).find(
      (f) => String(f.id) === String(props.selectedEngineeringId)
    );
    if (target && Array.isArray(target.coords) && target.coords.length > 0) {
      const fBounds = L.latLngBounds(target.coords);
      if (fBounds.isValid()) {
        map.fitBounds(fBounds, {
          paddingTopLeft: [leftPad + 40, topPad + 30],
          paddingBottomRight: [rightPad + 40, bottomPad + 30],
          maxZoom: 14.0,
          animate,
        });
        syncDataset();
        return;
      }
    }
  }

  // 2. 有项目区域编码时，展示高亮区域；若标段工程坐标落在该区域附近则并集完整包含
  const regionBounds = matchedRegion ? L.geoJSON(matchedRegion.feature).getBounds() : null;
  const blockBounds = getBlockBounds();

  if (regionBounds && regionBounds.isValid()) {
    const combined = L.latLngBounds(regionBounds.getSouthWest(), regionBounds.getNorthEast());
    if (blockBounds.isValid() && regionBounds.pad(0.25).intersects(blockBounds)) {
      combined.extend(blockBounds);
    }
    const maxZoom = matchedRegion.level === 'province' ? 8.2 : matchedRegion.level === 'city' ? 10.2 : 11.2;
    map.fitBounds(combined, {
      paddingTopLeft: [leftPad, topPad],
      paddingBottomRight: [rightPad, bottomPad],
      maxZoom,
      animate,
    });
    syncDataset();
    return;
  }

  // 3. 无项目区域编码时，不高亮行政区，直接适配当前标段所有工程坐标范围
  if (blockBounds.isValid()) {
    map.fitBounds(blockBounds, {
      paddingTopLeft: [leftPad + 36, topPad + 24],
      paddingBottomRight: [rightPad + 36, bottomPad + 24],
      maxZoom: 11.4,
      animate,
    });
    syncDataset();
    return;
  }

  map.setView(LIAOYUAN_CENTER, 9.6, { animate });
  syncDataset();
}

/**
 * Centers a coordinate inside the unobstructed map canvas between side panels
 * and returns its exact container pixel coordinates for popover anchoring.
 */
function focusLatLng(latLng, { maxZoom = 11.8 } = {}) {
  if (!map || !Array.isArray(latLng) || latLng.length < 2) return null;
  const { leftPad, rightPad, topPad, bottomPad } = getMapPadding();
  const [lat, lng] = latLng;
  const delta = 0.03;
  map.stop();
  map.fitBounds(
    [
      [lat - delta, lng - delta],
      [lat + delta, lng + delta],
    ],
    {
      paddingTopLeft: [leftPad + 24, topPad + 24],
      paddingBottomRight: [rightPad + 24, bottomPad + 24],
      maxZoom: Math.max(map.getZoom(), maxZoom),
      animate: false,
    }
  );
  syncDataset();
  const pt = map.latLngToContainerPoint(latLng);
  return {
    point: { x: pt.x, y: pt.y },
    size: { width: mapEl.value?.clientWidth || 1440, height: mapEl.value?.clientHeight || 900 },
  };
}

defineExpose({ fitActiveCounty: fitActiveView, fitActiveView, focusLatLng });

onMounted(() => {
  if (!mapEl.value) return;
  map = L.map(mapEl.value, {
    center: LIAOYUAN_CENTER,
    zoom: 9.75,
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    minZoom: 6.5,
    maxZoom: 16,
    zoomControl: false,
    attributionControl: false,
  });

  const overlayPane = map.createPane('s4OverlayPane');
  overlayPane.style.zIndex = '660';

  boundaryGroup = L.layerGroup().addTo(map);
  planningGroup = L.layerGroup().addTo(map);
  featureGroup = L.layerGroup().addTo(map);
  trackGroup = L.layerGroup().addTo(map);
  warningGroup = L.layerGroup().addTo(map);
  alertGroup = L.layerGroup().addTo(map);

  syncSatellite();
  renderBoundaries();
  renderPlanningZone();
  renderFeatures();
  renderManagerTracks();
  renderQualityAlerts();
  renderWarnings();
  fitActiveView({ animate: false });

  map.on('click', () => emit('blank-click'));
  map.on('dragstart', () => {
    userInteracted = true;
  });
  map.on('moveend zoomend', syncDataset);

  resizeObserver = new ResizeObserver(() => {
    if (!map) return;
    map.invalidateSize({ animate: false });
    if (!userInteracted) {
      fitActiveView({ animate: false });
    } else {
      syncDataset();
    }
  });
  resizeObserver.observe(mapEl.value);
});

watch(
  () => props.regionCode,
  () => {
    userInteracted = false;
    renderBoundaries();
    fitActiveView({ animate: false });
  }
);
watch(
  () => props.block?.id,
  () => {
    renderPlanningZone();
    renderFeatures();
    renderManagerTracks();
    renderQualityAlerts();
    renderWarnings();
    if (!matchedRegion || (props.selectedEngineeringId && props.selectedEngineeringId !== 'ALL')) {
      fitActiveView({ animate: false });
    }
  }
);
watch(
  () => props.selectedEngineeringId,
  () => {
    renderFeatures();
    fitActiveView({ animate: false });
  }
);
watch(() => props.showPlanningZone, renderPlanningZone);
watch(() => [props.selectedStatuses, props.selectedCategory, props.showFeatureNames], renderFeatures, { deep: true });
watch(() => props.activeManagerTrackIds, renderManagerTracks, { deep: true });
watch(() => props.showQualityAlerts, renderQualityAlerts);
watch(() => [props.warningItems, props.selectedWarnings, props.activeWarningId], renderWarnings, { deep: true });
watch(() => props.showSatellite, syncSatellite);

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  detachSatellite();
  if (map) {
    for (const { layer } of featureLayers.values()) {
      if (layer.getTooltip()) {
        layer.closeTooltip();
        layer.unbindTooltip();
      }
    }
    map.stop();
    map.off();
    map.remove();
    map = null;
  }
  featureLayers.clear();
});
</script>
