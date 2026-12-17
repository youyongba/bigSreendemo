<template>
  <aside
    aria-label="图层与监管控制面板"
    data-testid="s4-left-panel"
    class="pointer-events-auto relative flex max-h-full w-[280px] flex-col xl:w-[300px] 2xl:w-[348px]"
  >
    <!-- 顶部左侧双斜杠装饰刻度 -->
    <div class="pointer-events-none mb-[4px] flex items-center gap-[3px] pl-0.5" aria-hidden="true">
      <span class="block h-[6px] w-[2.5px] -skew-x-[28deg] bg-[#2DF59D]" />
      <span class="block h-[6px] w-[2.5px] -skew-x-[28deg] bg-[#2DF59D]/80" />
    </div>

    <!-- 主容器（带四角亮绿 L 形转角） -->
    <div class="s4-left-box relative flex min-h-0 flex-1 flex-col">
      <span class="pointer-events-none absolute -left-[1px] -top-[1px] h-[9px] w-[9px] border-l-[1.5px] border-t-[1.5px] border-[#38FFA8]" aria-hidden="true" />
      <span class="pointer-events-none absolute -right-[1px] -top-[1px] h-[9px] w-[9px] border-r-[1.5px] border-t-[1.5px] border-[#38FFA8]" aria-hidden="true" />
      <span class="pointer-events-none absolute -bottom-[1px] -left-[1px] h-[9px] w-[9px] border-b-[1.5px] border-l-[1.5px] border-[#38FFA8]" aria-hidden="true" />
      <span class="pointer-events-none absolute -bottom-[1px] -right-[1px] h-[9px] w-[9px] border-b-[1.5px] border-r-[1.5px] border-[#38FFA8]" aria-hidden="true" />

      <div class="panel-scroll s4-left-list min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5">
        <!-- 1. 农田建设类型 -->
        <div class="s4-ctrl-row">
          <div class="flex min-h-[40px] items-center justify-between gap-2 px-3.5">
            <span class="shrink-0 whitespace-nowrap text-[12.5px] text-[#E6FFF5]">农田建设类型</span>
            <div class="flex min-w-0 items-center gap-1.5">
              <label class="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] transition-colors">
                <input
                  type="checkbox"
                  data-testid="s4-status-all"
                  :checked="statusMaster.checked"
                  :indeterminate.prop="statusMaster.indeterminate"
                  class="s4-checkbox"
                  @change="$emit('toggle-all-statuses')"
                />
                <span
                  class="whitespace-nowrap"
                  :class="statusMaster.checked || statusMaster.indeterminate ? 'text-[#22E8A8]' : 'text-[#C8EFE0]'"
                >
                  点击展示全部图层
                </span>
              </label>
              <button
                type="button"
                data-testid="s4-expand-status"
                :aria-expanded="expanded.status"
                aria-label="展开或收起农田建设类型明细"
                class="flex h-6 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#8ADBC0] transition-colors hover:bg-[#0B4A32] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
                @click="expanded.status = !expanded.status"
              >
                <ChevronRight
                  class="h-3.5 w-3.5 transition-transform duration-150"
                  :class="expanded.status ? 'rotate-90' : ''"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div v-if="expanded.status" class="space-y-1.5 border-t border-[#147A4F]/55 px-3.5 py-2">
            <label
              v-for="item in statusOptions"
              :key="item.key"
              class="flex cursor-pointer items-center justify-between text-[11.5px] text-[#D4F5E8] hover:text-white"
            >
              <span class="flex items-center gap-2">
                <input
                  type="checkbox"
                  :checked="selectedStatuses.includes(item.key)"
                  class="s4-checkbox"
                  @change="$emit('toggle-status', item.key)"
                />
                <span class="inline-block h-[2.5px] w-3.5 rounded-full" :style="{ backgroundColor: item.color }" />
                <span>{{ item.label }}</span>
              </span>
              <span class="text-[11px] text-[#8ACFB6] tabular-nums">{{ statusCounts[item.key] || 0 }}</span>
            </label>
          </div>
        </div>

        <!-- 2. 质量巡查告警 -->
        <div class="s4-ctrl-row">
          <div class="flex min-h-[40px] items-center justify-between gap-2 px-3.5">
            <span class="shrink-0 whitespace-nowrap text-[12.5px] text-[#E6FFF5]">质量巡查告警</span>
            <label class="inline-flex cursor-pointer items-center gap-1.5 pr-4 text-[11.5px] transition-colors">
              <input
                type="checkbox"
                data-testid="s4-quality-alert"
                :checked="showQualityAlerts"
                class="s4-checkbox"
                @change="$emit('update:showQualityAlerts', $event.target.checked)"
              />
              <span
                class="whitespace-nowrap"
                :class="showQualityAlerts ? 'text-[#22E8A8]' : 'text-[#D2F2E5]'"
              >
                点击展示质量巡查告警
              </span>
            </label>
          </div>
        </div>

        <!-- 3. 预警信息 -->
        <div class="s4-ctrl-row">
          <div class="flex min-h-[40px] items-center justify-between gap-2 px-3.5">
            <span class="shrink-0 whitespace-nowrap text-[12.5px] text-[#E6FFF5]">预警信息</span>
            <div class="flex min-w-0 items-center gap-1.5">
              <label class="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] transition-colors">
                <input
                  type="checkbox"
                  data-testid="s4-warnings-all"
                  :checked="allWarningsChecked"
                  :indeterminate.prop="someWarningsChecked"
                  class="s4-checkbox"
                  @change="$emit('toggle-all-warnings')"
                />
                <span
                  class="whitespace-nowrap"
                  :class="selectedWarnings.length > 0 ? 'text-[#22E8A8]' : 'text-[#D2F2E5]'"
                >
                  点击展示全部图层
                </span>
              </label>
              <button
                type="button"
                data-testid="s4-expand-warnings"
                :aria-expanded="expanded.warnings"
                aria-label="展开或收起预警信息分类"
                class="flex h-6 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#8ADBC0] transition-colors hover:bg-[#0B4A32] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
                @click="expanded.warnings = !expanded.warnings"
              >
                <ChevronRight
                  class="h-3.5 w-3.5 transition-transform duration-150"
                  :class="expanded.warnings ? 'rotate-90' : ''"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div
            v-if="expanded.warnings"
            data-testid="s4-warnings-panel"
            class="divide-y divide-[#126845]/50 border-t border-[#147A4F]/55 px-3 py-1.5"
          >
            <div v-for="w in warningTypes" :key="w.key" class="py-1.5" :data-testid="`s4-warn-group-${w.key}`">
              <div class="flex items-center justify-between gap-1.5">
                <label class="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[#E6FFF5] hover:text-white">
                  <input
                    type="checkbox"
                    :data-testid="`s4-warn-check-${w.key}`"
                    :checked="selectedWarnings.includes(w.key)"
                    class="s4-checkbox"
                    @change="$emit('toggle-warning', w.key)"
                  />
                  <span
                    class="inline-block h-[2.5px] w-3 shrink-0 rounded-full"
                    :style="{ backgroundColor: w.color }"
                    aria-hidden="true"
                  />
                  <span class="font-medium">{{ w.label }}</span>
                </label>

                <button
                  type="button"
                  :data-testid="`s4-warn-toggle-${w.key}`"
                  :aria-expanded="expandedWarnGroups[w.key]"
                  :aria-label="`展开或收起${w.label}预警工程列表`"
                  class="inline-flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 text-[11px] text-[#9ADBC4] tabular-nums transition-colors hover:bg-[#0B4A32] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
                  @click="expandedWarnGroups[w.key] = !expandedWarnGroups[w.key]"
                >
                  <span :class="(warningGroups[w.key]?.length || 0) > 0 ? 'font-medium text-[#F4FFFA]' : 'text-[#76B09C]'">
                    {{ warningGroups[w.key]?.length || 0 }}
                  </span>
                  <ChevronRight
                    class="h-3 w-3 transition-transform duration-150"
                    :class="expandedWarnGroups[w.key] ? 'rotate-90' : ''"
                    aria-hidden="true"
                  />
                </button>
              </div>

              <p class="mt-0.5 pl-[22px] text-[10.5px] leading-snug text-[#7EC1AA]">
                {{ w.ruleHint }}
              </p>

              <div v-if="expandedWarnGroups[w.key]" class="mt-1.5 space-y-1 pl-3">
                <p
                  v-if="!(warningGroups[w.key] && warningGroups[w.key].length)"
                  class="py-1 pl-2.5 text-[11px] text-[#70AC98]"
                >
                  暂无符合条件工程
                </p>
                <button
                  v-for="item in warningGroups[w.key] || []"
                  :key="item.id"
                  type="button"
                  :data-testid="`s4-warn-item-${item.id}`"
                  class="block w-full cursor-pointer rounded-[4px] border border-transparent px-2 py-1.5 text-left transition-colors hover:border-[#1E8E61]/65 hover:bg-[#073B28]/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
                  :class="activeWarningId === item.id ? 'border-[#2CE89B]/65 bg-[#094730]/80' : 'bg-[#022016]/75'"
                  :title="`${item.featureName}：${item.summary}`"
                  @click="$emit('select-warning-item', item)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="min-w-0 truncate text-[11.5px] font-medium text-[#ECFFF8]">
                      {{ item.featureName }}
                    </span>
                    <span
                      class="shrink-0 whitespace-nowrap text-[10.5px] font-medium"
                      :class="item.hasUnrectified ? 'text-[#FDA4AF]' : 'text-[#FCD34D]'"
                    >
                      {{ item.statusLabel }}
                    </span>
                  </div>
                  <div class="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-[#8ACFB6] tabular-nums">
                    <span class="min-w-0 truncate">{{ item.triggerText }}</span>
                    <span class="shrink-0">{{ item.latestDate }}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. 农田建设规划区 -->
        <div class="s4-ctrl-row">
          <button
            type="button"
            data-testid="s4-expand-planning"
            :aria-expanded="expanded.planning"
            class="flex min-h-[40px] w-full cursor-pointer items-center justify-between px-3.5 text-left transition-colors hover:bg-[#083B28]/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
            @click="expanded.planning = !expanded.planning"
          >
            <span class="text-[12.5px] text-[#E6FFF5]">农田建设规划区</span>
            <ChevronRight
              class="h-3.5 w-3.5 text-[#8ADBC0] transition-transform duration-150"
              :class="expanded.planning ? 'rotate-90' : ''"
              aria-hidden="true"
            />
          </button>

          <div v-if="expanded.planning" class="border-t border-[#147A4F]/55 px-3.5 py-2">
            <label class="flex cursor-pointer items-center justify-between text-[11.5px] text-[#D4F5E8] hover:text-white">
              <span class="flex items-center gap-2">
                <input
                  type="checkbox"
                  data-testid="s4-planning-toggle"
                  :checked="showPlanningZone"
                  class="s4-checkbox"
                  @change="$emit('update:showPlanningZone', $event.target.checked)"
                />
                <span>展示规划片区边界与地块</span>
              </span>
              <span class="inline-block h-[2.5px] w-3.5 rounded-full bg-[#5CF28D]" />
            </label>
          </div>
        </div>

        <!-- 5. 工程名称 -->
        <div class="s4-ctrl-row">
          <div class="flex min-h-[40px] items-center justify-between gap-2 px-3.5">
            <span class="shrink-0 whitespace-nowrap text-[12.5px] text-[#E6FFF5]">工程名称</span>
            <label class="inline-flex cursor-pointer items-center gap-1.5 pr-4 text-[11.5px] transition-colors">
              <input
                type="checkbox"
                data-testid="s4-show-labels"
                :checked="showFeatureNames"
                class="s4-checkbox"
                @change="$emit('update:showFeatureNames', $event.target.checked)"
              />
              <span
                class="whitespace-nowrap"
                :class="showFeatureNames ? 'text-[#22E8A8]' : 'text-[#D2F2E5]'"
              >
                点击展示工程名称
              </span>
            </label>
          </div>
        </div>

        <!-- 6. 工程类别 -->
        <div class="s4-ctrl-row">
          <div class="relative flex min-h-[40px] items-center gap-3 px-3.5">
            <label for="s4-category-select" class="shrink-0 whitespace-nowrap text-[12.5px] text-[#E6FFF5]">工程类别</label>
            <select
              id="s4-category-select"
              data-testid="s4-category-select"
              :value="selectedCategory"
              class="h-[36px] min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pl-3 pr-6 text-[12px] text-[#E8FFF6] focus:outline-none"
              @change="$emit('update:selectedCategory', $event.target.value)"
            >
              <option value="ALL" class="bg-[#032319] text-[#F0FFF9]">全部</option>
              <option v-for="cat in categories" :key="cat" :value="cat" class="bg-[#032319] text-[#F0FFF9]">
                {{ cat }}
              </option>
            </select>
            <ChevronDown
              class="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8ADBC0]"
              aria-hidden="true"
            />
          </div>
        </div>

        <!-- 7. 管理人员 -->
        <div class="s4-ctrl-row">
          <button
            type="button"
            data-testid="s4-expand-managers"
            :aria-expanded="expanded.managers"
            class="flex min-h-[40px] w-full cursor-pointer items-center justify-between px-3.5 text-left transition-colors hover:bg-[#083B28]/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
            @click="expanded.managers = !expanded.managers"
          >
            <span class="text-[12.5px] text-[#E6FFF5]">管理人员</span>
            <ChevronRight
              class="h-3.5 w-3.5 text-[#8ADBC0] transition-transform duration-150"
              :class="expanded.managers ? 'rotate-90' : ''"
              aria-hidden="true"
            />
          </button>

          <div v-if="expanded.managers" class="space-y-1.5 border-t border-[#147A4F]/55 px-3.5 py-2">
            <p v-if="!managers.length" class="text-[11px] text-[#84C4AE]">当前标段暂无管理人员</p>
            <label
              v-for="m in managers"
              :key="m.id"
              class="flex cursor-pointer items-center justify-between gap-2 text-[11.5px] text-[#D6F5E9] hover:text-white"
            >
              <span class="flex min-w-0 items-center gap-2">
                <input
                  type="checkbox"
                  :checked="activeManagerTrackIds.includes(m.id)"
                  class="s4-checkbox"
                  @change="$emit('toggle-manager-track', m.id)"
                />
                <span class="truncate">{{ m.name }}</span>
                <span class="truncate text-[10.5px] text-[#84C4AE]">· {{ m.role }}</span>
              </span>
              <span class="shrink-0 text-[10.5px]" :class="m.online ? 'text-[#2CE8A4]' : 'text-[#7AA89A]'">
                {{ m.online ? '在线' : '离线' }}
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed, reactive } from 'vue';
import { ChevronDown, ChevronRight } from 'lucide-vue-next';
import {
  getStatusMasterState,
  getWarningMasterState,
  STATUS_CONFIG,
  STATUS_KEYS,
  WARNING_TYPES,
} from '../screen4Logic.js';

