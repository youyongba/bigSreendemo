<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  ChevronRight,
  Crosshair,
  Layers,
  Minus,
  Plus,
} from 'lucide-vue-next';
import { JILIN_GEO_JSON } from '../data/jilinGeo.js';
import { JILIN_CITY_GEO_MAP } from '../data/jilinSubMaps.js';
import {
  calcMapCountyStats,
  calcMapOverlayPoints,
  getCountyGeoJson,
} from '../utils/dashboardCalculations.js';
import {
  TIANDITU_BASE_LAYERS,
  TIANDITU_SUBDOMAINS,
  TRANSPARENT_TILE_DATA_URI,
  buildTiandituTileUrl,
  getRegionFillColor,
  getTiandituKey,
  getTiandituLayerConfig,
  toLatLng,
} from '../utils/tiandituMapConfig.js';

const props = defineProps({
  projects: { type: Array, required: true },
  cityStats: { type: Array, required: true },
  selectedYear: { type: [String, Number], required: true },
  activeLevel: { type: Number, required: true }, // 1 | 2 | 3
  selectedCity: { type: String, default: null },
  selectedCounty: { type: String, default: null },
});

const emit = defineEmits([
  'select-city',
  'select-county',
  'select-project',
  'go-level',
  'open-rectify-detail',
]);

const mapContainerRef = ref(null);
const baseLayerMode = ref('img'); // 'img' | 'vec' | 'ter'
const showSafetyPoints = ref(true);
const showRecorderPoints = ref(true);
const showTownships = ref(true);
const showRectifyPoints = ref(true);

const tiandituKey = getTiandituKey();

let mapInstance = null;
let baseTileLayer = null;
let labelTileLayer = null;
let boundaryGeoLayer = null;
let regionLabelGroup = null;
let markerGroup = null;
let mapResizeObserver = null;
let lastFittedScopeKey = '';

const overlay = computed(() => calcMapOverlayPoints(props.projects));

const summary = computed(() => {
  const totalCount = props.projects.length;
  const totalAreaMu = props.projects.reduce((s, p) => s + p.areaMu, 0);
  const totalInvestmentYi =
    props.projects.reduce((s, p) => s + p.totalInvestment, 0) / 10000;
  return {
    totalCount,
    totalAreaMu: Math.round(totalAreaMu * 10) / 10,
    totalInvestmentYi: Math.round(totalInvestmentYi * 100) / 100,
  };
});

function syncBaseTileLayers() {
  if (!mapInstance) return;
  const config = getTiandituLayerConfig(baseLayerMode.value);
  const className =
    config.id === 'vec'
      ? 'tianditu-layer-vec'
      : config.id === 'ter'
        ? 'tianditu-layer-ter'
        : 'tianditu-layer-img';

  if (baseTileLayer) {
    mapInstance.removeLayer(baseTileLayer);
    baseTileLayer = null;
  }
  if (labelTileLayer) {
    mapInstance.removeLayer(labelTileLayer);
    labelTileLayer = null;
  }

  baseTileLayer = L.tileLayer(buildTiandituTileUrl(config.baseLayer, tiandituKey), {
    subdomains: TIANDITU_SUBDOMAINS,
    minZoom: 3,
    maxZoom: 18,
    className,
    errorTileUrl: TRANSPARENT_TILE_DATA_URI,
  }).addTo(mapInstance);

  labelTileLayer = L.tileLayer(buildTiandituTileUrl(config.labelLayer, tiandituKey), {
    subdomains: TIANDITU_SUBDOMAINS,
    minZoom: 3,
    maxZoom: 18,
    className: config.id === 'vec' ? 'tianditu-layer-vec' : '',
    errorTileUrl: TRANSPARENT_TILE_DATA_URI,
    pane: 'overlayPane',
  }).addTo(mapInstance);

  baseTileLayer.bringToBack();
}

function getActiveGeoJson() {
  if (props.activeLevel === 2 && props.selectedCity && JILIN_CITY_GEO_MAP[props.selectedCity]) {
    return JILIN_CITY_GEO_MAP[props.selectedCity];
  }
  if (props.activeLevel === 3 && props.selectedCity && props.selectedCounty) {
    const countyGeo = getCountyGeoJson(props.selectedCity, props.selectedCounty);
    if (countyGeo) return countyGeo;
  }
  return JILIN_GEO_JSON;
}

