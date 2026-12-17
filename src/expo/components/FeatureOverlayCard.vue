<template>
  <section
    v-if="feature"
    data-testid="feature-overlay-card"
    role="dialog"
    :aria-label="`工程详情：${feature.name}`"
    class="sci-card absolute z-[920] flex max-h-[438px] w-[364px] flex-col overflow-hidden rounded-[6px] text-[#E6FAF5]"
    :style="{ left: `${position.left}px`, top: `${position.top}px` }"
  >
    <!-- Header (F23) -->
    <div class="border-b border-[#1A6256]/70 px-2.5 pb-2 pt-2">
      <div class="flex items-center justify-between gap-2">
        <div class="sci-header-bar flex h-[26px] min-w-0 flex-1 items-center gap-2 pl-6 pr-2">
          <span
            class="inline-block h-2 w-2 shrink-0 rounded-full"
            :class="statusMeta.dotClass"
          />
          <h3 class="truncate text-[13px] font-bold tracking-wide text-[#F0FFFC]" :title="feature.name">
            {{ feature.name }}
          </h3>
        </div>
        <button
          type="button"
          aria-label="关闭工程浮层"
          class="shrink-0 cursor-pointer rounded p-1 text-[#7CCFC0] transition hover:bg-[#0B3530] hover:text-white focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
          @click="$emit('close')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
      <p class="mt-1 truncate px-1 text-[11px] text-[#84BDB3] tabular-nums">
        {{ feature.category }} · {{ statusMeta.label }} ·
        {{ feature.typeCodeUnion || '编码待补全' }}
      </p>
    </div>

    <!-- 3 Tabs -->
    <div class="grid grid-cols-3 border-b border-[#1A6256]/65 bg-[#031513]/75 px-2" role="tablist" aria-label="工程信息页签">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.key"
        class="relative cursor-pointer py-2 text-xs font-medium transition focus:outline-none"
        :class="
          activeTab === tab.key
            ? 'text-[#5FFCE0]'
            : 'text-[#8EC6BC] hover:text-[#E8FFFA]'
        "
        @click="$emit('update:activeTab', tab.key)"
      >
        {{ tab.label }}
        <span
          v-if="tab.count > 0"
          class="ml-1 text-[10px] tabular-nums"
          :class="tab.alert ? 'text-rose-400' : 'text-[#84BDB3]'"
        >
          ({{ tab.count }})
        </span>
        <span
          v-if="activeTab === tab.key"
          class="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#39F8D3] shadow-[0_0_8px_rgba(57,248,211,0.7)]"
        />
      </button>
    </div>

    <!-- Tab Body -->
    <div class="panel-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
      <!-- 1. 工序进度 (F24-F26) -->
      <div v-if="activeTab === 'progress'" class="space-y-3">
        <div>
          <div class="flex items-baseline justify-between text-xs">
            <span class="text-emerald-200/75">形象进度（进度条上限 100%）</span>
            <div class="flex items-baseline gap-1.5">
              <span
                class="font-num text-lg leading-none"
                :class="progressInfo.isOver ? 'text-amber-300' : 'text-emerald-300'"
                data-testid="feature-raw-progress"
              >
                {{ progressInfo.displayText }}
              </span>
              <span v-if="progressInfo.isOver" class="text-[11px] text-amber-300">超设计量</span>
            </div>
          </div>
          <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-emerald-950/90">
            <div
              data-testid="feature-progress-bar"
              class="h-full rounded-full transition-all duration-300"
              :class="progressInfo.isOver ? 'bg-amber-400' : 'bg-emerald-400'"
              :style="{ width: `${progressInfo.barPercent}%` }"
            />
          </div>
          <div class="mt-1.5 flex items-center justify-between text-[11px] text-emerald-100/65 tabular-nums">
            <span>设计量：{{ feature.designQty || '—' }}</span>
            <span>已完成：{{ feature.completedQty || '—' }}</span>
          </div>
        </div>

        <div v-if="processes.length === 0" class="py-6 text-center text-xs text-emerald-200/55">
          暂无工序节点填报记录
        </div>

        <ol v-else class="relative space-y-3 border-l border-emerald-500/25 pl-4">
          <li v-for="step in processes" :key="step.id" class="relative">
            <span
              class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#051814]"
              :class="processDotClass(step.status)"
            />
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-medium text-emerald-50">{{ step.name }}</span>
              <span class="shrink-0 text-[11px]" :class="processLabelClass(step.status)">
                {{ processStatusLabel(step.status) }}
              </span>
            </div>
            <p v-if="step.timestamp" class="mt-0.5 text-[11px] text-emerald-200/60 tabular-nums">
              {{ step.timestamp }}
              <span v-if="step.operator"> · {{ step.operator }}</span>
            </p>
            <p v-if="step.note" class="mt-1 text-[11px] leading-relaxed text-emerald-100/75">
              {{ step.note }}
            </p>
            <div v-if="step.status === 'uploaded'" class="mt-1.5">
              <div v-if="step.photos?.length" class="flex flex-wrap gap-1.5">
                <button
                  v-for="(photo, idx) in step.photos"
                  :key="idx"
                  type="button"
                  :aria-label="`查看大图：${photo.caption}`"
                  class="group relative h-12 w-16 overflow-hidden rounded border border-emerald-400/30 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  @click="$emit('preview-image', { src: resolveExpoMedia(photo.key), caption: photo.caption })"
                >
                  <img
                    :src="resolveExpoMedia(photo.key)"
                    :alt="photo.caption"
                    class="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                  />
                </button>
              </div>
              <p v-else class="text-[11px] text-emerald-200/45">该工序暂无现场照片</p>
            </div>
          </li>
        </ol>
      </div>

      <!-- 2. 质量巡查 (F27) -->
      <div v-else-if="activeTab === 'quality'" class="space-y-2">
        <div v-if="inspections.length === 0" class="py-8 text-center text-xs text-emerald-200/55">
          暂无质量巡查记录
        </div>
        <button
          v-for="item in inspections"
          :key="item.id"
          type="button"
          class="flex w-full flex-col gap-1 rounded border border-emerald-500/20 bg-emerald-950/35 px-3 py-2 text-left transition hover:border-emerald-400/50 hover:bg-emerald-900/30 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          @click="$emit('open-inspection', item)"
        >
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-medium text-emerald-50 tabular-nums">
              {{ item.date }} · {{ item.inspector }}
            </span>
            <span
              class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
              :class="
                item.qualified
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              "
            >
              {{ item.qualified ? '合格' : '不合格' }}
            </span>
          </div>
          <p class="line-clamp-2 text-[11px] leading-relaxed text-emerald-100/75">
            {{ item.summary }}
          </p>
          <div class="flex items-center justify-between text-[11px] text-emerald-200/55 tabular-nums">
            <span>巡查时进度：{{ item.progressAtCheck }}%</span>
            <span class="text-emerald-300/80">查看详情 →</span>
          </div>
        </button>
      </div>

      <!-- 3. 投资进度 (F29) -->
      <div v-else class="space-y-3">
        <div class="grid grid-cols-1 gap-2.5">
          <div class="rounded border border-emerald-500/20 bg-emerald-950/35 px-3 py-2.5">
            <div class="text-[11px] text-emerald-200/70">实际完成投资额（单位：元）</div>
            <div
              data-testid="feature-actual-investment"
              class="font-num mt-1 text-2xl leading-tight text-emerald-300"
            >
              {{ formatYuan(feature.actualInvestmentYuan) }}
            </div>
          </div>
          <div class="flex items-center justify-between border-b border-emerald-500/15 pb-2 text-xs">
            <span class="text-emerald-200/70">计划投资额</span>
            <span class="font-medium text-emerald-50 tabular-nums">
              {{ formatYuan(feature.plannedInvestmentYuan) }}
            </span>
          </div>
          <div class="flex items-center justify-between border-b border-emerald-500/15 pb-2 text-xs">
            <span class="text-emerald-200/70">投资执行率</span>
            <span class="font-medium text-emerald-50 tabular-nums">
              {{ investmentRate.displayText }}
            </span>
          </div>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-emerald-950/90">
          <div
            class="h-full rounded-full bg-cyan-400 transition-all duration-300"
            :style="{ width: `${investmentRate.barPercent}%` }"
          />
        </div>
        <p class="text-[11px] text-emerald-200/55">
          资金统计口径为标段分项工程累计计量金额，未填报或未发生计量时显示为“—”。
        </p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { capProgressPercent, formatYuan, STATUS_META } from '../expoLogic.js';
