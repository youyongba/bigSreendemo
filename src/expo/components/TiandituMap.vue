<template>
  <div class="expo-map-root tech-screen-bg relative h-full w-full overflow-hidden">
    <div
      ref="mapContainer"
      data-testid="expo-leaflet-map"
      class="h-full w-full outline-none"
      role="region"
      aria-label="天地图农田建设工程 GIS 地图"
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
  computeFeatureVisualState,
  DEFAULT_CITY_CENTER,
  DEFAULT_CITY_NAME,
  getFeatureBoundsCoords,
  getFeatureCenter,
} from '../expoLogic.js';

const DEFAULT_TIANDITU_BROWSER_TK = '5e4fd2fa084214c846ae286b70527741';
const TRANSPARENT_TILE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const props = defineProps({
  cityName: { type: String, default: DEFAULT_CITY_NAME },
  countyName: { type: String, default: '农安县' },
  blockName: { type: String, default: '' },
  initialFocusCity: { type: Boolean, default: true },
  areaGeometry: { type: Object, default: null },
  showPlanningZone: { type: Boolean, default: true },
  features: { type: Array, default: () => [] },
  selectedStatuses: { type: Array, default: () => ['completed', 'in_progress', 'not_started'] },
  highlightedCategory: { type: String, default: 'ALL' },
  selectedFeatureKey: { type: String, default: null },
  showLabels: { type: Boolean, default: false },
  qualityAlertActive: { type: Boolean, default: false },
  omissions: { type: Array, default: () => [] },
  patrolTracks: { type: Array, default: () => [] },
  deviceTrack: { type: Object, default: null },
  basemapMode: { type: String, default: 'img' }, // 'img' | 'vec'
  anchorLatLng: { type: Array, default: null },
});

const emit = defineEmits([
  'select-feature',
  'select-omission',
  'blank-click',
  'focus-block',
  'anchor-move',
  'tile-status',
  'layer-ready',
]);

const mapContainer = ref(null);
let map = null;
let resizeObserver = null;
let tileBaseLayer = null;
let tileLabelLayer = null;
let adminLayerGroup = null;
let overviewLabelGroup = null;
let planningLayer = null;
let featureLayerGroup = null;
let alertMarkerGroup = null;
let omissionMarkerGroup = null;
let patrolTrackGroup = null;
let deviceTrackGroup = null;

const featureEntries = new Map();
let hoveredKey = null;
let alertFlashOn = false;
let alertTimer = null;
let blockLayerReady = false;
let tileLoadedCount = 0;
let tileErrorCount = 0;
let tileFallbackActive = false;

function getFeatureKey(feature) {
  return feature?.typeCodeUnion || feature?.id || '';
}

function escapeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTiandituToken() {
  const envTk = import.meta.env?.VITE_TIANDITU_TK;
  return String(envTk || DEFAULT_TIANDITU_BROWSER_TK).trim();
}

function createTacticalGridLayer() {
  const TacticalGrid = L.GridLayer.extend({
    createTile(coords) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;
      const ctx = tile.getContext('2d');
      if (!ctx) return tile;

      // Deep-emerald cartographic tone harmonized with the first screen's #020b0a / #24DBB6 palette.
      const isAlt = (Math.abs(coords.x + coords.y) % 2) === 0;
      ctx.fillStyle = isAlt ? 'rgba(3, 18, 16, 0.86)' : 'rgba(4, 22, 19, 0.86)';
      ctx.fillRect(0, 0, size.x, size.y);

      // Minor 64px farmland parcel cadence.
      ctx.strokeStyle = 'rgba(36, 219, 182, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 64; i < size.x; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i + 0.5, 0);
        ctx.lineTo(i + 0.5, size.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i + 0.5);
        ctx.lineTo(size.x, i + 0.5);
        ctx.stroke();
      }

      // Major 256px tile border grid.
      ctx.strokeStyle = 'rgba(36, 219, 182, 0.12)';
      ctx.strokeRect(0.5, 0.5, size.x - 1, size.y - 1);

      // Subtle tile coordinate corner tick at closer zooms.
      if (coords.z >= 10) {
        ctx.fillStyle = 'rgba(134, 214, 190, 0.18)';
        ctx.font = '10px "Noto Sans SC", monospace';
        ctx.fillText(`Z${coords.z} · ${coords.x},${coords.y}`, 8, 16);
      }

      return tile;
    },
  });
  return new TacticalGrid({ zIndex: 1, updateWhenIdle: false });
}