function createCircleIcon(color, size, borderColor = '#08101E') {
  return L.divIcon({
    className: 'jilin-marker-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:1.5px solid ${borderColor};box-shadow:0 0 8px rgba(8,16,30,0.8);"></span>`,
  });
}

function createTriangleIcon(color) {
  return L.divIcon({
    className: 'jilin-marker-icon',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    html: `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><polygon points="7,1 13,12 1,12" fill="${color}" stroke="#08101E" stroke-width="1.3"/></svg>`,
  });
}

function createSquareIcon(color) {
  return L.divIcon({
    className: 'jilin-marker-icon',
    iconSize: [10, 10],
    iconAnchor: [5, 5],
    html: `<span style="display:block;width:10px;height:10px;border-radius:2px;background:${color};border:1.2px solid #08101E;box-shadow:0 0 6px rgba(8,16,30,0.8);"></span>`,
  });
}

function createTownshipIcon(name) {
  return L.divIcon({
    className: 'jilin-marker-icon',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<div class="relative flex flex-col items-center">
      <span class="whitespace-nowrap px-1.5 py-0.5 rounded bg-[#08101E]/85 border border-violet-500/60 text-[10px] font-medium text-slate-100 shadow-md -translate-y-5 pointer-events-none">${name}</span>
      <span style="width:9px;height:9px;border-radius:9999px;background:#A78BFA;border:1.5px solid #08101E;margin-top:-14px;box-shadow:0 0 8px rgba(167,139,250,0.75);"></span>
    </div>`,
  });
}

function createRectifyIcon() {
  return L.divIcon({
    className: 'jilin-marker-icon',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    html: `<span class="relative flex h-4 w-4 items-center justify-center">
      <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75"></span>
      <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 border border-rose-100"></span>
    </span>`,
  });
}

function fitToBoundary(animate = true) {
  if (!mapInstance || !boundaryGeoLayer) return;
  const bounds = boundaryGeoLayer.getBounds();
  if (bounds && bounds.isValid()) {
    mapInstance.fitBounds(bounds, {
      padding: props.activeLevel === 3 ? [24, 24] : [14, 14],
      maxZoom: props.activeLevel === 1 ? 9 : props.activeLevel === 2 ? 11 : 13,
      animate,
      duration: 0.4,
    });
  }
}

function renderMapLayers() {
  if (!mapInstance) return;

  const isProvince = props.activeLevel === 1;
  const isCity = props.activeLevel === 2;
  const isCounty = props.activeLevel === 3;

  let mapData = [];
  if (isProvince) {
    mapData = props.cityStats.map((c) => ({
      name: c.name,
      value: c.value,
      totalInvestment: c.totalInvestment,
      areaMu: c.areaMu,
      inProgressCount: c.inProgressCount,
      pendingRectifyCount: c.pendingRectifyCount,
    }));
  } else if (isCity && props.selectedCity) {
    mapData = calcMapCountyStats(props.projects, props.selectedCity);
  } else if (isCounty && props.selectedCounty) {
    mapData = [
      {
        name: props.selectedCounty,
        value: props.projects.length,
        totalInvestment: summary.value.totalInvestmentYi * 10000,
        areaMu: summary.value.totalAreaMu,
        pendingRectifyCount: overlay.value.rectificationPoints.length,
      },
    ];
  }

  const statByName = new Map(mapData.map((d) => [d.name, d]));
  const maxProjects = Math.max(1, ...mapData.map((m) => m.value ?? 0));

  if (boundaryGeoLayer) {
    mapInstance.removeLayer(boundaryGeoLayer);
    boundaryGeoLayer = null;
  }
  regionLabelGroup?.clearLayers();
  markerGroup?.clearLayers();

  const geoJson = getActiveGeoJson();
  const baseFillOpacity = baseLayerMode.value === 'img' ? 0.22 : 0.34;

  boundaryGeoLayer = L.geoJSON(geoJson, {
    style: (feature) => {
      const regionName = feature?.properties?.name;
      const d = statByName.get(regionName);
      return {
        color: isCounty ? '#34D399' : '#38BDF8',
        weight: isCounty ? 2.2 : 1.3,
        opacity: isCounty ? 0.95 : 0.8,
        fillColor: isCounty ? '#0EA5E9' : getRegionFillColor(d?.value ?? 0, maxProjects),
        fillOpacity: isCounty ? 0.14 : baseFillOpacity,
      };
    },
    onEachFeature: (feature, layer) => {
      const regionName = feature?.properties?.name ?? '';
      const d = statByName.get(regionName) ?? {};

      const tooltipHtml = [
        `<div style="font-weight:600;color:#F8FAFC;margin-bottom:3px">${regionName}</div>`,
        `<div style="color:#CBD5E1">项目数量：<b>${d.value ?? 0}</b> 个</div>`,
        `<div style="color:#CBD5E1">总投资：<b>${d.totalInvestment ?? 0}</b> 万元 · <b>${d.areaMu ?? 0}</b> 万亩</div>`,
        d.pendingRectifyCount > 0
          ? `<div style="color:#FB7185;margin-top:2px">待整改提醒：${d.pendingRectifyCount} 项</div>`
          : `<div style="color:#94A3B8;font-size:11px;margin-top:2px">${isProvince ? '点击下钻至地市二级' : isCity ? '点击进入县级三级地图' : '县域内详细点位视图'}</div>`,
      ].join('');

      layer.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: 'top',
        className: 'jilin-gis-tooltip',
      });

      layer.on({
        mouseover: (e) => {
          e.target.setStyle({
            fillOpacity: isCounty ? 0.24 : 0.45,
            weight: 2.2,
            color: '#7DD3FC',
          });
        },
        mouseout: (e) => {
          boundaryGeoLayer?.resetStyle(e.target);
        },
        click: () => {
          if (isProvince && regionName) {
            emit('select-city', regionName);
          } else if (isCity && regionName) {
            emit('select-county', regionName);
          }
        },
      });

      // 区域名称常驻标签（一级/二级点击标签也可直接下钻）
      const labelCoords = feature?.properties?.centroid ?? feature?.properties?.center;
      if (Array.isArray(labelCoords) && labelCoords.length >= 2 && regionLabelGroup) {
        const labelMarker = L.marker(toLatLng(labelCoords), {
          interactive: isProvince || isCity,
          keyboard: isProvince || isCity,
          title: isProvince
            ? `进入${regionName}二级地图`
            : isCity
              ? `进入${regionName}三级县域地图`
              : regionName,
          zIndexOffset: 80,
          icon: L.divIcon({
            className: 'jilin-region-label-icon',
            iconSize: [96, 22],
            iconAnchor: [48, 11],
            html: `<div class="text-center text-[11px] font-semibold text-slate-100 drop-shadow-[0_1px_3px_rgba(2,6,23,0.95)] whitespace-nowrap ${
              isProvince || isCity ? 'cursor-pointer hover:text-sky-300' : 'pointer-events-none'
            }">${regionName}</div>`,
          }),
        });
        if (isProvince && regionName) {
          labelMarker.on('click', () => emit('select-city', regionName));
        } else if (isCity && regionName) {
          labelMarker.on('click', () => emit('select-county', regionName));
        }
        regionLabelGroup.addLayer(labelMarker);
      }
    },
  }).addTo(mapInstance);

  // 项目节点
  for (const p of props.projects) {
    const color =
      p.status === '施工中'
        ? '#38BDF8'
        : p.status === '待验收'
          ? '#F59E0B'
          : '#10B981';
    const marker = L.marker(toLatLng(p.coords), {
      title: `项目：${p.name}`,
      icon: createCircleIcon(color, isProvince ? 11 : 13),
      zIndexOffset: 200,
    });
    marker.bindTooltip(
      [
        `<div style="font-weight:600;color:#F8FAFC;margin-bottom:3px">${p.name}</div>`,
        `<div style="color:#94A3B8">所属区县：${p.county} · 状态：<span style="color:#38BDF8">${p.status}</span></div>`,
        `<div style="color:#CBD5E1">总投资：<b>${p.totalInvestment}</b> 万元 · 规模：<b>${p.areaMu}</b> 万亩</div>`,
        `<div style="color:#94A3B8">施工进度：${p.progressPercent}%</div>`,
      ].join(''),
      { direction: 'top', className: 'jilin-gis-tooltip' }
    );
    marker.on('click', () => emit('select-project', p));
    markerGroup?.addLayer(marker);
  }

  // 安全措施点位
  if (showSafetyPoints.value) {
    for (const sp of overlay.value.safetyPoints) {
      const color = sp.status === '待整改' ? '#F43F5E' : '#FBBF24';
      const marker = L.marker(toLatLng(sp.coords), {
        title: `安全措施点位：${sp.name}`,
        icon: createTriangleIcon(color),
        zIndexOffset: 300,
      });
      marker.bindTooltip(
        [
          `<div style="font-weight:600;color:#FBBF24;margin-bottom:3px">安全措施点位 · ${sp.name}</div>`,
          `<div style="color:#CBD5E1">乡镇：${sp.township} · 状态：<span style="color:${sp.status === '待整改' ? '#F43F5E' : '#10B981'}">${sp.status}</span></div>`,
          `<div style="color:#94A3B8">${sp.detail}</div>`,
        ].join(''),
        { direction: 'top', className: 'jilin-gis-tooltip' }
      );
      markerGroup?.addLayer(marker);
    }
  }

  // 记录仪在线点位
  if (showRecorderPoints.value) {
    for (const rp of overlay.value.recorderPoints) {
      const color = rp.online ? '#2DD4BF' : '#64748B';
      const marker = L.marker(toLatLng(rp.coords), {
        title: `记录仪点位：${rp.name}`,
        icon: createSquareIcon(color),
        zIndexOffset: 310,
      });
      marker.bindTooltip(
        [
          `<div style="font-weight:600;color:#2DD4BF;margin-bottom:3px">记录仪点位 · ${rp.name}</div>`,
          `<div style="color:#CBD5E1">设备编码：${rp.deviceCode} · 状态：${rp.online ? '在线回传' : '离线'}</div>`,
          `<div style="color:#94A3B8">所属乡镇：${rp.township}</div>`,
        ].join(''),
        { direction: 'top', className: 'jilin-gis-tooltip' }
      );
      markerGroup?.addLayer(marker);
    }
  }

  // 乡镇点位（二级 & 三级）
  if ((isCity || isCounty) && showTownships.value) {
    for (const tw of overlay.value.townships) {
      const marker = L.marker(toLatLng(tw.coords), {
        title: `乡镇：${tw.name}`,
        icon: createTownshipIcon(tw.name),
        zIndexOffset: 350,
      });
      marker.bindTooltip(
        [
          `<div style="font-weight:600;color:#A78BFA;margin-bottom:3px">${tw.county} · ${tw.name}</div>`,
          `<div style="color:#CBD5E1">建设规模：<b>${tw.areaMu}</b> 万亩 · 进度：<b>${tw.progressPercent}%</b></div>`,
        ].join(''),
        { direction: 'top', className: 'jilin-gis-tooltip' }
      );
      markerGroup?.addLayer(marker);
    }
  }

  // 待整改提示点位（二级 & 三级）
  if ((isCity || isCounty) && showRectifyPoints.value) {
    for (const rect of overlay.value.rectificationPoints) {
      const marker = L.marker(toLatLng(rect.coords), {
        title: `待整改：${rect.township} ${rect.title}`,
        icon: createRectifyIcon(),
        zIndexOffset: 420,
      });
      marker.bindTooltip(
        [
          `<div style="font-weight:600;color:#FB7185;margin-bottom:3px">待整改提示 · ${rect.source}</div>`,
          `<div style="color:#F8FAFC">${rect.township} · ${rect.title}</div>`,
          `<div style="color:#CBD5E1">${rect.detail}</div>`,
        ].join(''),
        { direction: 'top', className: 'jilin-gis-tooltip' }
      );
      marker.on('click', () => emit('open-rectify-detail'));
      markerGroup?.addLayer(marker);
    }
  }

  const scopeKey = `${props.activeLevel}|${props.selectedCity ?? ''}|${props.selectedCounty ?? ''}`;
  if (scopeKey !== lastFittedScopeKey) {
    lastFittedScopeKey = scopeKey;
    fitToBoundary(true);
  }
}

