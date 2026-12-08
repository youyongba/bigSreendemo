<script setup>
import { ref } from 'vue';
import PanelShell from '../PanelShell.vue';

defineProps({
  stats: { type: Object, required: true },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'right' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['select-project-id', 'toggle-collapse']);

// 0: 三柱状立体图标视图（视觉稿默认）, 1: 项目明细列表视图
const activeSlide = ref(0);

function toggleSlide() {
  activeSlide.value = activeSlide.value === 0 ? 1 : 0;
}

function getStatusColor(status) {
  if (status === '已移交管护') return 'text-[#6CC8FF]';
  if (status === '移交办理中') return 'text-[#45FAD7]';
  return 'text-[#FFD166]';
}
</script>

<template>
  <PanelShell
    title="移交管护"
    :subtitle="`项目(${stats.totalProjects}个)`"
    test-id="panel-handover"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <span class="px-2 py-0.5 text-[10px] font-medium sci-action-btn rounded-[2px] whitespace-nowrap shrink-0">
        移交率 {{ stats.handoverRate }}%
      </span>
    </template>

    <div class="flex-1 min-h-0 flex items-center gap-1.5 pt-0.5 overflow-hidden">
      <!-- 左侧翻页箭头 -->
      <button
        type="button"
        aria-label="切换移交管护视图"
        title="切换立体统计 / 项目明细"
        class="h-full max-h-[118px] w-4 flex items-center justify-center shrink-0 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
        @click="toggleSlide"
      >
        <img
          src="/assets/aistudio/__2x_13ad95e9.png"
          alt=""
          class="w-3.5 h-full object-contain select-none"
        />
      </button>

      <!-- 主内容区 -->
      <div class="flex-1 min-w-0 h-full flex items-center justify-center overflow-hidden">
        <!-- 视图0：三枚3D立体图标柱+光效底座（与视觉稿一致） -->
        <div
          v-if="activeSlide === 0"
          class="w-full h-full grid grid-cols-3 gap-2 items-center justify-items-center"
        >
          <button
            type="button"
            class="relative w-[74px] h-[116px] flex flex-col items-center justify-end cursor-pointer group"
            title="点击查看移交项目明细"
            @click="activeSlide = 1"
          >
            <img
              src="/assets/aistudio/___2x_8b712484.png"
              alt=""
              class="absolute inset-0 w-full h-full object-contain pointer-events-none group-hover:brightness-110 transition-all"
            />
            <span class="relative z-10 text-[9.5px] text-[#B8D7EA] mb-[7px]">
              已移交管护
            </span>
            <div class="relative z-10 mb-[5px] leading-none flex items-baseline gap-0.5">
              <span class="font-num text-[15px] text-[#7BD4FF]">{{ stats.handedOverCount }}</span>
              <span class="text-[9.5px] text-[#C6E9FF]">个</span>
            </div>
          </button>

          <button
            type="button"
            class="relative w-[74px] h-[116px] flex flex-col items-center justify-end cursor-pointer group"
            title="点击查看移交项目明细"
            @click="activeSlide = 1"
          >
            <img
              src="/assets/aistudio/___2x_1__6cb8108e.png"
              alt=""
              class="absolute inset-0 w-full h-full object-contain pointer-events-none group-hover:brightness-110 transition-all"
            />
            <span class="relative z-10 text-[9.5px] text-[#ACEAE0] mb-[7px]">
              移交办理中
            </span>
            <div class="relative z-10 mb-[5px] leading-none flex items-baseline gap-0.5">
              <span class="font-num text-[15px] text-[#45FAD7]">{{ stats.inProgressCount }}</span>
              <span class="text-[9.5px] text-[#C3FFF3]">个</span>
            </div>
          </button>

          <button
            type="button"
            class="relative w-[74px] h-[116px] flex flex-col items-center justify-end cursor-pointer group"
            title="点击查看移交项目明细"
            @click="activeSlide = 1"
          >
            <img
              src="/assets/aistudio/___2x_2__f1e2a8da.png"
              alt=""
              class="absolute inset-0 w-full h-full object-contain pointer-events-none group-hover:brightness-110 transition-all"
            />
            <span class="relative z-10 text-[9.5px] text-[#E6D4AD] mb-[7px]">
              待移交
            </span>
            <div class="relative z-10 mb-[5px] leading-none flex items-baseline gap-0.5">
              <span class="font-num text-[15px] text-[#FFD166]">{{ stats.pendingCount }}</span>
              <span class="text-[9.5px] text-[#FFE8B3]">个</span>
            </div>
          </button>
        </div>

        <!-- 视图1：移交项目明细列表（翻页查看并跳转项目档案） -->
        <div
          v-else
          class="w-full h-full flex flex-col gap-1 overflow-y-auto panel-scroll pr-1"
        >
          <div
            v-if="stats.list.length === 0"
            class="flex-1 flex items-center justify-center text-xs text-[#7DB3A8]"
          >
            暂无移交管护项目
          </div>
          <button
            v-for="item in stats.list"
            :key="item.projectId"
            type="button"
            class="w-full text-left flex items-center justify-between gap-2 px-2 py-1 rounded-[3px] bg-[#041715]/80 hover:bg-[#0B3630]/85 border border-[#19574D]/60 text-[10px] transition-colors cursor-pointer shrink-0"
            @click="emit('select-project-id', item.projectId)"
          >
            <div class="min-w-0">
              <div class="text-[#E6FAF5] truncate">{{ item.projectName }}</div>
              <div class="text-[9px] text-[#7DB3A8] truncate">
                {{ item.custodianUnit ? `管护主体：${item.custodianUnit}` : '尚未指定管护主体' }}
              </div>
            </div>
            <span :class="['font-medium shrink-0', getStatusColor(item.status)]">
              {{ item.status }}
            </span>
          </button>
        </div>
      </div>

      <!-- 右侧翻页箭头 -->
      <button
        type="button"
        aria-label="切换移交管护视图"
        title="切换立体统计 / 项目明细"
        class="h-full max-h-[118px] w-4 flex items-center justify-center shrink-0 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
        @click="toggleSlide"
      >
        <img
          src="/assets/aistudio/__2x_783ce331.png"
          alt=""
          class="w-3.5 h-full object-contain select-none"
        />
      </button>
    </div>
  </PanelShell>
</template>
