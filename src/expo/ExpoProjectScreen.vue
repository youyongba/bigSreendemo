<template>
  <div class="tech-screen-bg flex h-screen w-screen flex-col overflow-hidden text-[#E6FAF5]">
    <!-- Top Header -->
    <ExpoTopBar
      :city-name="currentProject?.city || ''"
      :county-name="currentProject?.county || ''"
      :area-name="currentArea?.name || ''"
      :has-loop-permission="hasLoopPermission"
      :recorder-connected="recorderConnected"
      @back="handleBackToOverview"
      @update:has-loop-permission="handleLoopPermissionChange"
      @update:recorder-connected="handleRecorderConnectionChange"
    />

    <!-- Main Full-Bleed GIS Stage -->
    <main class="relative min-h-0 flex-1 overflow-hidden">
      <TiandituMap
        ref="mapRef"
        :city-name="currentProject?.city || DEFAULT_CITY_NAME"
        :county-name="currentProject?.county || '农安县'"
        :block-name="currentBlock?.name || ''"
        :initial-focus-city="shouldDefaultToChangchun"
        :area-geometry="currentArea?.geometry || null"
        :show-planning-zone="showPlanningZone"
        :features="currentFeatures"
        :selected-statuses="selectedStatuses"
        :highlighted-category="highlightedCategory"
        :selected-feature-key="selectedFeatureKey"
        :show-labels="showLabels"
        :quality-alert-active="qualityAlertActive"
        :omissions="photoOmissionActive ? omissions : []"
        :patrol-tracks="hasLoopPermission ? patrolSummary.visibleTracks : []"
        :device-track="deviceTrack"
        :basemap-mode="basemapMode"
        :anchor-lat-lng="activeAnchorLatLng"
        @select-feature="handleMapSelectFeature"
        @select-omission="handleMapSelectOmission"
        @blank-click="closeAllMapOverlays"
        @focus-block="mapRef?.fitBlock({ leftOpen: leftDrawerOpen, rightOpen: rightDrawerOpen, animate: true })"
        @anchor-move="handleAnchorMove"
        @tile-status="tileStatus = $event"
      />

      <!-- Empty Cascade Banner (F06) -->
      <div
        v-if="cascade.emptyReason"
        data-testid="cascade-empty-banner"
        class="pointer-events-none absolute inset-x-0 top-1/2 z-[840] flex -translate-y-1/2 justify-center px-4"
      >
        <div class="pointer-events-auto rounded-lg border border-emerald-500/35 bg-[#041713]/92 px-5 py-3 text-center shadow-xl backdrop-blur-md">
          <p class="text-sm font-medium text-emerald-100">{{ cascade.emptyReason }}</p>
          <p class="mt-1 text-xs text-emerald-200/60">请通过底部筛选栏切换其他年度、项目类型或项目</p>
        </div>
      </div>

      <!-- Active Single Device Track Chip (F42) -->
      <div
        v-if="deviceTrack"
        data-testid="device-track-chip"
        class="sci-card absolute top-8 z-[850] flex items-center gap-2 rounded-[4px] px-3 py-1.5 text-xs text-[#DDFCF5] transition-[left] duration-200"
        :style="{ left: `${legendLeft}px` }"
      >
        <Route class="h-3.5 w-3.5 shrink-0 text-[#39F8D3]" />
        <span class="tabular-nums">
          {{ deviceTrack.personName }} · {{ deviceTrack.date }} · {{ deviceTrack.points.length }} 点（精度 ≤ 20m）
        </span>
        <button
          type="button"
          aria-label="清除记录仪轨迹"
          class="cursor-pointer rounded p-0.5 text-[#8BCBC0] transition hover:bg-[#0D3C36] hover:text-white"
          @click="deviceTrack = null"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Basemap Switcher & Zoom Controls -->
      <div
        class="absolute top-8 z-[850] flex flex-col items-end gap-2 transition-[right] duration-200"
        :style="{ right: `${controlsRight}px` }"
      >
        <div class="sci-card flex items-center overflow-hidden rounded-[4px] text-xs">
          <button
            type="button"
            :aria-pressed="basemapMode === 'img'"
            class="cursor-pointer px-2.5 py-1.5 transition"
            :class="
              basemapMode === 'img'
                ? 'bg-[#105348]/90 font-medium text-[#72FDE1]'
                : 'text-[#9BCFC5] hover:text-white'
            "
            @click="switchBasemap('img')"
          >
            影像
          </button>
          <button
            type="button"
            :aria-pressed="basemapMode === 'vec'"
            class="cursor-pointer border-l border-[#1E6D60]/65 px-2.5 py-1.5 transition"
            :class="
              basemapMode === 'vec'
                ? 'bg-[#105348]/90 font-medium text-[#72FDE1]'
                : 'text-[#9BCFC5] hover:text-white'
            "
            @click="switchBasemap('vec')"
          >
            矢量
          </button>
        </div>

        <button
          v-if="tileStatus === 'fallback'"
          type="button"
          class="sci-action-btn inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-2 py-1 text-[10px] transition"
          @click="mapRef?.retryTiles()"
        >
          <RefreshCw class="h-3 w-3" />
          离线坐标底图 · 重试
        </button>

        <div class="sci-card flex flex-col overflow-hidden rounded-[4px]">
          <button
            type="button"
            aria-label="放大地图"
            class="cursor-pointer p-1.5 text-[#D8FFF7] transition hover:bg-[#0E433B]"
            @click="mapRef?.zoomIn()"
          >
            <Plus class="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="缩小地图"
            class="cursor-pointer border-t border-[#1E6D60]/65 p-1.5 text-[#D8FFF7] transition hover:bg-[#0E433B]"
            @click="mapRef?.zoomOut()"
          >
            <Minus class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- F15 Floating Legend (shifts smoothly with left drawer) -->
      <div
        data-testid="expo-map-legend"
        class="sci-card absolute bottom-[22px] z-[850] flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-[4px] px-3 py-1.5 text-[11px] text-[#D8F8F1] transition-[left] duration-200"
        :style="{ left: `${legendLeft}px` }"
      >
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block w-4 border-t-2 border-dashed border-[#39F8D3]" />
          行政区边界
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block w-4 border-t-2 border-dashed border-cyan-400" />
          规划区
        </span>
        <span
          v-for="item in legendStatuses"
          :key="item.key"
          class="inline-flex items-center gap-1.5"
        >
          <span class="inline-block h-2.5 w-2.5 rounded-sm" :style="{ backgroundColor: item.hex }" />
          {{ item.label }}
        </span>
      </div>

      <!-- Left Drawer -->
      <ExpoLeftDrawer
        v-model:open="leftDrawerOpen"
        v-model:show-planning-zone="showPlanningZone"
        v-model:show-labels="showLabels"
        v-model:highlighted-category="highlightedCategory"
        v-model:patrol-start-date="patrolStartDate"
        v-model:patrol-end-date="patrolEndDate"
        v-model:selected-supervisor-id="selectedSupervisorId"
        v-model:selected-regulator-id="selectedRegulatorId"
        :features="currentFeatures"
        :categories="currentBlock?.categories || []"
        :selected-statuses="selectedStatuses"
        :quality-alert-active="qualityAlertActive"
        :photo-omission-active="photoOmissionActive"
        :omission-loading="omissionLoading"
        :omission-count="omissions.length"
        :has-loop-permission="hasLoopPermission"
        :supervisors="currentBlock?.patrolPeople?.supervisors || []"
        :regulators="currentBlock?.patrolPeople?.regulators || []"
        :patrol-summary="patrolSummary"
        @toggle-all-statuses="selectedStatuses = toggleAllStatuses(selectedStatuses)"
        @toggle-status="selectedStatuses = toggleSingleStatus(selectedStatuses, $event)"
        @toggle-quality-alert="qualityAlertActive = !qualityAlertActive"
        @toggle-photo-omission="handleTogglePhotoOmission"
      />

      <!-- Right Drawer (strictly independent of map overlays) -->
      <ExpoRightDrawer
        v-model:open="rightDrawerOpen"
        :active-tab="rightActiveTab"
        :tab-loading="rightTabLoading"
        :project="currentProject"
        :area="currentArea"
        :block="currentBlock"
        :empty-reason="cascade.emptyReason || ''"
        :selected-feature-key="selectedFeatureKey"
        :show-ingest="canShowIngest"
        :is-ingested="isCurrentBlockIngested"
        :ingesting="ingesting"
        :ingest-error="ingestError"
        :recorder-connected="recorderConnected"
        :online-map="onlineMap"
        @update:active-tab="handleRightTabChange"
        @locate-feature="handleLocateFeature"
        @ingest-block="handleIngestBlock"
        @open-live-video="openRecorderModal($event, 'live')"
        @open-video-call="openRecorderModal($event, 'call')"
        @query-device-track="handleQueryDeviceTrack"
      />

      <!-- Anchored Feature Click Overlay (F23–F29) -->
      <FeatureOverlayCard
        v-if="selectedFeature"
        v-model:active-tab="overlayTab"
        :feature="selectedFeature"
        :position="featureOverlayPos"
        @close="closeAllMapOverlays"
        @open-inspection="activeInspection = $event"
        @preview-image="lightboxImage = $event"
      />

      <!-- Anchored Photo Omission Overlay (F22) -->
      <PhotoOmissionOverlay
        v-if="selectedOmission"
        :omission="selectedOmission"
        :position="omissionOverlayPos"
        @close="closeAllMapOverlays"
      />

      <!-- Toast Feedback -->
      <div
        v-if="toast"
        role="status"
        aria-live="polite"
        data-testid="expo-toast"
        class="pointer-events-none absolute bottom-16 left-1/2 z-[980] -translate-x-1/2 rounded-md border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-md"
        :class="
          toast.tone === 'error'
            ? 'border-rose-400/55 bg-[#2a0c12]/95 text-rose-100'
            : toast.tone === 'warn'
              ? 'border-amber-400/55 bg-[#261a08]/95 text-amber-100'
              : 'border-[#2EE0C0]/60 bg-[#04241c]/95 text-[#D8FFF7]'
        "
      >
        {{ toast.text }}
      </div>
    </main>

    <!-- Bottom 5-Level Cascade Bar -->
    <ExpoBottomFilterBar
      :year="cascade.year"
      :project-type-code="cascade.projectTypeCode"
      :project-id="cascade.projectId"
      :area-id="cascade.areaId"
      :block-id="cascade.blockId"
      :options="cascade.options"
      @change-year="handleCascadeChange('year', $event)"
      @change-type="handleCascadeChange('projectTypeCode', $event)"
      @change-project="handleCascadeChange('projectId', $event)"
      @change-area="handleCascadeChange('areaId', $event)"
      @change-block="handleCascadeChange('blockId', $event)"
      @focus-city="mapRef?.fitCity(DEFAULT_CITY_NAME, { leftOpen: leftDrawerOpen, rightOpen: rightDrawerOpen, animate: true })"
      @reset-view="mapRef?.fitBlock({ leftOpen: leftDrawerOpen, rightOpen: rightDrawerOpen, animate: true })"
    />

    <!-- Modals -->
    <QualityInspectionModal
      :inspection="activeInspection"
      :project-name="currentProject?.name || ''"
      :block-name="currentBlock?.name || ''"
      :feature-name="selectedFeature?.name || ''"
      @close="activeInspection = null"
      @preview-image="lightboxImage = $event"
    />

    <ExpoRecorderModal
      :person="recorderModal.person"
      :mode="recorderModal.mode"
      @close="recorderModal = { person: null, mode: 'live' }"
    />

    <ImageLightbox :image="lightboxImage" @close="lightboxImage = null" />
  </div>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { Minus, Plus, RefreshCw, Route, X } from 'lucide-vue-next';
import { createExpoCatalog } from './data/expoSeedData.js';
import {
  buildExpoQuery,
  clampOverlayPosition,
  computeLegendOffset,
  DEFAULT_CITY_NAME,
  findAutoLocateTarget,
  getFeatureCenter,
  getTodayIso,
  parseExpoQuery,
  resolveCascadeSelection,
  selectPatrolTracks,
  shouldFocusDefaultCity,
  shouldShowIngestButton,
  STATUS_LIST,
  STATUS_META,
  toggleAllStatuses,
  toggleSingleStatus,
  validateBlockForIngestion,
} from './expoLogic.js';
import {
  fetchDeviceTrack,
  fetchPhotoOmissions,
  fetchTabOverview,
  loadIngestedBlockIds,
  refreshRecorderOnlineStatuses,
  submitBlockIngest,
} from './expoService.js';
import ExpoTopBar from './components/ExpoTopBar.vue';
import TiandituMap from './components/TiandituMap.vue';
import ExpoLeftDrawer from './components/ExpoLeftDrawer.vue';
import ExpoRightDrawer from './components/ExpoRightDrawer.vue';
import ExpoBottomFilterBar from './components/ExpoBottomFilterBar.vue';
import FeatureOverlayCard from './components/FeatureOverlayCard.vue';
import PhotoOmissionOverlay from './components/PhotoOmissionOverlay.vue';
import QualityInspectionModal from './components/QualityInspectionModal.vue';
import ExpoRecorderModal from './components/ExpoRecorderModal.vue';
import ImageLightbox from './components/ImageLightbox.vue';

const navigate = inject('navigate', null);
const catalog = createExpoCatalog();
const initialQuery = parseExpoQuery(window.location.search, window.location.hash);
const shouldDefaultToChangchun = shouldFocusDefaultCity(initialQuery);

const mapRef = ref(null);
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1440);
const isWide = computed(() => viewportWidth.value >= 1536);