function makeTiandituUrl(layerCode, tk) {
  return `https://t{s}.tianditu.gov.cn/${layerCode}_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layerCode}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILECOL={x}&TILEROW={y}&TILEMATRIX={z}&tk=${encodeURIComponent(tk)}`;
}

function detachRemoteTiles() {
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

function attachTiandituTiles(forceRetry = false) {
  if (!map) return;
  if (tileFallbackActive && !forceRetry) return;
  detachRemoteTiles();

  const tk = getTiandituToken();
  if (!tk) {
    tileFallbackActive = true;
    emit('tile-status', 'fallback');
    return;
  }

  tileLoadedCount = 0;
  tileErrorCount = 0;
  tileFallbackActive = false;
  emit('tile-status', 'loading');

  const isVec = props.basemapMode === 'vec';
  const baseCode = isVec ? 'vec' : 'img';
  const labelCode = isVec ? 'cva' : 'cia';

  const commonOpts = {
    subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
    maxZoom: 18,
    maxNativeZoom: 17,
    errorTileUrl: TRANSPARENT_TILE,
    keepBuffer: 2,
    referrerPolicy: 'no-referrer-when-downgrade',
  };

  const nextBaseLayer = L.tileLayer(makeTiandituUrl(baseCode, tk), {
    ...commonOpts,
    zIndex: 2,
    opacity: isVec ? 0.88 : 0.92,
  });
  const nextLabelLayer = L.tileLayer(makeTiandituUrl(labelCode, tk), {
    ...commonOpts,
    zIndex: 3,
    opacity: 0.95,
  });

  const handleLoad = () => {
    if (tileBaseLayer !== nextBaseLayer) return;
    tileLoadedCount += 1;
    if (tileLoadedCount === 1) {
      emit('tile-status', 'ready');
    }
  };

  const handleError = () => {
    if (tileBaseLayer !== nextBaseLayer) return;
    tileErrorCount += 1;
    if (tileLoadedCount === 0 && tileErrorCount >= 6) {
      tileFallbackActive = true;
      detachRemoteTiles();
      emit('tile-status', 'fallback');
    }
  };

  tileBaseLayer = nextBaseLayer;
  tileLabelLayer = nextLabelLayer;



  tileBaseLayer.on('tileload', handleLoad);
  tileBaseLayer.on('tileerror', handleError);
  tileBaseLayer.addTo(map);
  tileLabelLayer.addTo(map);
}

const CHANGCHUN_INNER_DISTRICTS = new Set([
  '南关区',
  '宽城区',
  '朝阳区',
  '二道区',
  '绿园区',
]);

function renderAdminBoundaries() {
  if (!map || !adminLayerGroup) return;
  adminLayerGroup.clearLayers();

  const focusCity = props.cityName || DEFAULT_CITY_NAME;
  if (JILIN_GEO_JSON) {
    L.geoJSON(JILIN_GEO_JSON, {
      interactive: false,
      style: (feat) => {
        const isChangchun = feat?.properties?.name === DEFAULT_CITY_NAME;
        const isFocus = feat?.properties?.name === focusCity;
        return {
          color: isChangchun || isFocus ? '#39F8D3' : '#2dd4bf',
          weight: isChangchun ? 2.2 : isFocus ? 1.8 : 1.1,
          opacity: isChangchun ? 0.88 : isFocus ? 0.72 : 0.36,
          dashArray: isChangchun || isFocus ? null : '6 5',
          fillColor: isChangchun ? '#169c81' : '#0f3d33',
          fillOpacity: isChangchun ? 0.16 : 0.08,
        };
      },
    }).addTo(adminLayerGroup);
  }

  const citiesToDraw = new Set([DEFAULT_CITY_NAME]);
  if (focusCity) citiesToDraw.add(focusCity);
  for (const city of citiesToDraw) {
    const cityGeo = JILIN_CITY_GEO_MAP?.[city];
    if (!cityGeo) continue;
    const isPrimary = city === DEFAULT_CITY_NAME;
    L.geoJSON(cityGeo, {
      interactive: false,
      style: (feat) => {
        const isCounty = city === focusCity && feat?.properties?.name === props.countyName;
        return {
          color: isCounty ? '#64FFE2' : isPrimary ? '#39F8D3' : '#5eead4',
          weight: isCounty ? 2.1 : isPrimary ? 1.15 : 0.9,
          opacity: isCounty ? 0.88 : isPrimary ? 0.56 : 0.32,
          dashArray: isCounty ? '8 5' : '4 4',
          fillColor: isCounty ? '#22d3a8' : 'transparent',
          fillOpacity: isCounty ? 0.12 : 0,
        };
      },
    }).addTo(adminLayerGroup);
  }
}

function getActiveBlockCenter() {
  const coords = [];
  for (const f of props.features || []) {
    coords.push(...getFeatureBoundsCoords(f));
  }
  if (coords.length === 0 && props.areaGeometry) {
    coords.push(...getFeatureBoundsCoords({ geometry: props.areaGeometry }));
  }
  if (coords.length === 0) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of coords) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
}

