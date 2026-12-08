<script setup>
import { computed, ref, watch } from 'vue';
import { SEED_PROJECTS } from './data/seedProjects.js';
import {
  addSectionDisbursement,
  calcAcceptanceStats,
  calcEngineeringQualityStats,
  calcHandoverStats,
  calcInvestmentStats,
  calcMapCityStats,
  calcMapOverlayPoints,
  calcOrganicFertilizerStats,
  calcPersonnelStats,
  calcRectificationItems,
  calcSafetySignStats,
  filterProjectForLevel3,
  filterProjects,
  toggleSectionOrganicAttribute,
} from './utils/dashboardCalculations.js';
import TopBar from './components/TopBar.vue';
import JilinMapPanel from './components/JilinMapPanel.vue';
import ProjectOverviewPanel from './components/panels/ProjectOverviewPanel.vue';
import ProgressPanel from './components/panels/ProgressPanel.vue';
import QualityPanel from './components/panels/QualityPanel.vue';
import CenterBottomPanel from './components/panels/CenterBottomPanel.vue';
import PersonnelPanel from './components/panels/PersonnelPanel.vue';
import OrganicPanel from './components/panels/OrganicPanel.vue';
import AcceptancePanel from './components/panels/AcceptancePanel.vue';
import HandoverPanel from './components/panels/HandoverPanel.vue';
import DisbursementModal from './components/modals/DisbursementModal.vue';
import ProjectDetailModal from './components/modals/ProjectDetailModal.vue';
import QualityDetailModal from './components/modals/QualityDetailModal.vue';
import SupervisorActionModal from './components/modals/SupervisorActionModal.vue';

const projects = ref(SEED_PROJECTS);
const selectedYear = ref('ALL');
const accountRole = ref('province'); // 'province' | 'city' | 'county'
const activeLevel = ref(1); // 1 | 2 | 3
const selectedCity = ref(null);
const selectedCounty = ref(null);
const activeOverviewProjectId = ref(null);

const level3Filters = ref({
  township: 'ALL',
  sectionId: 'ALL',
  category: 'ALL',
});

const acceptanceQuery = ref('');
const isDisbursementOpen = ref(false);
const isQualityDetailOpen = ref(false);
const detailModalProjectId = ref(null);
const activeSupervisorAction = ref(null);

// 8个核心业务模块默认全部收起，与默认视觉稿保持一致
const expandedPanels = ref({
  overview: false,
  progress: false,
  quality: false,
  investment: false,
  personnel: false,
  organic: false,
  acceptance: false,
  handover: false,
});

const isAllExpanded = computed(() =>
  Object.values(expandedPanels.value).every(Boolean)
);

const hasLeftExpanded = computed(
  () =>
    expandedPanels.value.overview ||
    expandedPanels.value.progress ||
    expandedPanels.value.quality ||
    expandedPanels.value.investment
);

const hasRightExpanded = computed(
  () =>
    expandedPanels.value.personnel ||
    expandedPanels.value.organic ||
    expandedPanels.value.acceptance ||
    expandedPanels.value.handover
);

function togglePanel(key) {
  expandedPanels.value = {
    ...expandedPanels.value,
    [key]: !expandedPanels.value[key],
  };
}

function toggleAllPanels() {
  const next = !isAllExpanded.value;
  expandedPanels.value = {
    overview: next,
    progress: next,
    quality: next,
    investment: next,
    personnel: next,
    organic: next,
    acceptance: next,
    handover: next,
  };
}

const yearProjects = computed(() =>
  filterProjects(projects.value, selectedYear.value, null, null)
);

// 一级/二级/三级对应的区域项目列表（未做三级乡镇/标段细分前）
const regionProjects = computed(() => {
  if (activeLevel.value === 1) {
    return yearProjects.value;
  }
  if (activeLevel.value === 2) {
    return filterProjects(projects.value, selectedYear.value, selectedCity.value, null);
  }
  return filterProjects(
    projects.value,
    selectedYear.value,
    selectedCity.value,
    selectedCounty.value
  );
});

// 保持左一选中的项目在当前区域列表内
watch(
  regionProjects,
  (list) => {
    if (list.length === 0) {
      activeOverviewProjectId.value = null;
      return;
    }
    if (!list.some((p) => p.id === activeOverviewProjectId.value)) {
      activeOverviewProjectId.value = list[0].id;
    }
  },
  { immediate: true }
);

// 重置三级细粒度筛选当切换项目或退出三级时
watch(activeOverviewProjectId, () => {
  level3Filters.value = { township: 'ALL', sectionId: 'ALL', category: 'ALL' };
});

const activeOverviewProjectRaw = computed(
  () =>
    regionProjects.value.find((p) => p.id === activeOverviewProjectId.value) ??
    regionProjects.value[0] ??
    null
);