// Cascade selection (F01–F07)
const cascade = ref(
  resolveCascadeSelection(catalog, initialQuery, { inferParents: true })
);
const enableIngestOverride = ref(Boolean(initialQuery.enableIngest));
const hasLoopPermission = ref(initialQuery.hasLoop === null ? true : initialQuery.hasLoop);
const recorderConnected = ref(true);

const currentProject = computed(() => cascade.value.current.project);
const currentArea = computed(() => cascade.value.current.area);
const currentBlock = computed(() => cascade.value.current.block);
const currentFeatures = computed(() => currentBlock.value?.features || []);

// Drawers & map chrome
const leftDrawerOpen = ref(true);
const rightDrawerOpen = ref(true);
const basemapMode = ref('img');
const tileStatus = ref('loading');

const legendLeft = computed(() =>
  computeLegendOffset({ leftOpen: leftDrawerOpen.value, isWide: isWide.value })
);
const controlsRight = computed(() =>
  rightDrawerOpen.value ? (isWide.value ? 378 : 342) : 88
);
const legendStatuses = STATUS_LIST.map((k) => STATUS_META[k]);

// Left drawer filters & alerts
const selectedStatuses = ref([...STATUS_LIST]);
const showPlanningZone = ref(true);
const showLabels = ref(false);
const highlightedCategory = ref('ALL');
const qualityAlertActive = ref(false);
const photoOmissionActive = ref(false);
const omissionLoading = ref(false);
const omissions = ref([]);
let omissionReqSeq = 0;