function renderOverviewOverlays() {
  if (!map || !overviewLabelGroup) return;
  overviewLabelGroup.clearLayers();
  const zoom = map.getZoom();

  // Show Changchun municipality district labels when zoomed out so Changchun is immediately clear.
  if (zoom <= 10) {
    const ccGeo = JILIN_CITY_GEO_MAP?.[DEFAULT_CITY_NAME];
    if (ccGeo?.features?.length) {
      for (const feat of ccGeo.features) {
        const name = feat?.properties?.name;
        if (!name || CHANGCHUN_INNER_DISTRICTS.has(name)) continue;
        const coord = feat?.properties?.centroid || feat?.properties?.center;
        if (!Array.isArray(coord) || coord.length < 2) continue;
        const icon = L.divIcon({
          className: 'expo-marker-shell',
          html: `<span class="expo-district-label">${escapeText(name)}</span>`,
          iconSize: [0, 0],
        });
        L.marker([coord[1], coord[0]], { icon, interactive: false, zIndexOffset: 200 }).addTo(
          overviewLabelGroup
        );
      }
      // Collapse the 5 tight inner urban districts into a single crisp Changchun center badge.
      const coreIcon = L.divIcon({
        className: 'expo-marker-shell',
        html: '<span class="expo-district-label expo-district-label--core"><i class="expo-district-dot"></i>长春市区</span>',
        iconSize: [0, 0],
      });
      L.marker(DEFAULT_CITY_CENTER, { icon: coreIcon, interactive: false, zIndexOffset: 260 }).addTo(
        overviewLabelGroup
      );
    }
  } else if (zoom === 11) {
    const ccGeo = JILIN_CITY_GEO_MAP?.[DEFAULT_CITY_NAME];
    for (const feat of ccGeo?.features || []) {
      const name = feat?.properties?.name;
      const coord = feat?.properties?.center || feat?.properties?.centroid;
      if (!name || !Array.isArray(coord) || coord.length < 2) continue;
      const icon = L.divIcon({
        className: 'expo-marker-shell',
        html: `<span class="expo-district-label">${escapeText(name)}</span>`,
        iconSize: [0, 0],
      });
      L.marker([coord[1], coord[0]], { icon, interactive: false, zIndexOffset: 200 }).addTo(
        overviewLabelGroup
      );
    }
  }

  // Clickable locator pin for the currently selected block while zoomed out.
  if (zoom <= 11) {
    const center = getActiveBlockCenter();
    if (center) {
      const titleText = escapeText(props.blockName ? `定位当前标段：${props.blockName}` : '定位当前选中标段');
      const pinIcon = L.divIcon({
        className: 'expo-marker-shell',
        html: `<button type="button" class="expo-block-pin" aria-label="${titleText}" title="${titleText}"><span class="expo-block-pin__dot"></span><span class="expo-block-pin__text">当前标段</span></button>`,
        iconSize: [0, 0],
      });
      const pin = L.marker(center, { icon: pinIcon, pane: 'expoAlertPane', zIndexOffset: 540 });
      pin.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        emit('focus-block');
      });
      pin.addTo(overviewLabelGroup);
    }
  }
}

