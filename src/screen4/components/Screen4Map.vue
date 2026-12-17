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
  PLANNING_COLOR,
  STATUS_CONFIG,
  STATUS_KEYS,
  WARNING_TYPES,
} from '../screen4Logic.js';

const DEFAULT_TIANDITU_TK = '5e4fd2fa084214c846ae286b70527741';
const TRANSPARENT_TILE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const LIAOYUAN_CENTER = [42.73, 125.44];

const props = defineProps({
  countyName: { type: String, default: '东丰县' },
  block: { type: Object, default: null },
  selectedStatuses: { type: Array, default: () => [...STATUS_KEYS] },
  selectedCategory: { type: String, default: 'ALL' },
  showPlanningZone: { type: Boolean, default: true },
  showFeatureNames: { type: Boolean, default: false },
  showQualityAlerts: { type: Boolean, default: false },
  selectedWarnings: { type: Array, default: () => [] },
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

  // 吉林省邻近地市外框延展线条（柔和暗青色背景线）
  if (JILIN_GEO_JSON) {
    L.geoJSON(JILIN_GEO_JSON, {
      interactive: false,
      style: () => ({
        color: BOUNDARY_COLOR,
        weight: 1.0,
        opacity: 0.22,
        fill: false,
      }),
    }).addTo(boundaryGroup);
  }

  // 辽源市县区边界：仅高亮当前项目所属县，其余县区柔和退后
  const lyGeo = JILIN_CITY_GEO_MAP?.['辽源市'];
  if (lyGeo) {
    L.geoJSON(lyGeo, {
      interactive: false,
      style: (feat) => {
        const isActive = feat?.properties?.name === props.countyName;
        return {
          color: BOUNDARY_COLOR,
          weight: isActive ? 2.25 : 1.0,
          opacity: isActive ? 0.98 : 0.26,
          fill: false,
          className: isActive ? 's4-county-boundary-active' : '',
        };
      },
    }).addTo(boundaryGroup);
  }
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

  const visible = filterEngineeringFeatures(props.block?.engineeringFeatures || [], {
    statuses: props.selectedStatuses,
    category: props.selectedCategory,
  });

  for (const feat of visible) {
    const color = STATUS_CONFIG[feat.status]?.color || '#F046A8';
    const baseWeight = props.selectedCategory !== 'ALL' ? 2.9 : 1.85;
    const line = L.polyline(feat.coords, {
      color,
      weight: baseWeight,
      opacity: 0.96,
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
      line.setStyle({ weight: baseWeight, opacity: 0.96 });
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

    if (props.showFeatureNames && feat.showLabel) {
      line.bindTooltip(escapeHtml(feat.name), {
        permanent: true,
        direction: 'top',
        offset: [0, -6],
        className: 's4-map-tooltip',
        interactive: false,
      });
    }

    line.addTo(featureGroup);
    featureLayers.set(feat.id, { layer: line, feature: feat });
  }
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
  const activeTypes = new Set(props.selectedWarnings || []);
  if (!activeTypes.size || !props.block?.warnings?.length) return;

  const typeLabelMap = Object.fromEntries(WARNING_TYPES.map((w) => [w.key, w.label]));
  for (const w of props.block.warnings) {
    if (!activeTypes.has(w.type)) continue;
    const typeLabel = typeLabelMap[w.type] || '预警';
    const icon = L.divIcon({
      className: 's4-marker-shell',
      html: `<button type="button" class="s4-warn-pin" aria-label="${escapeHtml(`${typeLabel}：${w.title}`)}" title="${escapeHtml(w.title)}">!</button>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    const marker = L.marker(w.latLng, { icon, pane: 's4OverlayPane', zIndexOffset: 560 });
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      const pt = map.latLngToContainerPoint(w.latLng);
      emit('select-alert', {
        kind: 'warning',
        typeLabel,
        item: w,
        point: { x: pt.x, y: pt.y },
        size: { width: mapEl.value?.clientWidth || 1440, height: mapEl.value?.clientHeight || 900 },
      });
    });
    marker.addTo(warningGroup);
  }
}

function syncDataset() {
  if (!map || !mapEl.value) return;
  const c = map.getCenter();
  mapEl.value.dataset.zoom = String(Number(map.getZoom().toFixed(2)));
  mapEl.value.dataset.center = `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`;
  mapEl.value.dataset.county = props.countyName;
}

function fitActiveCounty({ animate = false } = {}) {
  if (!map) return;
  const lyGeo = JILIN_CITY_GEO_MAP?.['辽源市'];
  const feat = lyGeo?.features?.find((f) => f.properties?.name === props.countyName);
  const w = mapEl.value?.clientWidth || 1440;
  const h = mapEl.value?.clientHeight || 900;
  const leftPad = props.leftPanelOpen ? (w >= 1536 ? 378 : 316) : 48;
  const rightPad = w >= 1536 ? 450 : 396;
  const topPad = h <= 820 ? 124 : w >= 1536 ? 156 : 138;
  const bottomPad = w >= 1536 ? 68 : 54;

  map.stop();
  if (feat) {
    const bounds = L.geoJSON(feat).getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        paddingTopLeft: [leftPad, topPad],
        paddingBottomRight: [rightPad, bottomPad],
        maxZoom: 11.2,
        animate,
      });
      syncDataset();
      return;
    }
  }
  map.setView(LIAOYUAN_CENTER, 9.75, { animate });
  syncDataset();
}

defineExpose({ fitActiveCounty });

onMounted(() => {
  if (!mapEl.value) return;
  map = L.map(mapEl.value, {
    center: LIAOYUAN_CENTER,
    zoom: 9.75,
    zoomSnap: 0.1,
    zoomDelta: 0.5,
    minZoom: 7,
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
  fitActiveCounty({ animate: false });

  map.on('click', () => emit('blank-click'));
  map.on('dragstart', () => {
    userInteracted = true;
  });
  map.on('moveend zoomend', syncDataset);

  resizeObserver = new ResizeObserver(() => {
    if (!map) return;
    map.invalidateSize({ animate: false });
    if (!userInteracted) {
      fitActiveCounty({ animate: false });
    } else {
      syncDataset();
    }
  });
  resizeObserver.observe(mapEl.value);
});

watch(() => props.countyName, () => {
  userInteracted = false;
  renderBoundaries();
  fitActiveCounty({ animate: true });
});
watch(() => props.block?.id, () => {
  renderPlanningZone();
  renderFeatures();
  renderManagerTracks();
  renderQualityAlerts();
  renderWarnings();
});
watch(() => props.showPlanningZone, renderPlanningZone);
watch(() => [props.selectedStatuses, props.selectedCategory, props.showFeatureNames], renderFeatures, { deep: true });
watch(() => props.activeManagerTrackIds, renderManagerTracks, { deep: true });
watch(() => props.showQualityAlerts, renderQualityAlerts);
watch(() => props.selectedWarnings, renderWarnings, { deep: true });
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
