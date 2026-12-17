<template>
  <div
    data-testid="s4-dashboard"
    class="s4-screen relative flex h-screen w-screen flex-col overflow-hidden bg-[#04242D] text-[#E6FAF2]"
  >
    <!-- 底层全幅 GIS 地图 -->
    <div class="absolute inset-0 z-0">
      <Screen4Map
        ref="mapRef"
        :region-code="activeRegionCode"
        :block="cascade.block"
        :selected-statuses="selectedStatuses"
        :selected-category="selectedCategory"
        :selected-engineering-id="cascade.selection.engineeringId"
        :show-planning-zone="showPlanningZone"
        :show-feature-names="showFeatureNames"
        :show-quality-alerts="showQualityAlerts"
        :warning-items="allWarningItems"
        :selected-warnings="selectedWarnings"
        :active-warning-id="activeWarningId"
        :active-manager-track-ids="activeManagerTrackIds"
        :show-satellite="showSatellite"
        :left-panel-open="leftPanelOpen"
        @select-feature="handleSelectFeature"
        @select-alert="handleSelectAlert"
        @blank-click="closePopover"
        @satellite-fallback="handleSatelliteFallback"
      />
    </div>

    <!-- 左右外侧垂直翡翠发光装饰边条 -->
    <div class="s4-side-rail s4-side-rail--left" aria-hidden="true" />
    <div class="s4-side-rail s4-side-rail--right" aria-hidden="true" />

    <!-- 前景 HUD 层 -->
    <div class="pointer-events-none relative z-20 flex h-full w-full flex-col">
      <Screen4Header
        :is-recording="isRecording"
        :recording-clock="recordingClock"
        @back="handleGoHome"
        @toggle-record="toggleRecording"
        @open-admin="adminModalOpen = true"
        @logout="logoutModalOpen = true"
      />

      <Screen4FilterBar
        :left-panel-open="leftPanelOpen"
        :has-areas="cascade.hasAreas"
        :selection="cascade.selection"
        :options="cascade.options"
        @toggle-left="leftPanelOpen = !leftPanelOpen"
        @change-project="updateCascade('projectId', $event)"
        @change-area="updateCascade('areaId', $event)"
        @change-block="updateCascade('blockId', $event)"
        @change-engineering="updateCascade('engineeringId', $event)"
      />

      <!-- 中部左右浮动面板 + 图例 -->
      <main class="s4-main relative flex min-h-0 flex-1 items-start justify-between px-4 pb-10 pt-3 xl:px-6 xl:pb-12">
        <div class="flex h-full min-h-0 items-start">
          <Screen4LeftPanel
            v-if="leftPanelOpen"
            :selected-statuses="selectedStatuses"
            :status-counts="statusCounts"
            :show-quality-alerts="showQualityAlerts"
            :selected-warnings="selectedWarnings"
            :warning-groups="warningGroups"
            :active-warning-id="activeWarningId"
            :show-planning-zone="showPlanningZone"
            :show-feature-names="showFeatureNames"
            :categories="categoryOptions"
            :selected-category="selectedCategory"
            :managers="cascade.block?.managers || []"
            :active-manager-track-ids="activeManagerTrackIds"
            @toggle-all-statuses="selectedStatuses = toggleAllStatuses(selectedStatuses)"
            @toggle-status="selectedStatuses = toggleSingleStatus(selectedStatuses, $event)"
            @update:show-quality-alerts="showQualityAlerts = $event"
            @toggle-all-warnings="selectedWarnings = toggleAllWarnings(selectedWarnings)"
            @toggle-warning="selectedWarnings = toggleSingleWarning(selectedWarnings, $event)"
            @select-warning-item="handleSelectWarningItem"
            @update:show-planning-zone="showPlanningZone = $event"
            @update:show-feature-names="showFeatureNames = $event"
            @update:selected-category="handleCategoryChange"
            @toggle-manager-track="toggleManagerTrack"
          />
        </div>

        <div class="flex h-full min-h-0 items-start gap-3.5 xl:gap-4">
          <!-- 图例卡片（紧贴右侧项目概况左侧） -->
          <section
            aria-label="地图图例"
            data-testid="s4-legend"
            class="pointer-events-auto mt-[10px] w-[144px] shrink-0 rounded-[4px] border border-[#1B7E62]/65 bg-[#032122]/80 px-3.5 py-2.5 backdrop-blur-[4px] 2xl:w-[158px]"
          >
            <h2 class="mb-2.5 text-[12px] font-medium text-[#D8F8EC]">图例</h2>
            <ul class="space-y-2.5 text-[11.5px] text-[#CBEFE2]">
              <li class="flex items-center gap-3.5 pl-1.5">
                <span class="inline-block h-[2.5px] w-4 shrink-0 rounded-full bg-[#18E5F5]" aria-hidden="true" />
                <span>行政区边界</span>
              </li>
              <li
                v-for="item in legendStatuses"
                :key="item.key"
                class="flex items-center gap-3.5 pl-1.5"
              >
                <span
                  class="inline-block h-[2.5px] w-4 shrink-0 rounded-full"
                  :style="{ backgroundColor: item.color }"
                  aria-hidden="true"
                />
                <span>{{ item.label }}</span>
              </li>
            </ul>
          </section>

          <Screen4RightPanel
            :project="cascade.project"
            :area="cascade.area"
            :block="cascade.block"
            :has-areas="cascade.hasAreas"
            :region-code="activeRegionCode"
            :region-name="resolvedRegionName"
            :selected-category="selectedCategory"
            @select-category="handleCategoryChange"
          />
        </div>
      </main>
    </div>

    <!-- 复用一屏底部边框切图（锁定 2423:130 原比例，叠于地图前景且不拦截交互） -->
    <footer
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 bottom-0 z-[25] aspect-[2423/130] min-h-[56px] w-full select-none"
    >
      <div
        class="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#020d0b]/84 via-[#021410]/42 to-transparent"
      />
      <img
        src="/assets/aistudio/__1623_2x_b28300bc.png"
        alt=""
        data-testid="s4-footer-bg"
        referrerpolicy="no-referrer"
        class="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-95 select-none"
      />
    </footer>

    <!-- 地图要素/告警点击详情浮层 -->
    <div
      v-if="activePopover"
      data-testid="s4-popover"
      role="dialog"
      :aria-label="activePopover.title"
      class="fixed z-40 w-[296px] overflow-hidden rounded-[5px] border border-[#22D688]/75 bg-[#022117]/95 text-[#E8FFF6] shadow-[0_12px_32px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(124,255,200,0.45)] backdrop-blur-md"
      :style="{ left: `${activePopover.x}px`, top: `${activePopover.y}px` }"
    >
      <div class="flex items-center justify-between gap-2 border-b border-[#167E53]/65 bg-[#043624]/90 px-3 py-2">
        <span class="truncate text-[12.5px] font-semibold text-[#F4FFFA]">{{ activePopover.title }}</span>
        <button
          type="button"
          aria-label="关闭详情浮层"
          class="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#9AE3C8] hover:bg-[#0B4F35] hover:text-white"
          @click="closePopover"
        >
          <X class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <div class="space-y-1.5 px-3 py-2.5 text-[11.5px] text-[#D4F3E7]">
        <div v-for="row in activePopover.rows" :key="row.label" class="flex justify-between gap-2">
          <span class="shrink-0 text-[#8FD4BB]">{{ row.label }}</span>
          <span class="text-right font-medium tabular-nums" :class="row.tone || 'text-[#F0FFFA]'">{{ row.value }}</span>
        </div>
        <div v-if="activePopover.details && activePopover.details.length" class="mt-1.5 space-y-1.5 border-t border-[#126645]/55 pt-1.5">
          <div v-for="(d, idx) in activePopover.details" :key="`${d.name}-${idx}`" class="text-[11px] leading-relaxed">
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-[#ECFFF8]">{{ d.name }}</span>
              <span class="shrink-0 text-[10.5px]" :class="d.rectified ? 'text-[#FCD34D]' : 'text-[#FDA4AF]'">
                {{ `${d.rectified ? '已整改' : '未整改'} · ${d.supervisorReviewed ? '监理已审核' : '监理未审核'}` }}
              </span>
            </div>
            <p v-if="d.issue" class="text-[#B4E6D4]">{{ d.issue }}</p>
          </div>
        </div>
        <p v-else-if="activePopover.note" class="mt-1 border-t border-[#126645]/50 pt-1.5 leading-relaxed text-[#B6E8D6]">
          {{ activePopover.note }}
        </p>
      </div>
    </div>

    <!-- 管理台弹窗 -->
    <div
      v-if="adminModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="管理台快捷设置"
      @click.self="adminModalOpen = false"
    >
      <div class="w-[420px] max-w-[92vw] rounded-[6px] border border-[#22D688]/75 bg-[#021E15]/96 text-[#E8FFF6] shadow-[0_18px_48px_rgba(0,0,0,0.72)]">
        <div class="flex items-center justify-between border-b border-[#157850]/65 bg-[#043322]/90 px-4 py-3">
          <h2 class="text-[14.5px] font-semibold tracking-wide text-[#F4FFFA]">管理台 · 辽源市农田建设</h2>
          <button
            type="button"
            aria-label="关闭管理台"
            class="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[#9AE3C8] hover:bg-[#0B4F35] hover:text-white"
            @click="adminModalOpen = false"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div class="space-y-3.5 px-4 py-4 text-[12.5px]">
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="rounded border border-[#156E4A]/65 bg-[#032B1D]/80 py-2">
              <div class="text-[11px] text-[#8ED3BA]">当前标段</div>
              <div class="mt-0.5 truncate px-1 font-semibold text-[#F4FFFA]">{{ cascade.block?.name || '--' }}</div>
            </div>
            <div class="rounded border border-[#156E4A]/65 bg-[#032B1D]/80 py-2">
              <div class="text-[11px] text-[#8ED3BA]">施工项合计</div>
              <div class="mt-0.5 font-semibold text-[#34F5AD] tabular-nums">{{ blockProgress.completed }} / {{ blockProgress.total }}</div>
            </div>
            <div class="rounded border border-[#156E4A]/65 bg-[#032B1D]/80 py-2">
              <div class="text-[11px] text-[#8ED3BA]">标段总金额</div>
              <div class="mt-0.5 font-semibold text-[#F4FFFA] tabular-nums">{{ formatAmountWan(cascade.block?.amountYuan) }}</div>
            </div>
          </div>

          <label class="flex cursor-pointer items-center justify-between rounded border border-[#167A51]/65 bg-[#03281B]/80 px-3 py-2.5">
            <span>
              <span class="block text-[#ECFFF8]">叠加天地图影像底图</span>
              <span class="block text-[11px] text-[#86C7B0]">开启后使用已配置的天地图 Key 加载在线卫星影像</span>
            </span>
            <input
              type="checkbox"
              data-testid="s4-satellite-toggle"
              :checked="showSatellite"
              class="s4-checkbox"
              @change="showSatellite = $event.target.checked"
            />
          </label>

          <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              class="cursor-pointer rounded-[4px] border border-[#1E9E69]/75 bg-[#032B1D] px-3 py-1.5 text-[12px] text-[#CCF5E6] hover:bg-[#08442E]"
              @click="resetAllFilters"
            >
              恢复默认视图
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-[4px] border border-[#34F0A2]/50 bg-[#0B9E5F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#10B870]"
              @click="exportBlockSummary"
            >
              导出标段汇总
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 退出确认弹窗 -->
    <div
      v-if="logoutModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="退出确认"
      @click.self="logoutModalOpen = false"
    >
      <div class="w-[340px] max-w-[90vw] rounded-[6px] border border-[#22D688]/75 bg-[#021E15]/96 px-5 py-4 text-[#E8FFF6] shadow-[0_18px_48px_rgba(0,0,0,0.72)]">
        <h2 class="text-[14.5px] font-semibold text-[#F4FFFA]">退出当前监管屏</h2>
        <p class="mt-2 text-[12.5px] leading-relaxed text-[#B4E4D2]">
          确定退出辽源市农田建设数字管理平台并返回省级总览大屏吗？
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-[4px] border border-[#1E9E69]/75 bg-[#032B1D] px-3.5 py-1.5 text-[12px] text-[#CCF5E6] hover:bg-[#08442E]"
            @click="logoutModalOpen = false"
          >
            取消
          </button>
          <button
            type="button"
            data-testid="s4-confirm-logout"
            class="cursor-pointer rounded-[4px] bg-[#0B9E5F] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#10B870]"
            @click="handleGoHome"
          >
            确认返回
          </button>
        </div>
      </div>
    </div>

    <!-- 轻量提示条 -->
    <div
      v-if="toastMessage"
      role="status"
      class="pointer-events-none fixed bottom-14 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[4px] border border-[#2CE89B]/65 bg-[#02261A]/95 px-4 py-1.5 text-[12px] text-[#DCFFF2] shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
    >
      {{ toastMessage }}
    </div>
  </div>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { X } from 'lucide-vue-next';
import Screen4Header from './components/Screen4Header.vue';
import Screen4FilterBar from './components/Screen4FilterBar.vue';
import Screen4LeftPanel from './components/Screen4LeftPanel.vue';
import Screen4RightPanel from './components/Screen4RightPanel.vue';
import Screen4Map from './components/Screen4Map.vue';
import { createScreen4Catalog } from './screen4SeedData.js';
import { JILIN_CITY_GEO_MAP } from '../data/jilinSubMaps.js';
import { JILIN_GEO_JSON } from '../data/jilinGeo.js';
import {
  clampPopover,
  computeBlockProgress,
  computeWarningGroups,
  findRegionFeatureByCode,
  formatAmountWan,
  formatCoord,
  getFeatureCenter,
  normalizeRegionCode,
  parseScreen4Query,
  resolveScreen4Cascade,
  STATUS_CONFIG,
  STATUS_KEYS,
  toggleAllStatuses,
  toggleAllWarnings,
  toggleSingleStatus,
  toggleSingleWarning,
  WARNING_TYPES,
} from './screen4Logic.js';

const navigate = inject('navigate', (path) => {
  window.location.href = path;
});

const catalog = createScreen4Catalog();
const initialQuery =
  typeof window !== 'undefined'
    ? parseScreen4Query(window.location.search, window.location.hash)
    : { regionCode: null, engineeringId: 'ALL' };
const initialResolved = resolveScreen4Cascade(catalog, initialQuery);

const rawSelection = reactive({ ...initialResolved.selection });
const queryRegionCode = ref(initialQuery.regionCode);
const cascade = computed(() => resolveScreen4Cascade(catalog, rawSelection));
const activeRegionCode = computed(() =>
  queryRegionCode.value !== null
    ? normalizeRegionCode(queryRegionCode.value)
    : normalizeRegionCode(cascade.value.project?.regionCode)
);
const resolvedRegionName = computed(() => {
  const hit = findRegionFeatureByCode(activeRegionCode.value, JILIN_CITY_GEO_MAP, JILIN_GEO_JSON);
  return hit?.name || '';
});
const blockProgress = computed(() => computeBlockProgress(cascade.value.block?.items || []));

const leftPanelOpen = ref(true);
const selectedStatuses = ref([...STATUS_KEYS]);
const showQualityAlerts = ref(false);
const selectedWarnings = ref([]);
const showPlanningZone = ref(true);
const showFeatureNames = ref(false);
const selectedCategory = ref('ALL');
const activeManagerTrackIds = ref([]);
const showSatellite = ref(false);

const mapRef = ref(null);
const activePopover = ref(null);
const activeWarningId = ref('');
const adminModalOpen = ref(false);
const logoutModalOpen = ref(false);
const toastMessage = ref('');
let toastTimer = null;

const isRecording = ref(false);
const recordingSeconds = ref(0);
let recordingTimer = null;

const recordingClock = computed(() => {
  const m = String(Math.floor(recordingSeconds.value / 60)).padStart(2, '0');
  const s = String(recordingSeconds.value % 60).padStart(2, '0');
  return `${m}:${s}`;
});

const legendStatuses = STATUS_KEYS.map((k) => STATUS_CONFIG[k]);

const statusCounts = computed(() => {
  const counts = { completed: 0, in_progress: 0, not_started: 0 };
  for (const f of cascade.value.block?.engineeringFeatures || []) {
    if (counts[f.status] !== undefined) counts[f.status] += 1;
  }
  return counts;
});

const warningScopeFeatures = computed(() => {
  const all = cascade.value.block?.engineeringFeatures || [];
  const engId = cascade.value.selection.engineeringId;
  if (engId && engId !== 'ALL') {
    return all.filter((f) => String(f.id) === String(engId));
  }
  return all;
});

const warningGroups = computed(() => computeWarningGroups(warningScopeFeatures.value));
const allWarningItems = computed(() => [
  ...warningGroups.value.self_check,
  ...warningGroups.value.parallel_check,
  ...warningGroups.value.quality_inspection,
]);

const categoryOptions = computed(() => {
  const set = new Set();
  for (const item of cascade.value.block?.items || []) {
    set.add(item.name);
  }
  for (const f of cascade.value.block?.engineeringFeatures || []) {
    set.add(f.category);
  }
  return Array.from(set);
});

function closePopover() {
  activePopover.value = null;
  activeWarningId.value = '';
}

function showToast(msg) {
  toastMessage.value = msg;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMessage.value = '';
    toastTimer = null;
  }, 2600);
}

function updateCascade(field, value) {
  const next = { ...cascade.value.selection, [field]: value };
  if (field === 'projectId') {
    next.areaId = null;
    next.blockId = null;
    next.engineeringId = 'ALL';
    queryRegionCode.value = null;
  } else if (field === 'areaId') {
    next.blockId = null;
    next.engineeringId = 'ALL';
  } else if (field === 'blockId') {
    next.engineeringId = 'ALL';
  }

  const resolved = resolveScreen4Cascade(catalog, next);
  Object.assign(rawSelection, resolved.selection);

  if (field === 'engineeringId' && resolved.engineering) {
    selectedCategory.value = 'ALL';
    if (!selectedStatuses.value.includes(resolved.engineering.status)) {
      selectedStatuses.value = [...selectedStatuses.value, resolved.engineering.status];
    }
  } else if (field !== 'engineeringId') {
    selectedCategory.value = 'ALL';
    activeManagerTrackIds.value = [];
  }
  closePopover();
}

function handleCategoryChange(category) {
  selectedCategory.value = category;
  if (
    category !== 'ALL' &&
    cascade.value.engineering &&
    cascade.value.engineering.category !== category
  ) {
    rawSelection.engineeringId = 'ALL';
  }
}

function toggleManagerTrack(id) {
  const set = new Set(activeManagerTrackIds.value);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  activeManagerTrackIds.value = Array.from(set);
}

function handleSelectFeature({ feature, point, size }) {
  activeWarningId.value = '';
  const pos = clampPopover(point.x, point.y, 296, 204, size.width, size.height, {
    left: leftPanelOpen.value ? 316 : 20,
    right: 380,
    top: 140,
    bottom: 62,
  });
  activePopover.value = {
    x: pos.x,
    y: pos.y,
    title: feature.name,
    rows: [
      { label: '工程编码', value: feature.code },
      { label: '工程类别', value: feature.category },
      { label: '建设状态', value: STATUS_CONFIG[feature.status]?.label || '--' },
      { label: '规格规模', value: feature.spec },
      { label: '形象进度', value: `${feature.completedRatio}%` },
      { label: '中心坐标', value: formatCoord(getFeatureCenter(feature)) },
    ],
    note: `所属标段：${cascade.value.project?.name || ''} · ${feature.township}`,
  };
}

function openWarningPopover(item, typeLabel, point, size) {
  const detailCount = Array.isArray(item.details) ? item.details.length : 0;
  const estHeight = Math.min(340, 178 + detailCount * 48);
  const pos = clampPopover(point.x, point.y, 296, estHeight, size.width, size.height, {
    left: leftPanelOpen.value ? 316 : 20,
    right: 380,
    top: 140,
    bottom: 62,
  });
  activeWarningId.value = item.id;
  activePopover.value = {
    x: pos.x,
    y: pos.y,
    title: item.featureName,
    rows: [
      { label: '预警类型', value: `${typeLabel}预警`, tone: item.type === 'quality_inspection' ? 'text-rose-300' : 'text-amber-300' },
      { label: '工程编码', value: item.featureCode },
      { label: '检验结果', value: '不合格', tone: 'text-rose-300' },
      { label: '闭环状态', value: item.statusLabel, tone: item.hasUnrectified ? 'text-rose-300' : 'text-amber-300' },
      { label: '工程坐标', value: formatCoord(item.latLng) },
    ],
    details: item.details || [],
    note: item.summary,
  };
}

function handleSelectAlert({ kind, typeLabel, item, point, size }) {
  if (kind === 'warning') {
    openWarningPopover(item, typeLabel || '预警', point, size);
    return;
  }
  activeWarningId.value = '';
  const pos = clampPopover(point.x, point.y, 296, 160, size.width, size.height, {
    left: leftPanelOpen.value ? 316 : 20,
    right: 380,
    top: 140,
    bottom: 62,
  });
  activePopover.value = {
    x: pos.x,
    y: pos.y,
    title: item.title,
    rows: [
      { label: '事件类型', value: '质量巡查告警' },
      ...(item.level ? [{ label: '当前状态', value: item.level, tone: 'text-rose-300' }] : []),
    ],
    note: item.detail,
  };
}

async function handleSelectWarningItem(item) {
  if (!item) return;
  if (!selectedWarnings.value.includes(item.type)) {
    selectedWarnings.value = toggleSingleWarning(selectedWarnings.value, item.type);
  }
  const typeLabel = WARNING_TYPES.find((w) => w.key === item.type)?.label || '预警';
  await nextTick();
  const focused = mapRef.value?.focusLatLng(item.latLng, { maxZoom: 11.8 });
  const point = focused?.point || { x: 640, y: 420 };
  const size = focused?.size || { width: 1440, height: 900 };
  openWarningPopover(item, typeLabel, point, size);
}

function toggleRecording() {
  if (isRecording.value) {
    isRecording.value = false;
    if (recordingTimer) {
      clearInterval(recordingTimer);
      recordingTimer = null;
    }
    showToast(`已停止巡查录屏（时长 ${recordingClock.value}）`);
    recordingSeconds.value = 0;
  } else {
    isRecording.value = true;
    recordingSeconds.value = 0;
    recordingTimer = setInterval(() => {
      recordingSeconds.value += 1;
    }, 1000);
    showToast('已开启巡查录屏记录');
  }
}

function handleSatelliteFallback() {
  showSatellite.value = false;
  showToast('当前网络无法加载天地图在线影像，已恢复深色矢量底图');
}

function resetAllFilters() {
  const resolved = resolveScreen4Cascade(catalog, {});
  Object.assign(rawSelection, resolved.selection);
  queryRegionCode.value = null;
  selectedStatuses.value = [...STATUS_KEYS];
  showQualityAlerts.value = false;
  selectedWarnings.value = [];
  showPlanningZone.value = true;
  showFeatureNames.value = false;
  selectedCategory.value = 'ALL';
  activeManagerTrackIds.value = [];
  closePopover();
  leftPanelOpen.value = true;
  adminModalOpen.value = false;
  mapRef.value?.fitActiveView({ animate: false });
  showToast('已恢复默认筛选与地图视图');
}

function exportBlockSummary() {
  const payload = {
    platform: '辽源市农田建设数字管理平台',
    exportedAt: new Date().toISOString(),
    project: cascade.value.project?.name,
    area: cascade.value.area?.name,
    block: cascade.value.block?.name,
    amountYuan: cascade.value.block?.amountYuan,
    progress: blockProgress.value,
    items: cascade.value.block?.items || [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cascade.value.block?.name || '标段'}-汇总.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  adminModalOpen.value = false;
  showToast('已导出当前标段汇总 JSON');
}

function handleGoHome() {
  logoutModalOpen.value = false;
  navigate('/');
}

function handleKeydown(e) {
  if (e.key === 'Escape') {
    closePopover();
    adminModalOpen.value = false;
    logoutModalOpen.value = false;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  if (toastTimer) clearTimeout(toastTimer);
  if (recordingTimer) clearInterval(recordingTimer);
});
</script>