function renderPlanningZone() {
  if (!map) return;
  if (planningLayer) {
    map.removeLayer(planningLayer);
    planningLayer = null;
  }
  if (!props.showPlanningZone || !props.areaGeometry) return;

  planningLayer = L.geoJSON(
    { type: 'Feature', properties: {}, geometry: props.areaGeometry },
    {
      interactive: false,
      style: {
        color: '#22D3EE',
        weight: 2.2,
        opacity: 0.85,
        dashArray: '10 6',
        fillColor: '#06B6D4',
        fillOpacity: 0.07,
      },
    }
  ).addTo(map);
}

function createVectorLayerForFeature(feature) {
  const geom = feature?.geometry;
  if (!geom || !geom.coordinates) return null;
  if (geom.type === 'Polygon') {
    const latLngs = L.GeoJSON.coordsToLatLngs(geom.coordinates, 1);
    return L.polygon(latLngs, { bubblingMouseEvents: false });
  }
  if (geom.type === 'MultiPolygon') {
    const latLngs = L.GeoJSON.coordsToLatLngs(geom.coordinates, 2);
    return L.polygon(latLngs, { bubblingMouseEvents: false });
  }
  if (geom.type === 'LineString') {
    const latLngs = L.GeoJSON.coordsToLatLngs(geom.coordinates, 0);
    return L.polyline(latLngs, { bubblingMouseEvents: false, lineCap: 'round', lineJoin: 'round' });
  }
  if (geom.type === 'MultiLineString') {
    const latLngs = L.GeoJSON.coordsToLatLngs(geom.coordinates, 1);
    return L.polyline(latLngs, { bubblingMouseEvents: false, lineCap: 'round', lineJoin: 'round' });
  }
  return null;
}

function getTooltipPlacement(feature) {
  const geomType = feature?.geometry?.type;
  if (geomType === 'LineString' || geomType === 'MultiLineString') {
    const coords = getFeatureBoundsCoords(feature);
    if (coords.length >= 2) {
      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;
      for (const [lat, lng] of coords) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
      const dLat = maxLat - minLat;
      const dLng = maxLng - minLng;
      if (dLng >= dLat) {
        return { direction: 'top', offset: [52, -16] };
      }
      return { direction: 'bottom', offset: [0, 22] };
    }
  }
  return { direction: 'center', offset: [0, 0] };
}