// 最终供各面板统计的 scopedProjects（三级页面下根据顶部筛选条件精确过滤）
const scopedProjects = computed(() => {
  if (activeLevel.value < 3) {
    return regionProjects.value;
  }
  const target = activeOverviewProjectRaw.value;
  if (!target) return [];
  const filtered = filterProjectForLevel3(target, level3Filters.value);
  return filtered ? [filtered] : [];
});

const activeOverviewProject = computed(() => {
  if (activeLevel.value === 3) {
    return scopedProjects.value[0] ?? null;
  }
  return activeOverviewProjectRaw.value;
});

const townshipOptions = computed(() =>
  (activeOverviewProjectRaw.value?.townships ?? []).map((t) => t.name)
);

const sectionOptions = computed(() =>
  (activeOverviewProjectRaw.value?.sections ?? []).map((s) => ({
    id: s.id,
    name: s.name,
  }))
);

const categoryOptions = computed(() => {
  const cats = new Set();
  for (const sec of activeOverviewProjectRaw.value?.sections ?? []) {
    for (const item of sec.engineeringItems ?? []) {
      if (item.category) cats.add(item.category);
    }
  }
  return Array.from(cats);
});

const engineeringQualityStats = computed(() =>
  calcEngineeringQualityStats(scopedProjects.value)
);
const rectificationItems = computed(() =>
  calcRectificationItems(scopedProjects.value)
);
const investmentStats = computed(() =>
  calcInvestmentStats(scopedProjects.value)
);
const safetyStats = computed(() => calcSafetySignStats(scopedProjects.value));
const overlayCounts = computed(
  () => calcMapOverlayPoints(scopedProjects.value).counts
);
const personnelStats = computed(() => calcPersonnelStats(scopedProjects.value));
const organicStats = computed(() =>
  calcOrganicFertilizerStats(scopedProjects.value)
);
const acceptanceStats = computed(() =>
  calcAcceptanceStats(scopedProjects.value, acceptanceQuery.value)
);
const handoverStats = computed(() => calcHandoverStats(scopedProjects.value));
const mapCityStats = computed(() => calcMapCityStats(yearProjects.value));

const detailModalProject = computed(
  () => projects.value.find((p) => p.id === detailModalProjectId.value) ?? null
);

function handleMapSelectCity(cityName) {
  selectedCity.value = cityName;
  selectedCounty.value = null;
  activeLevel.value = 2;
}

function handleMapSelectCounty(countyName) {
  const hasProjectsInCounty = filterProjects(
    projects.value,
    selectedYear.value,
    selectedCity.value,
    countyName
  ).length > 0;
  selectedCounty.value = countyName;
  activeLevel.value = 3;
  if (!hasProjectsInCounty) {
    activeOverviewProjectId.value = null;
  }
}

function handleGoLevel(level) {
  if (level === 1) {
    activeLevel.value = 1;
    selectedCity.value = null;
    selectedCounty.value = null;
  } else if (level === 2 && selectedCity.value) {
    selectedCounty.value = null;
    activeLevel.value = 2;
  }
}

function handleExitSession() {
  handleGoLevel(1);
  acceptanceQuery.value = '';
  level3Filters.value = { township: 'ALL', sectionId: 'ALL', category: 'ALL' };
}

function handleSelectProjectFromMap(project) {
  if (!project) return;
  activeOverviewProjectId.value = project.id;
  detailModalProjectId.value = project.id;
}

function handleUpdateLevel3Filter(key, val) {
  level3Filters.value = {
    ...level3Filters.value,
    [key]: val,
  };
}

function handleResetLevel3Filters() {
  level3Filters.value = { township: 'ALL', sectionId: 'ALL', category: 'ALL' };
}

function handleAddDisbursement(input) {
  const result = addSectionDisbursement(projects.value, input);
  if (result.ok) {
    projects.value = result.projects;
    return { ok: true };
  }
  return { ok: false, error: result.error };
}

function handleToggleOrganicAttribute(projectId, sectionId) {
  projects.value = toggleSectionOrganicAttribute(projects.value, projectId, sectionId);
}
</script>

