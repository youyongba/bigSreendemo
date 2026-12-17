<template>
  <section
    aria-label="五级联动筛选条件"
    class="s4-filter-bar pointer-events-none relative z-20 flex w-full shrink-0 items-center px-6 pt-1 xl:px-10 xl:pt-1.5 2xl:px-16"
  >
    <div class="pointer-events-auto flex w-full items-center gap-2.5">
      <!-- 左侧立体绿色文件夹折起/展开按钮 -->
      <button
        type="button"
        data-testid="s4-toggle-left-btn"
        :aria-expanded="leftPanelOpen"
        :aria-label="leftPanelOpen ? '收起左侧图层控制面板' : '展开左侧图层控制面板'"
        :title="leftPanelOpen ? '收起左侧控制面板' : '展开左侧控制面板'"
        class="s4-folder-btn group relative flex h-[44px] w-[46px] shrink-0 cursor-pointer items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA] 2xl:h-[48px] 2xl:w-[50px]"
        @click="$emit('toggle-left')"
      >
        <svg viewBox="0 0 56 54" class="h-full w-full drop-shadow-[0_3px_10px_rgba(32,235,112,0.42)]" aria-hidden="true">
          <defs>
            <linearGradient id="s4-folder-front" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#48F782" />
              <stop offset="55%" stop-color="#14BA4F" />
              <stop offset="100%" stop-color="#077A2F" />
            </linearGradient>
            <linearGradient id="s4-folder-back" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#10A142" />
              <stop offset="100%" stop-color="#055C23" />
            </linearGradient>
          </defs>
          <!-- 背面文件夹耳片 -->
          <path d="M6 12 C6 9.5 8 7.5 10.5 7.5 L24 7.5 L28 11.5 L44 11.5 C46.5 11.5 48.5 13.5 48.5 16 L48.5 41 C48.5 43.5 46.5 45.5 44 45.5 L10.5 45.5 C8 45.5 6 43.5 6 41 Z" fill="url(#s4-folder-back)" />
          <!-- 白色夹页 -->
          <polygon points="10,6 47,12 45,25 8,21" fill="#F4FFF7" />
          <polygon points="9,12 48,17 47,26 8,22" fill="#D2FCDF" />
          <!-- 亮绿斜切前盖 -->
          <path d="M6 17.5 C6 15.6 7.6 14.2 9.5 14.5 L47 19.5 C49 19.8 50.5 21.5 50.5 23.5 L50.5 43.5 C50.5 46 48.3 47.9 45.8 47.5 L9.5 42.8 C7.5 42.5 6 40.8 6 38.8 Z" fill="url(#s4-folder-front)" stroke="#9AFFBA" stroke-opacity="0.78" stroke-width="1" />
          <!-- 居中减号/加号 -->
          <rect x="20" y="30" width="16" height="3.6" rx="1.8" fill="#FFFFFF" />
          <rect v-if="!leftPanelOpen" x="26.2" y="23.8" width="3.6" height="16" rx="1.8" fill="#FFFFFF" />
        </svg>
      </button>

      <!-- 5 个带底部凹槽描边与发光短横的翡翠科技下拉框 -->
      <div class="s4-filter-grid grid min-w-0 flex-1 gap-2.5">
        <div
          v-for="field in fields"
          :key="field.id"
          class="s4-select-box relative flex h-[44px] min-w-0 items-center 2xl:h-[50px]"
        >
          <!-- 裁切渐变底板（独立子节点，避免裁掉底部发光短横） -->
          <span class="s4-select-bg pointer-events-none absolute inset-0" aria-hidden="true" />

          <!-- 底部凹槽科技边框 + 居中发光短横 -->
          <svg
            class="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 320 52"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0.8 0.8 L319.2 0.8 L319.2 50.8 L176 50.8 L168 45.2 L112 45.2 L104 50.8 L0.8 50.8 Z"
              fill="none"
              stroke="#2BF096"
              stroke-opacity="0.88"
              stroke-width="1.25"
              vector-effect="non-scaling-stroke"
            />
            <polygon
              points="115,49 165,49 169,52 111,52"
              fill="#7CFFC8"
              fill-opacity="0.96"
            />
          </svg>

          <label
            :for="field.id"
            class="relative z-10 shrink-0 whitespace-nowrap pl-3 text-[12.5px] text-[#ECFFF8] xl:pl-3.5 xl:text-[13px]"
          >
            {{ field.label }}：
          </label>
          <select
            :id="field.id"
            :data-testid="field.testId"
            :value="field.value || ''"
            :title="field.selectedLabel"
            :disabled="field.options.length === 0"
            class="relative z-10 h-full min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pl-1 pr-6 text-[12.5px] font-normal text-[#F7FFFC] tabular-nums focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 xl:pr-7 xl:text-[13px]"
            @change="$emit(field.event, $event.target.value)"
          >
            <option v-if="field.options.length === 0" value="" class="bg-[#032319] text-[#8ECDB3]">暂无数据</option>
            <option
              v-for="opt in field.options"
              :key="opt.value"
              :value="opt.value"
              class="bg-[#032319] text-[#F0FFF9]"
            >
              {{ opt.label }}
            </option>
          </select>
          <ChevronDown
            class="pointer-events-none absolute right-2 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-[#B8F7DF]/85 xl:right-2.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { ChevronDown } from 'lucide-vue-next';

const props = defineProps({
  leftPanelOpen: { type: Boolean, default: true },
  selection: {
    type: Object,
    required: true,
  },
  options: {
    type: Object,
    required: true,
  },
});

defineEmits([
  'toggle-left',
  'change-year',
  'change-type',
  'change-project',
  'change-area',
  'change-block',
]);

const fields = computed(() => {
  const raw = [
    {
      id: 's4-filter-year',
      testId: 's4-filter-year',
      label: '年度',
      value: props.selection.year,
      event: 'change-year',
      options: (props.options.years || []).map((y) => ({ value: String(y), label: String(y) })),
    },
    {
      id: 's4-filter-type',
      testId: 's4-filter-type',
      label: '项目类型',
      value: props.selection.projectType,
      event: 'change-type',
      options: (props.options.projectTypes || []).map((t) => ({ value: t, label: t })),
    },
    {
      id: 's4-filter-project',
      testId: 's4-filter-project',
      label: '项目',
      value: props.selection.projectId,
      event: 'change-project',
      options: (props.options.projects || []).map((p) => ({ value: String(p.id), label: p.name })),
    },
    {
      id: 's4-filter-area',
      testId: 's4-filter-area',
      label: '项目区',
      value: props.selection.areaId,
      event: 'change-area',
      options: (props.options.areas || []).map((a) => ({ value: String(a.id), label: a.name })),
    },
    {
      id: 's4-filter-block',
      testId: 's4-filter-block',
      label: '标段',
      value: props.selection.blockId,
      event: 'change-block',
      options: (props.options.blocks || []).map((b) => ({ value: String(b.id), label: b.name })),
    },
  ];
  return raw.map((f) => ({
    ...f,
    selectedLabel: f.options.find((o) => o.value === String(f.value ?? ''))?.label || '',
  }));
});
</script>