function handleZoomIn() {
  mapInstance?.zoomIn();
}

function handleZoomOut() {
  mapInstance?.zoomOut();
}

function handleResetView() {
  fitToBoundary(true);
}

const handleWindowResize = () => {
  mapInstance?.invalidateSize({ pan: false });
};

onMounted(() => {
  if (!mapContainerRef.value) return;

  mapInstance = L.map(mapContainerRef.value, {
    center: [43.65, 126.15],
    zoom: 7,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    minZoom: 4,
    maxZoom: 18,
    zoomControl: false,
    attributionControl: false,
  });

  regionLabelGroup = L.layerGroup().addTo(mapInstance);
  markerGroup = L.layerGroup().addTo(mapInstance);

  syncBaseTileLayers();
  renderMapLayers();

  window.addEventListener('resize', handleWindowResize);
  if (typeof ResizeObserver !== 'undefined') {
    mapResizeObserver = new ResizeObserver(() => {
      mapInstance?.invalidateSize({ pan: false });
    });
    mapResizeObserver.observe(mapContainerRef.value);
  }
});

watch(baseLayerMode, () => {
  syncBaseTileLayers();
  renderMapLayers();
});

watch(
  () => [
    props.projects,
    props.cityStats,
    props.activeLevel,
    props.selectedCity,
    props.selectedCounty,
    showSafetyPoints.value,
    showRecorderPoints.value,
    showTownships.value,
    showRectifyPoints.value,
  ],
  () => {
    renderMapLayers();
  },
  { deep: true }
);

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleWindowResize);
  mapResizeObserver?.disconnect();
  mapResizeObserver = null;
  mapInstance?.remove();
  mapInstance = null;
  baseTileLayer = null;
  labelTileLayer = null;
  boundaryGeoLayer = null;
  regionLabelGroup = null;
  markerGroup = null;
});
</script>