const props = defineProps({
  selectedStatuses: { type: Array, default: () => [...STATUS_KEYS] },
  statusCounts: { type: Object, default: () => ({}) },
  showQualityAlerts: { type: Boolean, default: false },
  selectedWarnings: { type: Array, default: () => [] },
  warningGroups: {
    type: Object,
    default: () => ({ self_check: [], parallel_check: [], quality_inspection: [] }),
  },
  activeWarningId: { type: String, default: '' },
  showPlanningZone: { type: Boolean, default: true },
  showFeatureNames: { type: Boolean, default: false },
  categories: { type: Array, default: () => [] },
  selectedCategory: { type: String, default: 'ALL' },
  managers: { type: Array, default: () => [] },
  activeManagerTrackIds: { type: Array, default: () => [] },
});

defineEmits([
  'toggle-all-statuses',
  'toggle-status',
  'update:showQualityAlerts',
  'toggle-all-warnings',
  'toggle-warning',
  'select-warning-item',
  'update:showPlanningZone',
  'update:showFeatureNames',
  'update:selectedCategory',
  'toggle-manager-track',
]);

const expanded = reactive({
  status: false,
  warnings: false,
  planning: false,
  managers: false,
});

const expandedWarnGroups = reactive({
  self_check: true,
  parallel_check: true,
  quality_inspection: true,
});

const statusOptions = STATUS_KEYS.map((k) => STATUS_CONFIG[k]);
const warningTypes = WARNING_TYPES;

const statusMaster = computed(() => getStatusMasterState(props.selectedStatuses));
const warningMaster = computed(() => getWarningMasterState(props.selectedWarnings));
const allWarningsChecked = computed(() => warningMaster.value.checked);
const someWarningsChecked = computed(() => warningMaster.value.indeterminate);
</script>
