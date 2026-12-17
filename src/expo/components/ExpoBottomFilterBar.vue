<template>
  <footer
    aria-label="五级联动筛选栏"
    class="pointer-events-none relative z-[900] flex aspect-[2423/130] min-h-[58px] w-full shrink-0 select-none items-end text-xs text-[#E6FAF5] xl:-mt-[2.6vw]"
  >
    <!-- 底部深色渐变衬底，保证五级下拉在影像底图上清晰可读 -->
    <div
      class="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[50px] bg-gradient-to-t from-[#020d0b]/96 via-[#031613]/90 to-[#031613]/15"
      aria-hidden="true"
    />

    <!-- 复用一屏底部发光边框切图（锁定 2423:130 原比例） -->
    <img
      src="/assets/aistudio/__1623_2x_b28300bc.png"
      alt=""
      class="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill opacity-95"
    />

    <!-- 柔和中央暗色遮罩，避免底部居中高亮光晕降低“项目区”等标签可读性 -->
    <div
      class="pointer-events-none absolute inset-x-[24%] bottom-[4px] z-[15] h-[36px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(2,14,12,0.82)_0%,rgba(2,14,12,0.48)_55%,transparent_88%)]"
      aria-hidden="true"
    />

    <!-- 五级联动筛选控件 + 定位长春 / 复位视野 -->
    <div class="pointer-events-auto relative z-20 flex h-[46px] w-full items-center gap-2 px-3.5 pb-1.5">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <!-- 1. 年度 -->
        <div class="flex w-[108px] shrink-0 items-center gap-1.5">
          <label for="expo-filter-year" class="shrink-0 text-[11px] font-medium text-[#C8F5EC] [text-shadow:0_1px_3px_rgba(1,10,9,0.98)]">年度</label>
          <div
            class="relative min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____2x_07184547.png')"
          >
            <select
              id="expo-filter-year"
              :value="year || ''"
              class="h-[28px] w-full cursor-pointer appearance-none bg-[#041D1B]/72 pl-2 pr-5 text-[11.5px] font-medium text-[#ECFFF9] tabular-nums focus:outline-none"
              @change="$emit('change-year', $event.target.value)"
            >
              <option v-for="y in options.years" :key="y" :value="y" class="bg-[#041A18] text-[#E6FAF5]">
                {{ y }}年
              </option>
            </select>
            <ChevronDown class="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
          </div>
        </div>

        <!-- 2. 项目类型 -->
        <div class="flex w-[176px] shrink-0 items-center gap-1.5 2xl:w-[216px]">
          <label for="expo-filter-type" class="shrink-0 text-[11px] font-medium text-[#C8F5EC] [text-shadow:0_1px_3px_rgba(1,10,9,0.98)]">类型</label>
          <div
            class="relative min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____2x_07184547.png')"
          >
            <select
              id="expo-filter-type"
              :value="projectTypeCode || ''"
              class="h-[28px] w-full cursor-pointer appearance-none truncate bg-[#041D1B]/72 pl-2 pr-6 text-[11.5px] font-medium text-[#ECFFF9] focus:outline-none"
              @change="$emit('change-type', $event.target.value)"
            >
              <option v-for="t in options.projectTypes" :key="t.code" :value="t.code" class="bg-[#041A18] text-[#E6FAF5]">
                {{ t.name }}
              </option>
            </select>
            <ChevronDown class="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
          </div>
        </div>

        <!-- 3. 项目 -->
        <div class="flex min-w-0 flex-[1.4] items-center gap-1.5">
          <label for="expo-filter-project" class="shrink-0 text-[11px] font-medium text-[#C8F5EC] [text-shadow:0_1px_3px_rgba(1,10,9,0.98)]">项目</label>
          <div
            class="relative min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____2x_07184547.png')"
          >
            <select
              id="expo-filter-project"
              :value="projectId || ''"
              :disabled="options.projects.length === 0"
              class="h-[28px] w-full cursor-pointer appearance-none truncate bg-[#041D1B]/72 pl-2 pr-6 text-[11.5px] font-medium text-[#ECFFF9] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              @change="$emit('change-project', $event.target.value)"
            >
              <option v-if="options.projects.length === 0" value="" class="bg-[#041A18] text-[#9AC8BF]">暂无项目</option>
              <option v-for="p in options.projects" :key="p.id" :value="p.id" class="bg-[#041A18] text-[#E6FAF5]">
                {{ p.name }}
              </option>
            </select>
            <ChevronDown class="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
          </div>
        </div>

        <!-- 4. 项目区 -->
        <div class="flex min-w-0 flex-1 items-center gap-1.5">
          <label for="expo-filter-area" class="shrink-0 text-[11px] font-medium text-[#C8F5EC] [text-shadow:0_1px_3px_rgba(1,10,9,0.98)]">项目区</label>
          <div
            class="relative min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____2x_07184547.png')"
          >
            <select
              id="expo-filter-area"
              :value="areaId || ''"
              :disabled="options.areas.length === 0"
              class="h-[28px] w-full cursor-pointer appearance-none truncate bg-[#041D1B]/72 pl-2 pr-6 text-[11.5px] font-medium text-[#ECFFF9] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              @change="$emit('change-area', $event.target.value)"
            >
              <option v-if="options.areas.length === 0" value="" class="bg-[#041A18] text-[#9AC8BF]">暂无项目区</option>
              <option v-for="a in options.areas" :key="a.id" :value="a.id" class="bg-[#041A18] text-[#E6FAF5]">
                {{ a.name }}
              </option>
            </select>
            <ChevronDown class="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
          </div>
        </div>

        <!-- 5. 标段 -->
        <div class="flex min-w-0 flex-[1.05] items-center gap-1.5">
          <label for="expo-filter-block" class="shrink-0 text-[11px] font-medium text-[#C8F5EC] [text-shadow:0_1px_3px_rgba(1,10,9,0.98)]">标段</label>
          <div
            class="relative min-w-0 flex-1 overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____2x_07184547.png')"
          >
            <select
              id="expo-filter-block"
              :value="blockId || ''"
              :disabled="options.blocks.length === 0"
              class="h-[28px] w-full cursor-pointer appearance-none truncate bg-[#041D1B]/72 pl-2 pr-6 text-[11.5px] font-medium text-[#ECFFF9] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              @change="$emit('change-block', $event.target.value)"
            >
              <option v-if="options.blocks.length === 0" value="" class="bg-[#041A18] text-[#9AC8BF]">暂无标段</option>
              <option v-for="b in options.blocks" :key="b.id" :value="b.id" class="bg-[#041A18] text-[#E6FAF5]">
                {{ b.name }}
              </option>
            </select>
            <ChevronDown class="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#58F5D6]" aria-hidden="true" />
          </div>
        </div>
      </div>

      <button
        type="button"
        data-testid="focus-changchun-btn"
        class="sci-action-btn inline-flex h-[28px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[2px] px-2.5 text-[11.5px] font-medium transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
        @click="$emit('focus-city')"
      >
        <MapPin class="h-3 w-3 text-[#58F5D6]" aria-hidden="true" />
        定位长春
      </button>

      <button
        type="button"
        class="sci-action-btn inline-flex h-[28px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[2px] px-2.5 text-[11.5px] font-medium transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
        @click="$emit('reset-view')"
      >
        <Crosshair class="h-3 w-3 text-[#58F5D6]" aria-hidden="true" />
        复位视野
      </button>
    </div>
  </footer>
</template>

<script setup>
import { ChevronDown, Crosshair, MapPin } from 'lucide-vue-next';

defineProps({
  year: { type: String, default: null },
  projectTypeCode: { type: String, default: null },
  projectId: { type: String, default: null },
  areaId: { type: String, default: null },
  blockId: { type: String, default: null },
  options: {
    type: Object,
    default: () => ({
      years: [],
      projectTypes: [],
      projects: [],
      areas: [],
      blocks: [],
    }),
  },
});

defineEmits([
  'change-year',
  'change-type',
  'change-project',
  'change-area',
  'change-block',
  'focus-city',
  'reset-view',
]);
</script>