<template>
  <div class="min-h-screen xl:h-screen flex flex-col tech-screen-bg text-[#E6FAF5] xl:overflow-hidden">
    <TopBar
      :active-level="activeLevel"
      :account-role="accountRole"
      :selected-city="selectedCity"
      :selected-county="selectedCounty"
      :level3-projects="regionProjects"
      :active-project-id="activeOverviewProjectId"
      :township-options="townshipOptions"
      :section-options="sectionOptions"
      :category-options="categoryOptions"
      :level3-filters="level3Filters"
      @go-back-province="handleGoLevel(1)"
      @go-back-city="handleGoLevel(2)"
      @select-project-id="(id) => (activeOverviewProjectId = id)"
      @update-level3-filter="handleUpdateLevel3Filter"
      @reset-level3-filters="handleResetLevel3Filters"
      @exit-session="handleExitSession"
    />

    <main class="relative flex-1 min-h-0 px-2.5 pt-2 pb-1.5 flex flex-col gap-2 overflow-y-auto xl:overflow-hidden">
      <!-- 中央光环底盘 + 吉林省ECharts立体地图（随左右面板展开自动居中缩放，避免遮挡） -->
      <div
        :class="[
          'order-2 xl:order-none flex-1 min-h-[520px] xl:min-h-0 xl:h-full flex flex-col transition-[padding] duration-200',
          hasLeftExpanded ? 'xl:pl-[384px]' : 'xl:pl-[92px]',
          hasRightExpanded ? 'xl:pr-[396px]' : 'xl:pr-[92px]',
        ]"
      >
        <JilinMapPanel
          :projects="scopedProjects"
          :city-stats="mapCityStats"
          :selected-year="selectedYear"
          :active-level="activeLevel"
          :selected-city="selectedCity"
          :selected-county="selectedCounty"
          @select-city="handleMapSelectCity"
          @select-county="handleMapSelectCounty"
          @select-project="handleSelectProjectFromMap"
          @go-level="handleGoLevel"
          @open-rectify-detail="isQualityDetailOpen = true"
        />
      </div>

      <!-- 收起态左右弧形装饰线（与 152->72px 外切图保持同比例弧度，外移 41/40px 贴合四联标签外缘） -->
      <img
        v-if="!hasLeftExpanded"
        src="/assets/aistudio/____2x_25fe5f2f.png"
        alt=""
        class="hidden xl:block pointer-events-none absolute left-[41px] top-2 bottom-1.5 h-[calc(100%-14px)] w-[72px] object-fill z-25 opacity-95 select-none"
      />
      <img
        v-if="!hasRightExpanded"
        src="/assets/aistudio/_______2_2x_1934034d.png"
        alt=""
        class="hidden xl:block pointer-events-none absolute right-[40px] top-2 bottom-1.5 h-[calc(100%-14px)] w-[72px] object-fill z-25 opacity-95 select-none"
      />

      <!-- 左侧四模块：左一 项目概况、左二 项目进度、左三 工程质量、左四 投资与资金拨付/安全管理与设备在线 -->
      <div
        :class="[
          'order-1 xl:order-none xl:absolute xl:left-2.5 xl:top-2 xl:bottom-1.5 xl:z-20 xl:pointer-events-none flex flex-col xl:grid xl:grid-cols-[minmax(0,1fr)] gap-2 min-h-0',
          hasLeftExpanded
            ? 'xl:w-[376px] xl:grid-rows-[minmax(0,0.98fr)_minmax(0,1.02fr)_minmax(0,0.98fr)_minmax(0,0.84fr)]'
            : 'xl:w-[72px] xl:grid-rows-4',
        ]"
      >
        <div class="flex justify-start items-stretch min-h-0 min-w-0">
          <ProjectOverviewPanel
            collapsible
            collapse-direction="left"
            tab-shape="outer"
            tab-bg="/assets/aistudio/___2x_015ae060.png"
            :collapsed="!expandedPanels.overview"
            :projects="regionProjects"
            :active-project-id="activeOverviewProjectId"
            @toggle-collapse="togglePanel('overview')"
            @select-project-id="(id) => (activeOverviewProjectId = id)"
            @open-project-detail="(p) => (detailModalProjectId = p.id)"
          />
        </div>

        <div class="flex justify-start items-stretch min-h-0 min-w-0">
          <ProgressPanel
            collapsible
            collapse-direction="left"
            tab-shape="inner"
            tab-bg="/assets/aistudio/____1_2x_38a1fbc1.png"
            :collapsed="!expandedPanels.progress"
            :project="activeOverviewProject"
            @toggle-collapse="togglePanel('progress')"
            @select-project="(p) => (detailModalProjectId = p.id)"
          />
        </div>

        <div class="flex justify-start items-stretch min-h-0 min-w-0">
          <QualityPanel
            collapsible
            collapse-direction="left"
            tab-shape="inner"
            tab-bg="/assets/aistudio/____2_2x_5fab1820.png"
            :collapsed="!expandedPanels.quality"
            :stats="engineeringQualityStats"
            @toggle-collapse="togglePanel('quality')"
            @open-detail="isQualityDetailOpen = true"
          />
        </div>

        <div class="flex justify-start items-stretch min-h-0 min-w-0">
          <CenterBottomPanel
            collapsible
            collapse-direction="left"
            tab-shape="outer"
            tab-bg="/assets/aistudio/____2x_57f4319d.png"
            :collapsed="!expandedPanels.investment"
            :investment-stats="investmentStats"
            :safety-stats="safetyStats"
            :overlay-counts="overlayCounts"
            @toggle-collapse="togglePanel('investment')"
            @open-disbursement="isDisbursementOpen = true"
          />
        </div>
      </div>

      <!-- 右侧四模块：右一 人员管理、右二 有机肥管理、右三 验收管理、右四 移交管护 -->
      <div
        :class="[
          'order-3 xl:order-none xl:absolute xl:right-2.5 xl:top-2 xl:bottom-1.5 xl:z-20 xl:pointer-events-none flex flex-col xl:grid xl:grid-cols-[minmax(0,1fr)] gap-2 min-h-0',
          hasRightExpanded
            ? 'xl:w-[388px] xl:grid-rows-[minmax(0,1.16fr)_minmax(0,0.96fr)_minmax(0,1fr)_minmax(0,0.88fr)]'
            : 'xl:w-[72px] xl:grid-rows-4',
        ]"
      >
        <div class="flex justify-end items-stretch min-h-0 min-w-0">
          <PersonnelPanel
            collapsible
            collapse-direction="right"
            tab-shape="outer"
            tab-bg="/assets/aistudio/___675_2x_dca6e66e.png"
            :collapsed="!expandedPanels.personnel"
            :stats="personnelStats"
            @toggle-collapse="togglePanel('personnel')"
            @supervisor-action="(payload) => (activeSupervisorAction = payload)"
          />
        </div>

        <div class="flex justify-end items-stretch min-h-0 min-w-0">
          <OrganicPanel
            collapsible
            collapse-direction="right"
            tab-shape="inner"
            tab-bg="/assets/aistudio/_____2x_1__77cde2c0.png"
            :collapsed="!expandedPanels.organic"
            :stats="organicStats"
            @toggle-collapse="togglePanel('organic')"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>

        <div class="flex justify-end items-stretch min-h-0 min-w-0">
          <AcceptancePanel
            collapsible
            collapse-direction="right"
            tab-shape="inner"
            tab-bg="/assets/aistudio/_____2x_ed3d9ee0.png"
            :collapsed="!expandedPanels.acceptance"
            :stats="acceptanceStats"
            :query="acceptanceQuery"
            @toggle-collapse="togglePanel('acceptance')"
            @update:query="(q) => (acceptanceQuery = q)"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>

        <div class="flex justify-end items-stretch min-h-0 min-w-0">
          <HandoverPanel
            collapsible
            collapse-direction="right"
            tab-shape="outer"
            tab-bg="/assets/aistudio/___674_2x_3758a40e.png"
            :collapsed="!expandedPanels.handover"
            :stats="handoverStats"
            @toggle-collapse="togglePanel('handover')"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>
      </div>
    </main>

    <!-- 底部边框与全局 展开 ▲ / 收起 ▼ 控制条（按 2423:130 原比例还原底框切图） -->
    <footer
      class="relative w-full aspect-[2423/130] min-h-[56px] xl:-mt-[4.3vw] shrink-0 flex items-end justify-center bg-[length:100%_100%] bg-no-repeat bg-bottom select-none pointer-events-none z-30"
      style="background-image: url('/assets/aistudio/__1623_2x_b28300bc.png')"
    >
      <div class="w-full h-[54%] flex items-center justify-center pt-3">
        <button
          type="button"
          data-testid="toggle-all-panels-btn"
          :aria-expanded="isAllExpanded"
          class="pointer-events-auto inline-flex items-center gap-1.5 px-8 h-[28px] text-[13px] font-bold tracking-[0.16em] text-[#E6FFF9] hover:text-[#6EFFDF] transition-colors cursor-pointer"
          @click="toggleAllPanels"
        >
          <span>{{ isAllExpanded ? '收起' : '展开' }}</span>
          <img
            :src="isAllExpanded ? '/assets/aistudio/____2x_67a940d0.png' : '/assets/aistudio/____2x_a3eb23c8.png'"
            alt=""
            class="w-3 h-2.5 object-contain"
          />
        </button>
      </div>
    </footer>

    <DisbursementModal
      :is-open="isDisbursementOpen"
      :sections="investmentStats.inConstructionSections"
      :on-submit="handleAddDisbursement"
      @close="isDisbursementOpen = false"
    />

    <ProjectDetailModal
      :project="detailModalProject"
      @close="detailModalProjectId = null"
      @toggle-organic-attribute="handleToggleOrganicAttribute"
      @open-disbursement="isDisbursementOpen = true"
    />

    <QualityDetailModal
      :is-open="isQualityDetailOpen"
      :engineering-quality="engineeringQualityStats"
      :rectification-items="rectificationItems"
      @close="isQualityDetailOpen = false"
    />

    <SupervisorActionModal
      :action-state="activeSupervisorAction"
      @close="activeSupervisorAction = null"
    />
  </div>
</template>