// Patrol tracks (F43–F47)
const todayIso = getTodayIso();
const patrolStartDate = ref(todayIso);
const patrolEndDate = ref(todayIso);
const selectedSupervisorId = ref('ALL');
const selectedRegulatorId = ref('NONE');

const patrolSummary = computed(() => {
  if (!hasLoopPermission.value || !currentBlock.value) {
    return {
      visibleTracks: [],
      totalMatched: 0,
      wasCapped: false,
      droppedCount: 0,
      rawPointsCount: 0,
      validPointsCount: 0,
    };
  }
  return selectPatrolTracks({
    tracks: currentBlock.value.patrolTracks || [],
    startDate: patrolStartDate.value,
    endDate: patrolEndDate.value,
    supervisorId: selectedSupervisorId.value,
    regulatorId: selectedRegulatorId.value,
  });
});

// Single recorder device track (F42)
const deviceTrack = ref(null);

// Right drawer lazy tab cache (F30–F32)
const rightActiveTab = ref('block');
const rightTabLoading = ref(false);
const loadedTabCache = new Set();
let tabReqSeq = 0;

function getCacheKey(tabKey) {
  return `${currentBlock.value?.id || currentProject.value?.id || 'none'}:${tabKey}`;
}
// Mark initial default block tab ready immediately so first paint shows full data.
loadedTabCache.add(getCacheKey('block'));

