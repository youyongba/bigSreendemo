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

const expandedPanels = ref({
  overview: false,
  progress: false,
  quality: false,
  personnel: false,
  organic: false,
  acceptance: false,
  handover: false,
});

function togglePanel(key) {
  expandedPanels.value = {
    ...expandedPanels.value,
    [key]: !expandedPanels.value[key],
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
    // 若所点击区县暂无本年份项目，依然保留县域边界地图展示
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
  <div class="min-h-screen xl:h-screen flex flex-col bg-[#08101E] text-slate-100 xl:overflow-hidden">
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
    />

    <main class="relative flex-1 min-h-0 p-2.5 flex flex-col gap-2.5 overflow-y-auto xl:overflow-hidden">
      <!-- Center Column: 中间地图 + 中下（全宽居中展示，左右留出收起边栏间距） -->
      <div class="order-2 xl:order-none flex-1 min-h-[540px] xl:min-h-0 xl:h-full flex flex-col gap-2.5 xl:pl-[54px] xl:pr-[54px]">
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
        <CenterBottomPanel
          :investment-stats="investmentStats"
          :safety-stats="safetyStats"
          :overlay-counts="overlayCounts"
          @open-disbursement="isDisbursementOpen = true"
        />
      </div>

      <!-- Left Column: 左一 项目概况, 左二 项目进度, 左三 工程质量（各自默认向左收起，点击可独立展开/收起） -->
      <div class="order-1 xl:order-none xl:absolute xl:left-2.5 xl:top-2.5 xl:bottom-2.5 xl:w-[356px] xl:z-20 xl:pointer-events-none flex flex-col xl:grid xl:grid-rows-[minmax(0,0.92fr)_minmax(0,0.90fr)_minmax(0,1.38fr)] gap-2.5 min-h-0">
        <div class="flex justify-start items-stretch min-h-0">
          <ProjectOverviewPanel
            collapsible
            collapse-direction="left"
            :collapsed="!expandedPanels.overview"
            :projects="regionProjects"
            :active-project-id="activeOverviewProjectId"
            @toggle-collapse="togglePanel('overview')"
            @select-project-id="(id) => (activeOverviewProjectId = id)"
            @open-project-detail="(p) => (detailModalProjectId = p.id)"
          />
        </div>
        <div class="flex justify-start items-stretch min-h-0">
          <ProgressPanel
            collapsible
            collapse-direction="left"
            :collapsed="!expandedPanels.progress"
            :project="activeOverviewProject"
            @toggle-collapse="togglePanel('progress')"
            @select-project="(p) => (detailModalProjectId = p.id)"
          />
        </div>
        <div class="flex justify-start items-stretch min-h-0">
          <QualityPanel
            collapsible
            collapse-direction="left"
            :collapsed="!expandedPanels.quality"
            :stats="engineeringQualityStats"
            @toggle-collapse="togglePanel('quality')"
            @open-detail="isQualityDetailOpen = true"
          />
        </div>
      </div>

      <!-- Right Column: 右一 人员管理, 右二 有机肥管理, 右三 验收管理, 右四 移交管护（各自默认向右收起，点击可独立展开/收起） -->
      <div class="order-3 xl:order-none xl:absolute xl:right-2.5 xl:top-2.5 xl:bottom-2.5 xl:w-[356px] xl:z-20 xl:pointer-events-none flex flex-col xl:grid xl:grid-rows-4 gap-2.5 min-h-0">
        <div class="flex justify-end items-stretch min-h-0">
          <PersonnelPanel
            collapsible
            collapse-direction="right"
            :collapsed="!expandedPanels.personnel"
            :stats="personnelStats"
            @toggle-collapse="togglePanel('personnel')"
            @supervisor-action="(payload) => (activeSupervisorAction = payload)"
          />
        </div>
        <div class="flex justify-end items-stretch min-h-0">
          <OrganicPanel
            collapsible
            collapse-direction="right"
            :collapsed="!expandedPanels.organic"
            :stats="organicStats"
            @toggle-collapse="togglePanel('organic')"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>
        <div class="flex justify-end items-stretch min-h-0">
          <AcceptancePanel
            collapsible
            collapse-direction="right"
            :collapsed="!expandedPanels.acceptance"
            :stats="acceptanceStats"
            :query="acceptanceQuery"
            @toggle-collapse="togglePanel('acceptance')"
            @update:query="(q) => (acceptanceQuery = q)"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>
        <div class="flex justify-end items-stretch min-h-0">
          <HandoverPanel
            collapsible
            collapse-direction="right"
            :collapsed="!expandedPanels.handover"
            :stats="handoverStats"
            @toggle-collapse="togglePanel('handover')"
            @select-project-id="(id) => (detailModalProjectId = id)"
          />
        </div>
      </div>
    </main>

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