import { resolveExpoMedia } from '../data/expoMedia.js';

const props = defineProps({
  feature: { type: Object, default: null },
  activeTab: { type: String, default: 'progress' },
  position: { type: Object, default: () => ({ left: 320, top: 120 }) },
});

defineEmits(['close', 'update:activeTab', 'open-inspection', 'preview-image']);

const statusMeta = computed(
  () => STATUS_META[props.feature?.status] || STATUS_META.not_started
);
const processes = computed(() => props.feature?.processes || []);
const inspections = computed(() => props.feature?.inspections || []);
const progressInfo = computed(() => capProgressPercent(props.feature?.progressPercent));

const investmentRate = computed(() => {
  const actual = props.feature?.actualInvestmentYuan;
  const planned = props.feature?.plannedInvestmentYuan;
  if (actual === null || actual === undefined || !planned) {
    return capProgressPercent(null);
  }
  return capProgressPercent((Number(actual) / Number(planned)) * 100);
});

const tabs = computed(() => [
  { key: 'progress', label: '工序进度', count: processes.value.length, alert: false },
  {
    key: 'quality',
    label: '质量巡查',
    count: inspections.value.length,
    alert: inspections.value.some((i) => !i.qualified),
  },
  { key: 'investment', label: '投资进度', count: 0, alert: false },
]);

function processStatusLabel(status) {
  if (status === 'uploaded') return '已上传';
  if (status === 'overdue') return '超期未传';
  return '待施工';
}

function processLabelClass(status) {
  if (status === 'uploaded') return 'text-emerald-300';
  if (status === 'overdue') return 'text-orange-300';
  return 'text-slate-400';
}

function processDotClass(status) {
  if (status === 'uploaded') return 'bg-emerald-400';
  if (status === 'overdue') return 'bg-orange-400';
  return 'bg-slate-500';
}
</script>