async function handleRightTabChange(tabKey) {
  rightActiveTab.value = tabKey;
  const key = getCacheKey(tabKey);
  if (loadedTabCache.has(key)) {
    rightTabLoading.value = false;
    return;
  }
  const seq = ++tabReqSeq;
  rightTabLoading.value = true;
  await fetchTabOverview(tabKey, currentBlock.value?.id);
  if (seq !== tabReqSeq) return;
  loadedTabCache.add(key);
  rightTabLoading.value = false;
  if (tabKey === 'personnel') {
    refreshOnlineStatuses();
  }
}

// Ingestion (F35–F36)
const ingestedIds = ref(loadIngestedBlockIds());
const ingesting = ref(false);
const ingestError = ref('');

const isCurrentBlockIngested = computed(() =>
  Boolean(currentBlock.value?.id && ingestedIds.value.has(String(currentBlock.value.id)))
);
const canShowIngest = computed(() =>
  shouldShowIngestButton({
    block: currentBlock.value,
    isIngested: isCurrentBlockIngested.value,
    enableIngestOverride: enableIngestOverride.value,
  })
);

// Anchored Overlays (F14, F22–F29)
const selectedFeature = ref(null);
const selectedOmission = ref(null);
const overlayTab = ref('progress');
const activeAnchorLatLng = ref(null);
const anchorScreen = ref({ x: 640, y: 360, width: 1440, height: 790 });