function applyAllFeatureStyles() {
  if (!featureLayerGroup) return;
  for (const [key, entry] of featureEntries.entries()) {
    const { layer, feature } = entry;
    const vis = computeFeatureVisualState(feature, {
      selectedStatuses: props.selectedStatuses,
      highlightedCategory: props.highlightedCategory,
      hoveredCode: hoveredKey,
      selectedCode: props.selectedFeatureKey,
      qualityAlertActive: props.qualityAlertActive,
      alertFlashOn,
      showLabels: props.showLabels,
    });

    const isOnMap = featureLayerGroup.hasLayer(layer);
    if (!vis.visible) {
      if (layer.getTooltip()) {
        layer.closeTooltip();
        layer.unbindTooltip();
      }
      if (isOnMap) featureLayerGroup.removeLayer(layer);
      entry.lastStyleKey = '';
      continue;
    }
    if (!isOnMap) featureLayerGroup.addLayer(layer);

    const styleKey = `${vis.strokeColor}|${vis.fillColor}|${vis.weight}|${vis.opacity}|${vis.fillOpacity}|${vis.dashArray || ''}`;
    if (entry.lastStyleKey !== styleKey) {
      layer.setStyle({
        color: vis.strokeColor,
        fillColor: vis.fillColor,
        weight: vis.weight,
        opacity: vis.opacity,
        fillOpacity: vis.fillOpacity,
        dashArray: vis.dashArray,
      });
      entry.lastStyleKey = styleKey;
    }

    if (vis.showLabel) {
      if (!layer.getTooltip()) {
        const tooltipPlacement = getTooltipPlacement(feature);
        layer.bindTooltip(escapeText(feature.name), {
          permanent: true,
          direction: tooltipPlacement.direction,
          offset: tooltipPlacement.offset,
          className: 'expo-label-tooltip',
          interactive: false,
        });
      }
      if (!layer.isTooltipOpen()) {
        layer.openTooltip();
      }
    } else if (layer.getTooltip()) {
      layer.unbindTooltip();
    }

    if (key === props.selectedFeatureKey || key === hoveredKey) {
      layer.bringToFront();
    }
  }
}

function renderAlertMarkers() {
  if (!alertMarkerGroup || !map) return;
  alertMarkerGroup.clearLayers();
  if (!props.qualityAlertActive) return;

  for (const feature of props.features || []) {
    if (!feature?.hasPendingQualityDefect) continue;
    if (!props.selectedStatuses.includes(feature.status)) continue;
    const center = getFeatureCenter(feature);
    const label = escapeText(`质量告警：${feature.name}`);
    const icon = L.divIcon({
      className: 'expo-marker-shell',
      html: `<button type="button" class="expo-pulse-red" aria-label="${label}" title="${label}">!</button>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
    const marker = L.marker(center, { icon, pane: 'expoAlertPane', zIndexOffset: 600 });
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      emit('select-feature', {
        feature,
        latLng: center,
        point: map.latLngToContainerPoint(center),
      });
    });
    marker.addTo(alertMarkerGroup);
  }
}

function syncAlertTimer() {
  if (alertTimer) {
    clearInterval(alertTimer);
    alertTimer = null;
  }
  alertFlashOn = false;
  if (props.qualityAlertActive) {
    alertFlashOn = true;
    alertTimer = setInterval(() => {
      alertFlashOn = !alertFlashOn;
      applyAllFeatureStyles();
    }, 650);
  }
  applyAllFeatureStyles();
  renderAlertMarkers();
}

function rebuildFeatureLayers() {
  if (!featureLayerGroup || !map) return;
  for (const { layer } of featureEntries.values()) {
    if (layer.getTooltip()) {
      layer.closeTooltip();
      layer.unbindTooltip();
    }
  }
  featureLayerGroup.clearLayers();
  featureEntries.clear();
  hoveredKey = null;
  blockLayerReady = false;

  for (const feature of props.features || []) {
    const key = getFeatureKey(feature);
    const layer = createVectorLayerForFeature(feature);
    if (!layer || !key) continue;

    layer.on('mouseover', () => {
      hoveredKey = key;
      applyAllFeatureStyles();
      if (mapContainer.value) mapContainer.value.style.cursor = 'pointer';
    });
    layer.on('mouseout', () => {
      if (hoveredKey === key) hoveredKey = null;
      applyAllFeatureStyles();
      if (mapContainer.value) mapContainer.value.style.cursor = '';
    });
    layer.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      const latLng = [e.latlng.lat, e.latlng.lng];
      emit('select-feature', {
        feature,
        latLng,
        point: map.latLngToContainerPoint(e.latlng),
      });
    });

    featureEntries.set(key, { layer, feature });
    featureLayerGroup.addLayer(layer);
  }

  blockLayerReady = true;
  emit('layer-ready', true);
  applyAllFeatureStyles();
  renderAlertMarkers();
}

function renderOmissionMarkers() {
  if (!omissionMarkerGroup || !map) return;
  omissionMarkerGroup.clearLayers();

  for (const omission of props.omissions || []) {
    const count = omission.records?.length || 0;
    const label = escapeText(`拍照遗漏预警：${omission.featureName}（${count}项）`);
    const icon = L.divIcon({
      className: 'expo-marker-shell',
      html: `<button type="button" class="expo-pulse-amber" aria-label="${label}" title="${label}">${count}</button>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    const marker = L.marker(omission.latLng, { icon, pane: 'expoAlertPane', zIndexOffset: 700 });
    marker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      emit('select-omission', {
        omission,
        latLng: omission.latLng,
        point: map.latLngToContainerPoint(omission.latLng),
      });
    });
    marker.addTo(omissionMarkerGroup);
  }
}

