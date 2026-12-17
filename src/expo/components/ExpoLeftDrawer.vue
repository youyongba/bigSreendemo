<template>
  <aside
    aria-label="图层控制与预警面板"
    class="pointer-events-none absolute bottom-[22px] left-2.5 top-2 z-[860] flex items-center"
  >
    <!-- Expanded Drawer -->
    <div
      v-if="open"
      data-testid="expo-left-drawer"
      class="sci-card pointer-events-auto flex h-full w-[268px] flex-col overflow-hidden rounded-[6px] text-[#E6FAF5] 2xl:w-[296px]"
    >
      <header class="flex shrink-0 items-center justify-between gap-2 px-2.5 pb-1 pt-2">
        <div class="sci-header-bar flex h-[26px] min-w-0 flex-1 items-center gap-2 pl-6 pr-2.5">
          <h2 class="whitespace-nowrap text-[13px] font-bold tracking-wide text-[#F0FFFC]">图层与预警</h2>
        </div>
        <button
          type="button"
          aria-label="收起左侧图层面板"
          class="cursor-pointer rounded p-0.5 text-[#5BE8CE] transition hover:bg-[#0B3530] hover:text-white focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
          @click="$emit('update:open', false)"
        >
          <ChevronsLeft class="h-4 w-4" />
        </button>
      </header>

      <div class="panel-scroll min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3 py-2.5">
        <!-- F16: Tri-state status filter -->
        <section>
          <label class="flex cursor-pointer items-center justify-between text-xs font-medium text-emerald-100">
            <span class="flex items-center gap-2">
              <input
                type="checkbox"
                data-testid="status-all-checkbox"
                :checked="statusState.checked"
                :indeterminate.prop="statusState.indeterminate"
                :aria-checked="statusState.indeterminate ? 'mixed' : String(statusState.checked)"
                class="h-3.5 w-3.5 cursor-pointer accent-emerald-400"
                @change="$emit('toggle-all-statuses')"
              />
              农田建设类型
            </span>
            <span class="text-[11px] text-emerald-200/55 tabular-nums">{{ totalFeatures }} 项</span>
          </label>

          <div class="mt-2 space-y-1.5 pl-5">
            <label
              v-for="item in statusOptions"
              :key="item.key"
              class="flex cursor-pointer items-center justify-between text-xs text-emerald-100/85 hover:text-white"
            >
              <span class="flex items-center gap-2">
                <input
                  type="checkbox"
                  :checked="selectedStatuses.includes(item.key)"
                  class="h-3.5 w-3.5 cursor-pointer accent-emerald-400"
                  @change="$emit('toggle-status', item.key)"
                />
                <span class="inline-block h-2.5 w-2.5 rounded-sm" :style="{ backgroundColor: item.hex }" />
                {{ item.label }}
              </span>
              <span class="text-[11px] text-emerald-200/55 tabular-nums">
                {{ statusCounts[item.key] || 0 }}
              </span>
            </label>
          </div>
        </section>

        <!-- F17 & F18 -->
        <section class="space-y-2 border-t border-[#1A6256]/65 pt-2.5">
          <label class="flex cursor-pointer items-center gap-2 text-xs text-[#DDFCF5] hover:text-white">
            <input
              type="checkbox"
              :checked="showPlanningZone"
              class="h-3.5 w-3.5 cursor-pointer accent-cyan-400"
              @change="$emit('update:showPlanningZone', $event.target.checked)"
            />
            农田建设规划区
          </label>
          <label class="flex cursor-pointer items-center gap-2 text-xs text-[#DDFCF5] hover:text-white">
            <input
              type="checkbox"
              :checked="showLabels"
              class="h-3.5 w-3.5 cursor-pointer accent-[#39F8D3]"
              @change="$emit('update:showLabels', $event.target.checked)"
            />
            工程名称标注
          </label>
        </section>

        <!-- F19: Category highlight -->
        <section class="border-t border-[#1A6256]/65 pt-2.5">
          <h3 class="flex items-center gap-1.5 text-xs font-semibold text-[#E8FFFA]">
            <img src="/assets/aistudio/____515____2x_518948ee.png" alt="" class="h-1.5 w-2.5 -rotate-90 object-contain" />
            工程类别高亮
          </h3>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="cat in categoryButtons"
              :key="cat.value"
              type="button"
              :aria-pressed="highlightedCategory === cat.value"
              class="cursor-pointer rounded-[2px] border px-2 py-1 text-[11px] transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
              :class="
                highlightedCategory === cat.value
                  ? 'border-[#39F8D3] bg-[#0F4D42]/90 font-medium text-[#7EFFEA]'
                  : 'border-[#1C6458]/75 bg-[#041A18]/80 text-[#9AD3C8] hover:border-[#39F8D3]/65 hover:text-[#E8FFFA]'
              "
              @click="$emit('update:highlightedCategory', cat.value)"
            >
              {{ cat.label }}
            </button>
          </div>
        </section>

        <!-- F20 & F21: Alerts -->
        <section class="space-y-2 border-t border-[#1A6256]/65 pt-2.5">
          <h3 class="flex items-center gap-1.5 text-xs font-semibold text-[#E8FFFA]">
            <img src="/assets/aistudio/____515____2x_518948ee.png" alt="" class="h-1.5 w-2.5 -rotate-90 object-contain" />
            动态异常预警
          </h3>

          <button
            type="button"
            role="switch"
            :aria-checked="qualityAlertActive"
            class="flex w-full items-center justify-between rounded border px-2.5 py-2 text-xs transition focus:outline-none focus:ring-1 focus:ring-rose-400"
            :class="
              qualityAlertActive
                ? 'border-rose-400/70 bg-rose-500/18 text-rose-100'
                : 'border-emerald-500/25 bg-emerald-950/45 text-emerald-100/85 hover:border-rose-400/45'
            "
            @click="$emit('toggle-quality-alert')"
          >
            <span class="flex items-center gap-2">
              <AlertTriangle class="h-3.5 w-3.5" :class="qualityAlertActive ? 'text-rose-400' : 'text-rose-300/70'" />
              质量巡查告警
            </span>
            <span class="text-[11px] tabular-nums" :class="qualityAlertActive ? 'text-rose-200' : 'text-emerald-200/60'">
              {{ qualityAlertActive ? `已开启 · ${defectCount}` : `${defectCount} 项待整改` }}
            </span>
          </button>

          <button
            type="button"
            role="switch"
            :aria-checked="photoOmissionActive"
            :disabled="omissionLoading"
            class="flex w-full items-center justify-between rounded border px-2.5 py-2 text-xs transition focus:outline-none focus:ring-1 focus:ring-amber-400 disabled:cursor-wait disabled:opacity-65"
            :class="
              photoOmissionActive
                ? 'border-amber-400/70 bg-amber-500/18 text-amber-100'
                : 'border-emerald-500/25 bg-emerald-950/45 text-emerald-100/85 hover:border-amber-400/45'
            "
            @click="$emit('toggle-photo-omission')"
          >
            <span class="flex items-center gap-2">
              <CameraOff class="h-3.5 w-3.5" :class="photoOmissionActive ? 'text-amber-300' : 'text-amber-200/70'" />
              拍照遗漏预警
            </span>
            <span class="text-[11px] tabular-nums" :class="photoOmissionActive ? 'text-amber-200' : 'text-emerald-200/60'">
              {{
                omissionLoading
                  ? '加载中…'
                  : photoOmissionActive
                    ? `已开启 · ${omissionCount}`
                    : '点击查询'
              }}
            </span>
          </button>
        </section>

        <!-- F43–F47: Patrol Tracks (hidden completely when !hasLoopPermission) -->
        <section
          v-if="hasLoopPermission"
          data-testid="patrol-track-section"
          class="space-y-2.5 border-t border-[#1A6256]/65 pt-2.5"
        >
          <div class="flex items-center justify-between">
            <h3 class="flex items-center gap-1.5 text-xs font-semibold text-[#E8FFFA]">
              <img src="/assets/aistudio/____515____2x_518948ee.png" alt="" class="h-1.5 w-2.5 -rotate-90 object-contain" />
              巡查轨迹
            </h3>
            <span class="text-[10.5px] text-[#7EB3A8]">精度 ≤ 20m</span>
          </div>

          <div class="grid grid-cols-2 gap-1.5">
            <div>
              <label for="patrol-start-date" class="mb-0.5 block text-[11px] text-[#8BC4B9]">开始日期</label>
              <input
                id="patrol-start-date"
                type="date"
                :value="patrolStartDate"
                class="w-full rounded-[3px] border border-[#1E6A5E]/80 bg-[#041A18]/90 px-1.5 py-1 text-[11px] text-[#E6FAF5] focus:border-[#39F8D3] focus:outline-none"
                @change="$emit('update:patrolStartDate', $event.target.value)"
              />
            </div>
            <div>
              <label for="patrol-end-date" class="mb-0.5 block text-[11px] text-[#8BC4B9]">结束日期</label>
              <input
                id="patrol-end-date"
                type="date"
                :value="patrolEndDate"
                class="w-full rounded-[3px] border border-[#1E6A5E]/80 bg-[#041A18]/90 px-1.5 py-1 text-[11px] text-[#E6FAF5] focus:border-[#39F8D3] focus:outline-none"
                @change="$emit('update:patrolEndDate', $event.target.value)"
              />
            </div>
          </div>

          <div>
            <label for="patrol-supervisor-select" class="mb-0.5 block text-[11px] text-[#8BC4B9]">监理人员</label>
            <div
              class="relative overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
              style="background-image: url('/assets/aistudio/____2x_07184547.png')"
            >
              <select
                id="patrol-supervisor-select"
                :value="selectedSupervisorId"
                class="h-[27px] w-full cursor-pointer appearance-none bg-[#041D1B]/72 pl-2 pr-6 text-xs text-[#ECFFF9] focus:outline-none"
                @change="$emit('update:selectedSupervisorId', $event.target.value)"
              >
                <option value="ALL" class="bg-[#041A18]">全部监理人员</option>
                <option value="NONE" class="bg-[#041A18]">不展示</option>
                <option v-for="p in supervisors" :key="p.id" :value="p.id" class="bg-[#041A18]">{{ p.name }}</option>
              </select>
              <ChevronDown class="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label for="patrol-regulator-select" class="mb-0.5 block text-[11px] text-[#8BC4B9]">监管人员</label>
            <div
              class="relative overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
              style="background-image: url('/assets/aistudio/____2x_07184547.png')"
            >
              <select
                id="patrol-regulator-select"
                :value="selectedRegulatorId"
                class="h-[27px] w-full cursor-pointer appearance-none bg-[#041D1B]/72 pl-2 pr-6 text-xs text-[#ECFFF9] focus:outline-none"
                @change="$emit('update:selectedRegulatorId', $event.target.value)"
              >
                <option value="NONE" class="bg-[#041A18]">不展示</option>
                <option value="ALL" class="bg-[#041A18]">全部监管人员</option>
                <option v-for="p in regulators" :key="p.id" :value="p.id" class="bg-[#041A18]">{{ p.name }}</option>
              </select>
              <ChevronDown class="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
            </div>
          </div>

          <!-- F46 Cap warning -->
          <p
            v-if="patrolSummary.wasCapped"
            data-testid="patrol-cap-notice"
            class="rounded border border-amber-400/40 bg-amber-500/12 px-2 py-1.5 text-[11px] leading-snug text-amber-200"
          >
            共匹配 {{ patrolSummary.totalMatched }} 条轨迹，地图最多同时展示 4 条。
          </p>

          <!-- Visible track legend -->
          <ul v-if="patrolSummary.visibleTracks.length" class="space-y-1">
            <li
              v-for="trk in patrolSummary.visibleTracks"
              :key="trk.id"
              class="flex items-center justify-between text-[11px] text-emerald-100/80"
            >
              <span class="flex min-w-0 items-center gap-1.5">
                <span class="inline-block h-[3px] w-3.5 shrink-0 rounded-full" :style="{ backgroundColor: trk.color }" />
                <span class="truncate">{{ trk.personName }}（{{ trk.role === 'supervisor' ? '监理' : '监管' }}）</span>
              </span>
              <span class="shrink-0 text-emerald-200/55 tabular-nums">{{ trk.points.length }} 点</span>
            </li>
          </ul>
          <p v-else class="text-[11px] text-emerald-200/50">
            当前筛选条件下暂无可展示的巡查轨迹
          </p>

          <p
            v-if="patrolSummary.rawPointsCount > patrolSummary.validPointsCount"
            class="text-[10px] text-emerald-200/45 tabular-nums"
          >
            已过滤 {{ patrolSummary.rawPointsCount - patrolSummary.validPointsCount }} 个精度超 20m 的漂移点
          </p>
        </section>
      </div>
    </div>

    <!-- Collapsed Trigger（复用一屏贴边斜面竖向页签 + 左侧弧形装饰线） -->
    <template v-else>
      <img
        src="/assets/aistudio/____2x_25fe5f2f.png"
        alt=""
        class="pointer-events-none absolute bottom-0 left-[31px] top-0 hidden h-full w-[68px] select-none object-fill opacity-85 xl:block"
      />
      <button
        type="button"
        data-testid="expand-left-drawer"
        aria-label="展开左侧图层面板"
        title="点击展开图层与预警"
        class="group pointer-events-auto relative flex h-[230px] w-[46px] cursor-pointer flex-col items-center justify-between overflow-hidden py-4 focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
        @click="$emit('update:open', true)"
      >
        <img
          src="/assets/aistudio/____1_2x_38a1fbc1.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-95 transition-opacity group-hover:opacity-100"
        />
        <span class="relative z-10 flex flex-1 items-center justify-center pr-[6px] text-[12.5px] font-semibold tracking-[0.22em] text-[#E8FFFA] transition-colors [writing-mode:vertical-rl] group-hover:text-[#78FFE3]">
          图层与预警
        </span>
        <span class="relative z-10 flex shrink-0 items-center justify-center pr-[6px]">
          <img
            src="/assets/aistudio/___2x_3ded6096.png"
            alt=""
            class="h-4 w-4 object-contain transition-transform group-hover:scale-110"
          />
        </span>
      </button>
    </template>
  </aside>
</template>

<script setup>
import { computed } from 'vue';
import {
  AlertTriangle,
  CameraOff,
  ChevronDown,
  ChevronsLeft,
} from 'lucide-vue-next';
import { getStatusCheckboxState, STATUS_LIST, STATUS_META } from '../expoLogic.js';

const props = defineProps({
  open: { type: Boolean, default: true },
  features: { type: Array, default: () => [] },
  categories: { type: Array, default: () => [] },
  selectedStatuses: { type: Array, default: () => [...STATUS_LIST] },
  showPlanningZone: { type: Boolean, default: true },
  showLabels: { type: Boolean, default: false },
  highlightedCategory: { type: String, default: 'ALL' },
  qualityAlertActive: { type: Boolean, default: false },
  photoOmissionActive: { type: Boolean, default: false },
  omissionLoading: { type: Boolean, default: false },
  omissionCount: { type: Number, default: 0 },
  hasLoopPermission: { type: Boolean, default: true },
  patrolStartDate: { type: String, default: '' },
  patrolEndDate: { type: String, default: '' },
  supervisors: { type: Array, default: () => [] },
  regulators: { type: Array, default: () => [] },
  selectedSupervisorId: { type: String, default: 'ALL' },
  selectedRegulatorId: { type: String, default: 'NONE' },
  patrolSummary: {
    type: Object,
    default: () => ({
      visibleTracks: [],
      totalMatched: 0,
      wasCapped: false,
      rawPointsCount: 0,
      validPointsCount: 0,
    }),
  },
});

defineEmits([
  'update:open',
  'toggle-all-statuses',
  'toggle-status',
  'update:showPlanningZone',
  'update:showLabels',
  'update:highlightedCategory',
  'toggle-quality-alert',
  'toggle-photo-omission',
  'update:patrolStartDate',
  'update:patrolEndDate',
  'update:selectedSupervisorId',
  'update:selectedRegulatorId',
]);

const statusOptions = STATUS_LIST.map((k) => STATUS_META[k]);
const statusState = computed(() => getStatusCheckboxState(props.selectedStatuses));
const totalFeatures = computed(() => props.features.length);

const statusCounts = computed(() => {
  const counts = { completed: 0, in_progress: 0, not_started: 0 };
  for (const f of props.features) {
    if (counts[f.status] !== undefined) counts[f.status] += 1;
  }
  return counts;
});

const defectCount = computed(
  () => props.features.filter((f) => f.hasPendingQualityDefect).length
);

const categoryButtons = computed(() => {
  const unique = new Set(props.categories);
  for (const f of props.features) {
    if (f.category) unique.add(f.category);
  }
  return [
    { value: 'ALL', label: '全部' },
    ...Array.from(unique).map((c) => ({ value: c, label: c })),
  ];
});
</script>