const selectedFeatureKey = computed(() =>
  selectedFeature.value
    ? selectedFeature.value.typeCodeUnion || selectedFeature.value.id
    : null
);

function computeClamped(width, height) {
  const leftInset = leftDrawerOpen.value ? (isWide.value ? 306 : 278) : 80;
  const rightInset = rightDrawerOpen.value ? (isWide.value ? 366 : 330) : 80;
  return clampOverlayPosition({
    x: anchorScreen.value.x,
    y: anchorScreen.value.y,
    width,
    height,
    containerWidth: anchorScreen.value.width || 1440,
    containerHeight: anchorScreen.value.height || 780,
    leftInset,
    rightInset,
    topInset: 28,
    bottomInset: 68,
  });
}

const featureOverlayPos = computed(() => computeClamped(364, 424));
const omissionOverlayPos = computed(() => computeClamped(328, 300));

// Modals
const activeInspection = ref(null);
const recorderModal = ref({ person: null, mode: 'live' });
const lightboxImage = ref(null);

// Recorder 60s polling (F39)
const onlineMap = ref({});
let pollTimer = null;

async function refreshOnlineStatuses() {
  const managers = currentBlock.value?.managers || [];
  onlineMap.value = await refreshRecorderOnlineStatuses(managers, recorderConnected.value);
}

// Toast
const toast = ref(null);
let toastTimer = null;
function showToast(text, tone = 'info') {
  if (toastTimer) clearTimeout(toastTimer);
  toast.value = { text, tone };
  toastTimer = setTimeout(() => {
    toast.value = null;
  }, 3200);
}

function syncUrl() {
  const qs = buildExpoQuery({
    year: cascade.value.year,
    projectTypeCode: cascade.value.projectTypeCode,
    projectId: cascade.value.projectId,
    areaId: cascade.value.areaId,
    blockId: cascade.value.blockId,
    enableIngest: enableIngestOverride.value,
    hasLoop: hasLoopPermission.value,
  });
  const useHash =
    !window.location.pathname.startsWith('/expo/project') &&
    window.location.hash.startsWith('#/expo/project');
  const nextUrl = useHash ? `#/expo/project${qs}` : `/expo/project${qs}`;
  try {
    window.history.replaceState({}, '', nextUrl);
  } catch {
    // Ignore history restrictions inside sandboxed frames.
  }
}