function drawTrackIntoGroup(group, { points, color, label, dashed = false }) {
  if (!Array.isArray(points) || points.length < 2) return;
  const latLngs = points.map((p) => [p.lat, p.lng]);

  // Dark halo underneath for high contrast over satellite imagery.
  L.polyline(latLngs, {
    color: '#02100d',
    weight: dashed ? 6.5 : 5.5,
    opacity: 0.72,
    interactive: false,
  }).addTo(group);

  const line = L.polyline(latLngs, {
    color,
    weight: dashed ? 3.5 : 3,
    opacity: 0.96,
    dashArray: dashed ? '8 5' : null,
  }).addTo(group);

  if (label) {
    line.bindTooltip(escapeText(label), {
      sticky: true,
      className: 'expo-label-tooltip',
    });
  }

  const start = latLngs[0];
  const end = latLngs[latLngs.length - 1];
  const makePin = (char, bg, title) =>
    L.divIcon({
      className: 'expo-marker-shell',
      html: `<span class="expo-track-pin" style="background:${bg}" title="${escapeText(title)}">${char}</span>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

  L.marker(start, {
    icon: makePin('起', '#10b981', `${label} 起点 ${points[0].time || ''}`),
    interactive: false,
    zIndexOffset: 500,
  }).addTo(group);
  L.marker(end, {
    icon: makePin('终', color, `${label} 终点 ${points[points.length - 1].time || ''}`),
    interactive: false,
    zIndexOffset: 520,
  }).addTo(group);
}

function renderPatrolTracks() {
  if (!patrolTrackGroup) return;
  patrolTrackGroup.clearLayers();
  for (const t of props.patrolTracks || []) {
    const roleText = t.role === 'supervisor' ? '监理' : '监管';
    drawTrackIntoGroup(patrolTrackGroup, {
      points: t.points,
      color: t.color || '#38BDF8',
      label: `${t.personName}（${roleText} · ${t.date} · ${t.points.length}点）`,
    });
  }
}

function renderDeviceTrack() {
  if (!deviceTrackGroup) return;
  deviceTrackGroup.clearLayers();
  if (!props.deviceTrack?.points?.length) return;
  drawTrackIntoGroup(deviceTrackGroup, {
    points: props.deviceTrack.points,
    color: '#2EE69A',
    dashed: true,
    label: `记录仪轨迹：${props.deviceTrack.personName}（${props.deviceTrack.date} · ${props.deviceTrack.points.length}点）`,
  });
}

function emitAnchorPoint() {
  if (!map || !mapContainer.value || !props.anchorLatLng) return;
  const pt = map.latLngToContainerPoint(props.anchorLatLng);
  emit('anchor-move', {
    x: pt.x,
    y: pt.y,
    width: mapContainer.value.clientWidth,
    height: mapContainer.value.clientHeight,
  });
}

function syncMapDataset() {
  if (!map || !mapContainer.value) return;
  const c = map.getCenter();
  const z = map.getZoom();
  mapContainer.value.dataset.zoom = String(z);
  mapContainer.value.dataset.center = `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`;
  mapContainer.value.classList.toggle('expo-zoom-overview', z <= 11);
}

function getSafeFitPadding(leftOpen = true, rightOpen = true) {
  const w = mapContainer.value?.clientWidth || 1440;
  const isWide = w >= 1536;
  const left = leftOpen ? (isWide ? 328 : 298) : 92;
  const right = rightOpen ? (isWide ? 384 : 346) : 92;
  return {
    paddingTopLeft: [left, 114],
    paddingBottomRight: [right, 114],
  };
}

function fitCity(cityName = DEFAULT_CITY_NAME, { leftOpen = true, rightOpen = true, animate = false } = {}) {
  if (!map) return;
  const cityGeo = JILIN_CITY_GEO_MAP?.[cityName];
  map.stop();
  if (cityGeo) {
    const bounds = L.geoJSON(cityGeo).getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        ...getSafeFitPadding(leftOpen, rightOpen),
        maxZoom: 10,
        animate,
      });
      syncMapDataset();
      renderOverviewOverlays();
      return;
    }
  }
  map.setView(DEFAULT_CITY_CENTER, 9, { animate });
  syncMapDataset();
  renderOverviewOverlays();
}

function fitBlock({ leftOpen = true, rightOpen = true, animate = false } = {}) {
  if (!map) return;
  const coords = [];
  for (const f of props.features || []) {
    coords.push(...getFeatureBoundsCoords(f));
  }
  if (coords.length === 0 && props.areaGeometry) {
    coords.push(...getFeatureBoundsCoords({ geometry: props.areaGeometry }));
  }
  if (coords.length === 0) {
    fitCity(DEFAULT_CITY_NAME, { leftOpen, rightOpen, animate });
    return;
  }
  const bounds = L.latLngBounds(coords);
  if (bounds.isValid()) {
    map.stop();
    map.fitBounds(bounds, {
      ...getSafeFitPadding(leftOpen, rightOpen),
      maxZoom: 16,
      animate,
    });
    syncMapDataset();
    renderOverviewOverlays();
  }
}

function flyToFeature(keyOrCode, { leftOpen = true, rightOpen = true } = {}) {
  if (!map) return null;
  const entry = featureEntries.get(keyOrCode);
  if (!entry) return null;
  const center = getFeatureCenter(entry.feature);
  const coords = getFeatureBoundsCoords(entry.feature);
  map.stop();
  if (coords.length >= 2) {
    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, {
      ...getSafeFitPadding(leftOpen, rightOpen),
      maxZoom: 15,
      animate: true,
      duration: 0.45,
    });
  } else {
    map.flyTo(center, 15, { duration: 0.45 });
  }
  return {
    center,
    point: map.latLngToContainerPoint(center),
  };
}

function fitPoints(points, { leftOpen = true, rightOpen = true } = {}) {
  if (!map || !Array.isArray(points) || points.length === 0) return;
  const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
  if (bounds.isValid()) {
    map.fitBounds(bounds, {
      ...getSafeFitPadding(leftOpen, rightOpen),
      maxZoom: 16,
      animate: true,
      duration: 0.4,
    });
  }
}

function zoomIn() {
  if (!map) return;
  map.stop();
  map.zoomIn();
}

function zoomOut() {
  if (!map) return;
  map.stop();
  map.zoomOut();
}

function isLayerReady() {
  return Boolean(map && featureLayerGroup && blockLayerReady);
}

function projectLatLng(latLng) {
  if (!map || !mapContainer.value || !latLng) return null;
  const pt = map.latLngToContainerPoint(latLng);
  return {
    x: pt.x,
    y: pt.y,
    width: mapContainer.value.clientWidth,
    height: mapContainer.value.clientHeight,
  };
}

function getContainerSize() {
  return {
    width: mapContainer.value?.clientWidth || 1440,
    height: mapContainer.value?.clientHeight || 900,
  };
}

function retryTiles() {
  attachTiandituTiles(true);
}

defineExpose({
  fitCity,
  fitBlock,
  flyToFeature,
  fitPoints,
  zoomIn,
  zoomOut,
  isLayerReady,
  projectLatLng,
  getContainerSize,
  retryTiles,
});

onMounted(() => {
  if (!mapContainer.value) return;
  map = L.map(mapContainer.value, {
    center: DEFAULT_CITY_CENTER,
    zoom: 9,
    minZoom: 6,
    maxZoom: 18,
    zoomControl: false,
    attributionControl: false,
    preferCanvas: false,
  });

  const alertPane = map.createPane('expoAlertPane');
  alertPane.style.zIndex = '680';

  createTacticalGridLayer().addTo(map);
  adminLayerGroup = L.layerGroup().addTo(map);
  featureLayerGroup = L.layerGroup().addTo(map);
  patrolTrackGroup = L.layerGroup().addTo(map);
  deviceTrackGroup = L.layerGroup().addTo(map);
  overviewLabelGroup = L.layerGroup().addTo(map);
  alertMarkerGroup = L.layerGroup().addTo(map);
  omissionMarkerGroup = L.layerGroup().addTo(map);

  attachTiandituTiles(false);
  renderAdminBoundaries();
  renderPlanningZone();
  rebuildFeatureLayers();
  renderOmissionMarkers();
  renderPatrolTracks();
  renderDeviceTrack();
  syncAlertTimer();

  if (props.initialFocusCity) {
    fitCity(DEFAULT_CITY_NAME, { animate: false });
  } else {
    fitBlock({ animate: false });
  }

  map.on('click', () => emit('blank-click'));
  map.on('move zoom moveend viewreset resize', emitAnchorPoint);
  map.on('moveend zoomend', () => {
    syncMapDataset();
    renderOverviewOverlays();
  });

  resizeObserver = new ResizeObserver(() => {
    map?.invalidateSize({ animate: false });
    emitAnchorPoint();
    syncMapDataset();
  });
  resizeObserver.observe(mapContainer.value);
});

watch(() => [props.cityName, props.countyName], renderAdminBoundaries);
watch(() => [props.areaGeometry, props.showPlanningZone], () => {
  renderPlanningZone();
  renderOverviewOverlays();
});
watch(() => [props.features, props.blockName], () => {
  rebuildFeatureLayers();
  renderOverviewOverlays();
});
watch(
  () => [props.selectedStatuses, props.highlightedCategory, props.selectedFeatureKey, props.showLabels],
  () => {
    applyAllFeatureStyles();
    renderAlertMarkers();
  },
  { deep: true }
);
watch(() => props.qualityAlertActive, syncAlertTimer);
watch(() => props.omissions, renderOmissionMarkers, { deep: true });
watch(() => props.patrolTracks, renderPatrolTracks, { deep: true });
watch(() => props.deviceTrack, renderDeviceTrack, { deep: true });
watch(() => props.basemapMode, () => attachTiandituTiles(true));
watch(() => props.anchorLatLng, emitAnchorPoint);

onBeforeUnmount(() => {
  if (alertTimer) {
    clearInterval(alertTimer);
    alertTimer = null;
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
  detachRemoteTiles();
  if (map) {
    for (const { layer } of featureEntries.values()) {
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
  overviewLabelGroup?.clearLayers();
  overviewLabelGroup = null;
  featureEntries.clear();
  blockLayerReady = false;
});
</script>