<template>
  <section
    data-testid="jilin-map-panel"
    class="flex flex-col flex-1 min-h-[380px] bg-[#0E182B] border border-slate-800/90 rounded-lg overflow-hidden"
  >
    <!-- Breadcrumb & Layer Toggles -->
    <div class="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/60 bg-[#0C1628] text-[11px] shrink-0">
      <div class="flex items-center gap-1 text-slate-300">
        <button
          type="button"
          :class="[
            'hover:text-sky-300 transition-colors cursor-pointer',
            activeLevel === 1 ? 'font-semibold text-sky-400' : 'text-slate-400',
          ]"
          @click="emit('go-level', 1)"
        >
          吉林省（一级）
        </button>
        <template v-if="activeLevel >= 2 && selectedCity">
          <ChevronRight class="w-3 h-3 text-slate-500" aria-hidden="true" />
          <button
            type="button"
            :class="[
              'hover:text-sky-300 transition-colors cursor-pointer',
              activeLevel === 2 ? 'font-semibold text-sky-400' : 'text-slate-400',
            ]"
            @click="emit('go-level', 2)"
          >
            {{ selectedCity }}（二级）
          </button>
        </template>
        <template v-if="activeLevel === 3 && selectedCounty">
          <ChevronRight class="w-3 h-3 text-slate-500" aria-hidden="true" />
          <span class="font-semibold text-emerald-400">
            {{ selectedCounty }}（三级县域）
          </span>
        </template>
      </div>

      <!-- 图层打点开关 -->
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] transition-colors cursor-pointer',
            showSafetyPoints
              ? 'bg-amber-950/60 border-amber-600/60 text-amber-300'
              : 'bg-slate-900 border-slate-700 text-slate-500',
          ]"
          @click="showSafetyPoints = !showSafetyPoints"
        >
          <span class="w-2 h-2 rounded-full bg-amber-400" aria-hidden="true" />
          <span>安全措施点位 ({{ overlay.counts.safetyTotal }})</span>
        </button>

        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] transition-colors cursor-pointer',
            showRecorderPoints
              ? 'bg-teal-950/60 border-teal-600/60 text-teal-300'
              : 'bg-slate-900 border-slate-700 text-slate-500',
          ]"
          @click="showRecorderPoints = !showRecorderPoints"
        >
          <span class="w-2 h-2 rounded-sm bg-teal-400" aria-hidden="true" />
          <span>记录仪在线 ({{ overlay.counts.onlineRecorderCount }})</span>
        </button>

        <button
          v-if="activeLevel >= 2"
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] transition-colors cursor-pointer',
            showTownships
              ? 'bg-violet-950/60 border-violet-600/60 text-violet-300'
              : 'bg-slate-900 border-slate-700 text-slate-500',
          ]"
          @click="showTownships = !showTownships"
        >
          <span class="w-2 h-2 rounded-full bg-violet-400" aria-hidden="true" />
          <span>乡镇 ({{ overlay.counts.townshipTotal }})</span>
        </button>

        <button
          v-if="activeLevel >= 2 && overlay.counts.rectificationTotal > 0"
          type="button"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] transition-colors cursor-pointer',
            showRectifyPoints
              ? 'bg-rose-950/70 border-rose-500/70 text-rose-300'
              : 'bg-slate-900 border-slate-700 text-slate-500',
          ]"
          @click="showRectifyPoints = !showRectifyPoints"
        >
          <span class="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
          <span>待整改 ({{ overlay.counts.rectificationTotal }})</span>
        </button>
      </div>
    </div>

    <!-- 二级/三级页面：有待整改数据时主动提示 -->
    <div
      v-if="activeLevel >= 2 && overlay.rectificationPoints.length > 0"
      data-testid="map-rectify-alert"
      class="flex items-center justify-between gap-2 px-3.5 py-1.5 bg-rose-950/65 border-b border-rose-600/50 text-[11px] text-rose-200 shrink-0"
    >
      <div class="flex items-center gap-1.5 min-w-0">
        <AlertTriangle class="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
        <span class="truncate">
          待整改提示：当前区域存在 <strong>{{ overlay.rectificationPoints.length }}</strong> 处待整改点位
          （{{ overlay.rectificationPoints.map((r) => `${r.township}:${r.title}`).slice(0, 2).join('；') }}）
        </span>
      </div>
      <button
        type="button"
        class="text-rose-300 hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('open-rectify-detail')"
      >
        查看整改台账
      </button>
    </div>

    <!-- Tianditu Map Viewport (isolated stacking context so Leaflet panes stay below side drawers) -->
    <div class="relative flex-1 min-h-[260px] isolate z-0">
      <div
        ref="mapContainerRef"
        data-testid="tianditu-jilin-map"
        class="tianditu-gis-map w-full h-full min-h-[260px]"
      />

      <!-- 天地图底图切换 & 缩放复位工具条 -->
      <div class="absolute top-2.5 right-2.5 z-[800] flex items-center gap-1.5">
        <div
          role="group"
          aria-label="天地图底图切换"
          class="flex items-center bg-[#091222]/90 backdrop-blur-sm border border-slate-700/80 rounded-md p-0.5 shadow-lg"
        >
          <span class="px-1.5 text-slate-400" aria-hidden="true">
            <Layers class="w-3 h-3" />
          </span>
          <button
            v-for="layer in TIANDITU_BASE_LAYERS"
            :key="layer.id"
            type="button"
            :data-testid="`tianditu-layer-${layer.id}`"
            :aria-pressed="baseLayerMode === layer.id"
            :class="[
              'px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer',
              baseLayerMode === layer.id
                ? 'bg-sky-500/25 text-sky-300 border border-sky-500/50'
                : 'text-slate-400 hover:text-slate-200 border border-transparent',
            ]"
            @click="baseLayerMode = layer.id"
          >
            {{ layer.label }}
          </button>
        </div>

        <div class="flex items-center bg-[#091222]/90 backdrop-blur-sm border border-slate-700/80 rounded-md p-0.5 shadow-lg">
          <button
            type="button"
            aria-label="放大地图"
            title="放大"
            class="p-1 rounded text-slate-300 hover:text-sky-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
            @click="handleZoomIn"
          >
            <Plus class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="缩小地图"
            title="缩小"
            class="p-1 rounded text-slate-300 hover:text-sky-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
            @click="handleZoomOut"
          >
            <Minus class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="复位视野"
            title="复位视野"
            class="p-1 rounded text-slate-300 hover:text-sky-300 hover:bg-slate-800/80 transition-colors cursor-pointer"
            @click="handleResetView"
          >
            <Crosshair class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <!-- 图例 & 天地图来源标识 -->
      <div class="pointer-events-none absolute bottom-2 left-2.5 z-[800] hidden sm:flex items-center gap-3 px-2.5 py-1 rounded bg-[#091222]/85 border border-slate-800/90 text-[10px] text-slate-300">
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-sky-400" aria-hidden="true" />
          施工项目
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
          已验收
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-amber-400" aria-hidden="true" />
          安全措施
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="w-2 h-2 rounded-sm bg-teal-400" aria-hidden="true" />
          记录仪
        </span>
      </div>

      <div
        data-testid="tianditu-attribution"
        class="pointer-events-none absolute bottom-2 right-2.5 z-[800] px-2 py-0.5 rounded bg-[#091222]/85 border border-slate-800/90 text-[10px] text-slate-400"
      >
        天地图地理信息服务 · Key 已接入
      </div>
    </div>
  </section>
</template>