function closeAllMapOverlays() {
  selectedFeature.value = null;
  selectedOmission.value = null;
  activeAnchorLatLng.value = null;
  activeInspection.value = null;
}

function resetBlockScopedState() {
  closeAllMapOverlays();
  recorderModal.value = { person: null, mode: 'live' };
  lightboxImage.value = null;
  qualityAlertActive.value = false;
  photoOmissionActive.value = false;
  omissionLoading.value = false;
  omissionReqSeq += 1;
  omissions.value = [];
  highlightedCategory.value = 'ALL';
  selectedStatuses.value = [...STATUS_LIST];
  deviceTrack.value = null;
  ingestError.value = '';
  selectedSupervisorId.value = 'ALL';
  selectedRegulatorId.value = 'NONE';
  // Keep showLabels preserved across filtering (F18).
  loadedTabCache.add(getCacheKey(rightActiveTab.value));
}

function handleCascadeChange(level, value) {
  const desired = {
    year: cascade.value.year,
    projectTypeCode: cascade.value.projectTypeCode,
    projectId: cascade.value.projectId,
    areaId: cascade.value.areaId,
    blockId: cascade.value.blockId,
  };
  desired[level] = value || null;

  // Strictly reset lower levels when any parent changes (F01–F06).
  const order = ['year', 'projectTypeCode', 'projectId', 'areaId', 'blockId'];
  const idx = order.indexOf(level);
  for (let i = idx + 1; i < order.length; i += 1) {
    desired[order[i]] = null;
  }

  cascade.value = resolveCascadeSelection(catalog, desired, { inferParents: false });
  resetBlockScopedState();
  syncUrl();
  refreshOnlineStatuses();

  nextTick(() => {
    mapRef.value?.fitBlock({
      leftOpen: leftDrawerOpen.value,
      rightOpen: rightDrawerOpen.value,
      animate: true,
    });
  });
}

function handleAnchorMove(pt) {
  if (pt) anchorScreen.value = pt;
}

function handleMapSelectFeature({ feature, latLng, point }) {
  selectedOmission.value = null;
  selectedFeature.value = feature;
  overlayTab.value = 'progress';
  activeAnchorLatLng.value = latLng;
  const size = mapRef.value?.getContainerSize() || { width: 1440, height: 780 };
  if (point) {
    anchorScreen.value = { x: point.x, y: point.y, width: size.width, height: size.height };
  }
  // Right drawer state intentionally untouched (F14/F30–F36 isolation).
}

function handleMapSelectOmission({ omission, latLng, point }) {
  selectedFeature.value = null;
  selectedOmission.value = omission;
  activeAnchorLatLng.value = latLng;
  const size = mapRef.value?.getContainerSize() || { width: 1440, height: 780 };
  if (point) {
    anchorScreen.value = { x: point.x, y: point.y, width: size.width, height: size.height };
  }
}

function handleLocateFeature(feature) {
  if (!feature) return;
  // Ensure the feature's status is visible if user locates it from the list.
  if (feature.status && !selectedStatuses.value.includes(feature.status)) {
    selectedStatuses.value = [...selectedStatuses.value, feature.status];
  }
  const key = feature.typeCodeUnion || feature.id;
  const center = getFeatureCenter(feature);
  nextTick(() => {
    const res = mapRef.value?.flyToFeature(key, {
      leftOpen: leftDrawerOpen.value,
      rightOpen: rightDrawerOpen.value,
    });
    const projected = res?.point || mapRef.value?.projectLatLng(center);
    handleMapSelectFeature({
      feature,
      latLng: res?.center || center,
      point: projected,
    });
  });
}

async function handleTogglePhotoOmission() {
  if (omissionLoading.value) return; // F21 duplicate-click guard
  if (photoOmissionActive.value) {
    photoOmissionActive.value = false;
    omissions.value = [];
    if (selectedOmission.value) closeAllMapOverlays();
    return;
  }
  const seq = ++omissionReqSeq;
  omissionLoading.value = true;
  const items = await fetchPhotoOmissions(currentBlock.value);
  if (seq !== omissionReqSeq) return;
  omissionLoading.value = false;
  omissions.value = items;
  photoOmissionActive.value = true;
  if (items.length === 0) {
    showToast('当前标段暂无拍照遗漏记录', 'info');
  }
}

