<script setup>
import { computed, ref, watch } from 'vue';
import { AlertTriangle } from 'lucide-vue-next';
import PanelShell from '../PanelShell.vue';
import {
  calcProjectProgressHierarchy,
  getProjectScheduleAlert,
} from '../../utils/dashboardCalculations.js';

const props = defineProps({
  project: { type: Object, default: null },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['select-project', 'toggle-collapse']);

const expandedZoneIds = ref(new Set());

const scheduleAlert = computed(() => getProjectScheduleAlert(props.project));
const hierarchy = computed(() => calcProjectProgressHierarchy(props.project));

const actualPercent = computed(() => Number(props.project?.progressPercent ?? 0));
const plannedPercent = computed(() =>
  props.project?.hasSchedulePlan && props.project?.plannedProgressPercent != null
    ? Number(props.project.plannedProgressPercent)
    : null
);

watch(
  () => props.project?.id,
  () => {
    const firstZone = hierarchy.value.zones[0];
    expandedZoneIds.value = firstZone ? new Set([firstZone.id]) : new Set();
  },
  { immediate: true }
);

function toggleZone(zoneId) {
  const next = new Set(expandedZoneIds.value);
  if (next.has(zoneId)) {
    next.delete(zoneId);
  } else {
    next.add(zoneId);
  }
  expandedZoneIds.value = next;
}
</script>

<template>
  <PanelShell
    title="项目进度"
    test-id="panel-progress"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <div v-if="project" class="flex items-center gap-1.5 shrink-0">
        <span
          v-if="scheduleAlert.hasPlan && scheduleAlert.isBehind"
          data-testid="schedule-lag-alert"
          :title="scheduleAlert.message"
          class="inline-flex items-center gap-0.5 text-[10px] text-amber-300 whitespace-nowrap"
        >
          <AlertTriangle class="w-2.5 h-2.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>滞后{{ scheduleAlert.diffPercent }}%</span>
        </span>
        <span
          data-testid="progress-hierarchy-mode"
          class="text-[11px] font-medium text-[#CBEFE6] whitespace-nowrap"
        >
          {{
            hierarchy.hasZones
              ? `项目区 (${hierarchy.zones.length})`
              : `标段 (${hierarchy.sections.length})`
          }}
        </span>
      </div>
    </template>

    <div
      v-if="!project"
      class="flex-1 flex items-center justify-center text-xs text-[#7EB3A9] text-center"
    >
      暂无选中项目
    </div>

    <div v-else class="flex-1 min-h-0 flex flex-col gap-1.5">
      <!-- 顶部双环形进度对比卡（按要求左计划进度、右实际进度，锁定 248x64 原比例不拉伸） -->
      <div class="grid grid-cols-2 place-items-center gap-2 py-0.5 shrink-0">
        <!-- 计划进度（蓝色光环） -->
        <div class="relative w-[155px] max-w-full h-[40px] flex items-center shrink-0">
          <span
            class="absolute inset-0 bg-[length:100%_100%] bg-no-repeat pointer-events-none"
            style="
              background-image: url('/assets/aistudio/__1650_2x_88750b7b.png');
              -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
              mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
            "
            aria-hidden="true"
          />
          <div class="relative z-10 w-[40px] h-[40px] pb-[2px] shrink-0 flex flex-col items-center justify-center leading-none">
            <span class="font-num text-[13px] text-white drop-shadow-[0_0_6px_rgba(72,224,255,0.45)]">
              {{ plannedPercent != null ? plannedPercent : '--' }}
            </span>
            <span v-if="plannedPercent != null" class="text-[8px] text-[#D8FFF7]">%</span>
          </div>
          <span class="relative z-10 flex-1 pl-2 text-[12.5px] font-medium tracking-wide text-[#EEFFFC] whitespace-nowrap">
            计划进度
          </span>
        </div>

        <!-- 实际进度（绿色光环） -->
        <div class="relative w-[155px] max-w-full h-[40px] flex items-center shrink-0">
          <span
            class="absolute inset-0 bg-[length:100%_100%] bg-no-repeat pointer-events-none"
            style="
              background-image: url('/assets/aistudio/__1649_2x_1__0a59f570.png');
              -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
              mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
            "
            aria-hidden="true"
          />
          <div class="relative z-10 w-[40px] h-[40px] pb-[2px] shrink-0 flex flex-col items-center justify-center leading-none">
            <span class="font-num text-[13px] text-white drop-shadow-[0_0_6px_rgba(72,255,204,0.45)]">
              {{ actualPercent }}
            </span>
            <span class="text-[8px] text-[#D8FFF7]">%</span>
          </div>
          <span class="relative z-10 flex-1 pl-2 text-[12.5px] font-medium tracking-wide text-[#EEFFFC] whitespace-nowrap">
            实际进度
          </span>
        </div>
      </div>

      <!-- 情况1：存在项目区 -> 统一边框容器内展示项目区与下属标段 -->
      <div
        v-if="hierarchy.hasZones"
        data-testid="progress-zones-tree"
        class="flex-1 min-h-0 rounded-[4px] border border-[#1B6055]/75 bg-[#031312]/92 overflow-y-auto panel-scroll"
      >
        <div class="divide-y divide-[#154A42]/55">
          <div
            v-for="zone in hierarchy.zones"
            :key="zone.id"
            class="px-2.5 py-2"
          >
            <button
              type="button"
              :data-testid="`zone-toggle-${zone.id}`"
              :aria-expanded="expandedZoneIds.has(zone.id)"
              class="w-full text-left group cursor-pointer"
              @click="toggleZone(zone.id)"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <!-- 视觉稿发光青色箭头标记 -->
                  <svg viewBox="0 0 12 10" class="w-2.5 h-2 shrink-0" aria-hidden="true">
                    <path d="M1 1 L7 5 L1 9 L3.4 5 Z" fill="#47F9DF" />
                    <path d="M4.5 2.2 L9.5 5 L4.5 7.8 L6.2 5 Z" fill="#23B29E" opacity="0.7" />
                  </svg>
                  <span class="text-[11px] font-medium text-[#E9FFFB] group-hover:text-[#78FFE3] truncate shrink-0 transition-colors">
                    {{ zone.name }}
                  </span>
                  <span class="text-[9.5px] text-[#84BDB3] truncate">
                    {{ zone.township }} · {{ zone.areaMu }}万亩 · 含{{ zone.sections.length }}标段<template v-if="zone.plannedPercent != null">（计划{{ zone.plannedPercent }}%）</template>
                  </span>
                </div>
                <img
                  src="/assets/aistudio/____515____2x_518948ee.png"
                  alt=""
                  :class="[
                    'w-2.5 h-1.5 object-contain shrink-0 transition-transform duration-150',
                    expandedZoneIds.has(zone.id) ? 'rotate-0' : '-rotate-90 opacity-80',
                  ]"
                />
              </div>

              <!-- 项目区总进度条 -->
              <div class="mt-1.5 pl-3 flex items-center gap-2.5">
                <div class="flex-1 h-[5px] bg-[#1C2F36]/95 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-[#0DE8D4] to-[#4DFDF2] shadow-[0_0_8px_rgba(62,252,232,0.55)]"
                    :style="{ width: `${zone.progressPercent}%` }"
                  />
                </div>
                <span class="text-[11px] tabular-nums text-[#DDFCF6] shrink-0 w-8 text-right">
                  {{ zone.progressPercent }}%
                </span>
              </div>
            </button>

            <!-- 下属标段进度 -->
            <div
              v-if="expandedZoneIds.has(zone.id)"
              :data-testid="`zone-sections-${zone.id}`"
              class="mt-1.5 pl-4 flex flex-col gap-1"
            >
              <button
                v-for="sec in zone.sections"
                :key="`${zone.id}-${sec.id}`"
                type="button"
                class="w-full text-left flex items-center gap-2 py-[2px] hover:bg-[#072320]/70 rounded px-1 -mx-1 transition-colors cursor-pointer"
                @click="emit('select-project', project)"
              >
                <span class="inline-flex items-center gap-1.5 text-[10px] text-[#CBEFE8] truncate min-w-0 w-[54%]">
                  <svg viewBox="0 0 12 10" class="w-2 h-2 shrink-0" aria-hidden="true">
                    <path d="M1 1 L7.5 5 L1 9 L3.5 5 Z" fill="#3CF4D8" />
                  </svg>
                  <span class="truncate">{{ sec.name }}</span>
                </span>
                <div class="flex-1 h-[5px] bg-[#1C2F36]/95 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-[#12BDFF] to-[#3DFCF0]"
                    :style="{ width: `${sec.progressPercent}%` }"
                  />
                </div>
                <span class="text-[11px] tabular-nums text-[#DDFCF6] shrink-0 w-8 text-right">
                  {{ sec.progressPercent }}%
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 情况2：无项目区 -> 统一边框容器内直接展示标段进度 -->
      <div
        v-else
        data-testid="progress-sections-only"
        class="flex-1 min-h-0 rounded-[4px] border border-[#1B6055]/75 bg-[#031312]/92 overflow-y-auto panel-scroll"
      >
        <div
          v-if="hierarchy.sections.length === 0"
          class="text-xs text-[#7EB3A9] py-6 text-center"
        >
          暂无标段进度数据
        </div>
        <div v-else class="divide-y divide-[#154A42]/55">
          <button
            v-for="sec in hierarchy.sections"
            :key="sec.id"
            type="button"
            class="w-full text-left px-2.5 py-2 hover:bg-[#072320]/70 transition-colors cursor-pointer"
            @click="emit('select-project', project)"
          >
            <div class="flex items-center justify-between gap-2 text-[10.5px]">
              <span class="inline-flex items-center gap-1.5 font-medium text-[#E8FFFA] truncate">
                <svg viewBox="0 0 12 10" class="w-2.5 h-2 shrink-0" aria-hidden="true">
                  <path d="M1 1 L7 5 L1 9 L3.4 5 Z" fill="#47F9DF" />
                </svg>
                <span class="truncate">{{ sec.name }}</span>
              </span>
              <span class="text-[9.5px] text-[#7BB4AA] shrink-0 truncate max-w-[120px]">
                {{ sec.status }} · {{ sec.itemCount }}项
              </span>
            </div>
            <div class="mt-1.5 pl-3 flex items-center gap-2.5">
              <div class="flex-1 h-[5px] bg-[#1C2F36]/95 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#0DE8D4] to-[#4DFDF2] shadow-[0_0_8px_rgba(62,252,232,0.55)]"
                  :style="{ width: `${sec.progressPercent}%` }"
                />
              </div>
              <span class="text-[11px] tabular-nums text-[#DDFCF6] shrink-0 w-8 text-right">
                {{ sec.progressPercent }}%
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  </PanelShell>
</template>
