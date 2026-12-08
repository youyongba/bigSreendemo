<script setup>
import { ref, watch } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import PanelShell from '../PanelShell.vue';

const props = defineProps({
  projects: { type: Array, required: true },
  activeProjectId: { type: String, default: null },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['select-project-id', 'open-project-detail', 'toggle-collapse']);

const openSection = ref('basic');
const activeProject = ref(null);

watch(
  () => [props.projects, props.activeProjectId],
  () => {
    const found =
      props.projects.find((p) => p.id === props.activeProjectId) ??
      props.projects[0] ??
      null;
    activeProject.value = found;
  },
  { immediate: true, deep: true }
);

function toggleAccordion(key) {
  openSection.value = openSection.value === key ? null : key;
}

const ACCORDION_ITEMS = [
  { key: 'basic', title: '项目基本信息' },
  { key: 'scale', title: '建设规模与资金构成' },
];
</script>

<template>
  <PanelShell
    title="项目概况"
    :subtitle="activeProject ? `${activeProject.city} · ${activeProject.county}` : '暂无匹配项目'"
    test-id="panel-project-overview"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <button
        v-if="activeProject"
        type="button"
        class="px-2 py-0.5 text-[10.5px] font-medium sci-action-btn rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('open-project-detail', activeProject)"
      >
        完整档案
      </button>
    </template>

    <!-- 项目切换下拉（视觉稿同款青色渐变边框输入框） -->
    <div class="mb-1.5 shrink-0 relative">
      <label for="left-project-switcher" class="sr-only">切换当前查看项目</label>
      <div
        class="relative rounded-[3px] overflow-hidden bg-[length:100%_100%] bg-no-repeat"
        style="background-image: url('/assets/aistudio/____2x_07184547.png')"
      >
        <select
          id="left-project-switcher"
          data-testid="project-switcher"
          :value="activeProject?.id ?? ''"
          :disabled="projects.length === 0"
          class="w-full h-[27px] pl-2.5 pr-6 text-[11.5px] font-medium bg-[#041D1B]/65 text-[#ECFFF9] focus:outline-none cursor-pointer appearance-none truncate"
          @change="emit('select-project-id', $event.target.value)"
        >
          <option v-if="projects.length === 0" value="" class="bg-[#041A18] text-[#9AC8BF]">
            当前筛选条件下暂无项目
          </option>
          <option
            v-for="proj in projects"
            :key="proj.id"
            :value="proj.id"
            class="bg-[#041A18] text-[#E6FAF5]"
          >
            {{ proj.name }}（{{ proj.status }}）
          </option>
        </select>
        <ChevronDown
          class="w-3.5 h-3.5 text-[#58F5D6] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>

    <div
      v-if="!activeProject"
      class="flex-1 flex items-center justify-center text-xs text-[#7EB3A9]"
    >
      当前区域暂无项目概况
    </div>

    <!-- 手风琴项目概况 -->
    <div
      v-else
      class="flex-1 min-h-0 flex flex-col gap-1 overflow-y-auto panel-scroll pr-1"
    >
      <div
        v-for="item in ACCORDION_ITEMS"
        :key="item.key"
        class="rounded-[4px] border border-[#1B5C52]/70 bg-[#041615]/85 shrink-0 overflow-hidden"
      >
        <button
          type="button"
          :data-testid="`accordion-trigger-${item.key}`"
          :aria-expanded="openSection === item.key"
          class="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-[#DDFCF5] hover:bg-[#082623] transition-colors cursor-pointer"
          @click="toggleAccordion(item.key)"
        >
          <span class="inline-flex items-center gap-1.5">
            <span class="text-[#3CF7D2] text-[10px]" aria-hidden="true">◆</span>
            <span>{{ item.title }}</span>
          </span>
          <span
            :class="[
              'text-[9px] text-[#55E6C9] transition-transform duration-150',
              openSection === item.key ? 'rotate-0' : '-rotate-90',
            ]"
            aria-hidden="true"
          >
            ▼
          </span>
        </button>

        <div
          v-if="openSection === item.key"
          :data-testid="`accordion-body-${item.key}`"
          class="px-2.5 pb-1.5 pt-1 border-t border-[#164C44]/70 text-[10.5px] space-y-1"
        >
          <template v-if="item.key === 'basic'">
            <div class="flex justify-between gap-2 border-b border-[#113D36]/55 pb-0.5">
              <span class="text-[#7DB3A8] shrink-0">项目编号</span>
              <span class="font-mono-num text-[#E9FFF9] truncate">
                {{ activeProject.overview?.code ?? activeProject.id }}
              </span>
            </div>
            <div class="flex justify-between gap-2 border-b border-[#113D36]/55 pb-0.5">
              <span class="text-[#7DB3A8] shrink-0">建设工期</span>
              <span class="font-mono-num text-[#E9FFF9]">
                {{ activeProject.overview?.startDate ?? '-' }} - {{ activeProject.plannedEndDate }}
              </span>
            </div>
            <div class="flex justify-between gap-2 border-b border-[#113D36]/55 pb-0.5">
              <span class="text-[#7DB3A8] shrink-0">当前阶段</span>
              <span class="text-[#56FCE0] truncate">{{ activeProject.currentPhase }}</span>
            </div>
            <p class="text-[10px] leading-snug text-[#7FB2A8] pt-0.5 line-clamp-1" :title="activeProject.overview?.summary">
              {{ activeProject.overview?.summary }}
            </p>
          </template>

          <template v-else-if="item.key === 'scale'">
            <div class="grid grid-cols-2 gap-1.5">
              <div class="px-2 py-1 rounded bg-[#031211] border border-[#175148]/70">
                <div class="text-[10px] text-[#7DB3A8]">建设总规模</div>
                <div class="font-num text-[13px] text-[#45FAD7]">
                  {{ activeProject.areaMu }} <span class="font-sans text-[10px] text-[#9AD3C8]">万亩</span>
                </div>
              </div>
              <div class="px-2 py-1 rounded bg-[#031211] border border-[#175148]/70">
                <div class="text-[10px] text-[#7DB3A8]">项目总投资</div>
                <div class="font-num text-[13px] text-[#66E5FF]">
                  {{ activeProject.totalInvestment.toLocaleString('zh-CN') }} <span class="font-sans text-[10px] text-[#9AD3C8]">万元</span>
                </div>
              </div>
              <div class="px-2 py-1 rounded bg-[#031211] border border-[#175148]/70">
                <div class="text-[10px] text-[#7DB3A8]">中央财政预算</div>
                <div class="font-num text-[12px] text-[#E6FAF5]">
                  {{ (activeProject.overview?.centralBudget ?? 0).toLocaleString('zh-CN') }} <span class="font-sans text-[10px] text-[#9AD3C8]">万元</span>
                </div>
              </div>
              <div class="px-2 py-1 rounded bg-[#031211] border border-[#175148]/70">
                <div class="text-[10px] text-[#7DB3A8]">地方配套资金</div>
                <div class="font-num text-[12px] text-[#E6FAF5]">
                  {{ (activeProject.overview?.localFunding ?? 0).toLocaleString('zh-CN') }} <span class="font-sans text-[10px] text-[#9AD3C8]">万元</span>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </PanelShell>
</template>