async function handleIngestBlock() {
  if (ingesting.value || !currentBlock.value) return;
  ingestError.value = '';

  const check = validateBlockForIngestion({
    block: currentBlock.value,
    layerReady: Boolean(mapRef.value?.isLayerReady()),
    features: currentFeatures.value,
  });
  if (!check.valid) {
    ingestError.value = check.message;
    showToast(check.message, 'error');
    return;
  }

  ingesting.value = true;
  const res = await submitBlockIngest(currentBlock.value);
  ingesting.value = false;
  if (!res.ok) {
    ingestError.value = res.message;
    showToast(res.message, 'error');
    return;
  }
  ingestedIds.value = res.ingestedIds;
  showToast(res.message, 'info');
}

function openRecorderModal(person, mode) {
  if (!recorderConnected.value) {
    showToast('记录仪平台未连接，无法发起音视频会话。', 'warn');
    return;
  }
  recorderModal.value = { person, mode };
}

async function handleQueryDeviceTrack({ person, date }) {
  const res = await fetchDeviceTrack(currentBlock.value, person, date);
  if (res.points.length < 2) {
    showToast(res.message || '该日期暂无有效轨迹记录。', 'warn');
    return;
  }
  deviceTrack.value = {
    personId: person.id,
    personName: person.name,
    date,
    points: res.points,
  };
  nextTick(() => {
    mapRef.value?.fitPoints(res.points, {
      leftOpen: leftDrawerOpen.value,
      rightOpen: rightDrawerOpen.value,
    });
  });
  if (res.filteredOutCount > 0) {
    showToast(`已加载 ${res.points.length} 个轨迹点（过滤 ${res.filteredOutCount} 个超 20m 漂移点）`, 'info');
  }
}

function handleLoopPermissionChange(enabled) {
  hasLoopPermission.value = Boolean(enabled);
  syncUrl();
}

function handleRecorderConnectionChange(connected) {
  recorderConnected.value = Boolean(connected);
  refreshOnlineStatuses();
  if (!recorderConnected.value && recorderModal.value.person) {
    recorderModal.value = { person: null, mode: 'live' };
    showToast('记录仪平台已断开，音视频窗口已关闭。', 'warn');
  }
}

function switchBasemap(mode) {
  if (basemapMode.value === mode) {
    if (tileStatus.value === 'fallback') mapRef.value?.retryTiles();
    return;
  }
  basemapMode.value = mode;
}

function handleBackToOverview() {
  if (typeof navigate === 'function') {
    navigate('/');
  } else {
    window.location.href = '/';
  }
}

function handleKeydown(e) {
  if (e.key !== 'Escape') return;
  if (lightboxImage.value) {
    lightboxImage.value = null;
  } else if (recorderModal.value.person) {
    recorderModal.value = { person: null, mode: 'live' };
  } else if (activeInspection.value) {
    activeInspection.value = null;
  } else if (selectedFeature.value || selectedOmission.value) {
    closeAllMapOverlays();
  }
}

function handleResize() {
  viewportWidth.value = window.innerWidth;
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('resize', handleResize);
  refreshOnlineStatuses();
  pollTimer = setInterval(refreshOnlineStatuses, 60000);

  // F08: Automatic engineering feature location when queryAuto=1 & typeCodeUnion provided.
  if (initialQuery.queryAuto && initialQuery.typeCodeUnion) {
    nextTick(() => {
      const target = findAutoLocateTarget(currentBlock.value, initialQuery.typeCodeUnion);
      if (target) {
        if (target.shouldTriggerQualityAlert) {
          qualityAlertActive.value = true;
        }
        handleLocateFeature(target.feature);
      } else {
        showToast(`未在当前标段中找到工程编码「${initialQuery.typeCodeUnion}」`, 'warn');
      }
    });
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', handleResize);
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
});
</script>
