<script setup>
import { computed, ref, watch } from 'vue';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-vue-next';
import PanelShell from '../PanelShell.vue';
import {
  calcProjectProgressHierarchy,
  getProjectScheduleAlert,
} from '../../utils/dashboardCalculations.js';

const props = defineProps({
  project: { type: Object, default: null },
});

const emit = defineEmits(['select-project']);

const expandedZoneIds = ref(new Set());

const scheduleAlert = computed(() => getProjectScheduleAlert(props.project));
const hierarchy = computed(() => calcProjectProgressHierarchy(props.project));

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
    :subtitle="project ? `总体 ${project.progressPercent}%` : '暂无项目'"
    test-id="panel-progress"
  >
    <template #right>
      <span
        v-if="project"
        data-testid="progress-hierarchy-mode"
        class="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0"
      >
        {{
          hierarchy.hasZones
            ? `项目区 (${hierarchy.zones.length})`
            : `标段 (${hierarchy.sections.length})`
        }}
      </span>
    </template>

    <div
      v-if="!project"
      class="flex-1 flex items-center justify-center text-xs text-slate-400 text-center"
    >
      暂无选中项目
    </div>

    <div v-else class="flex-1 min-h-0 flex flex-col gap-1.5">
      <!-- 进度计划提醒逻辑：未设置计划不提醒；已设置计划且滞后才显示提醒 -->
      <div
        v-if="scheduleAlert.hasPlan && scheduleAlert.isBehind"
        data-testid="schedule-lag-alert"
        class="flex items-start gap-1.5 px-2 py-1 rounded bg-amber-950/60 border border-amber-600/50 text-[11px] text-amber-200 shrink-0"
      >
        <AlertTriangle class="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span class="leading-snug">{{ scheduleAlert.message }}</span>
      </div>
      <div
        v-else-if="scheduleAlert.hasPlan && !scheduleAlert.isBehind"
        data-testid="schedule-ontrack-info"
        class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-emerald-950/35 border border-emerald-700/40 text-[11px] text-emerald-300 shrink-0"
      >
        <span class="inline-flex items-center gap-1">
          <CheckCircle2 class="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>按计划推进</span>
        </span>
        <span class="font-mono-num">
          实际 {{ project.progressPercent }}% / 计划 {{ project.plannedProgressPercent }}%
        </span>
      </div>
      <!-- 未设置进度计划：严格不展示滞后提醒 -->

      <!-- 情况1：存在项目区 -> 先项目区，展开后显示所属标段 -->
      <div
        v-if="hierarchy.hasZones"
        data-testid="progress-zones-tree"
        class="flex-1 min-h-0 flex flex-col gap-1.5 overflow-y-auto panel-scroll pr-1"
      >
        <div
          v-for="zone in hierarchy.zones"
          :key="zone.id"
          class="rounded bg-[#091222] border border-slate-800/85 overflow-hidden shrink-0"
        >
          <button
            type="button"
            :data-testid="`zone-toggle-${zone.id}`"
            :aria-expanded="expandedZoneIds.has(zone.id)"
            class="w-full text-left px-2 py-1.5 hover:bg-[#10203B] transition-colors cursor-pointer"
            @click="toggleZone(zone.id)"
          >
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span class="inline-flex items-center gap-1 font-medium text-slate-100 min-w-0">
                <ChevronDown
                  v-if="expandedZoneIds.has(zone.id)"
                  class="w-3 h-3 text-sky-400 shrink-0"
                  aria-hidden="true"
                />
                <ChevronRight
                  v-else
                  class="w-3 h-3 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
                <span class="truncate">{{ zone.name }}</span>
              </span>
              <span class="font-bold font-mono-num text-sky-400 shrink-0">
                {{ zone.progressPercent }}%
              </span>
            </div>
            <div class="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full"
                :style="{ width: `${zone.progressPercent}%` }"
              />
            </div>
            <div class="mt-0.5 flex items-center justify-between text-[10px] text-slate-400 font-mono-num">
              <span>{{ zone.township }} · {{ zone.areaMu }}万亩 · 含 {{ zone.sections.length }} 标段</span>
              <span v-if="zone.plannedPercent != null">
                计划 {{ zone.plannedPercent }}%
              </span>
            </div>
          </button>

          <!-- 下属标段进度 -->
          <div
            v-if="expandedZoneIds.has(zone.id)"
            :data-testid="`zone-sections-${zone.id}`"
            class="px-2 pb-1.5 pt-1 border-t border-slate-800/70 bg-[#070E1C] flex flex-col gap-1"
          >
            <button
              v-for="sec in zone.sections"
              :key="`${zone.id}-${sec.id}`"
              type="button"
              class="w-full text-left pl-2 pr-1.5 py-1 rounded bg-[#0C172B] hover:bg-[#132440] border border-slate-800/80 transition-colors cursor-pointer"
              @click="emit('select-project', project)"
            >
              <div class="flex items-center justify-between gap-2 text-[10px]">
                <span class="text-slate-200 truncate">
                  <span class="text-emerald-400 mr-1" aria-hidden="true">└</span>{{ sec.name }}
                </span>
                <span class="font-bold font-mono-num text-emerald-400 shrink-0">
                  {{ sec.progressPercent }}%
                </span>
              </div>
              <div class="mt-0.5 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  class="h-full bg-emerald-400 rounded-full"
                  :style="{ width: `${sec.progressPercent}%` }"
                />
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- 情况2：无项目区 -> 直接只显示标段进度 -->
      <div
        v-else
        data-testid="progress-sections-only"
        class="flex-1 min-h-0 flex flex-col gap-1.5 overflow-y-auto panel-scroll pr-1"
      >
        <div
          v-if="hierarchy.sections.length === 0"
          class="text-xs text-slate-400 py-3 text-center"
        >
          暂无标段进度数据
        </div>
        <button
          v-for="sec in hierarchy.sections"
          :key="sec.id"
          type="button"
          class="w-full text-left px-2 py-1.5 rounded bg-[#091222] hover:bg-[#10203B] border border-slate-800/80 transition-colors cursor-pointer shrink-0"
          @click="emit('select-project', project)"
        >
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-medium text-slate-100 truncate">
              {{ sec.name }}
            </span>
            <span class="font-bold font-mono-num text-emerald-400 shrink-0">
              {{ sec.progressPercent }}%
            </span>
          </div>
          <div class="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full"
              :style="{ width: `${sec.progressPercent}%` }"
            />
          </div>
          <div class="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
            <span class="truncate">{{ sec.contractor }}</span>
            <span class="shrink-0 font-mono-num">{{ sec.status }} · {{ sec.itemCount }}项</span>
          </div>
        </button>
      </div>
    </div>
  </PanelShell>
</template>
