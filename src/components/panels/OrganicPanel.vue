<script setup>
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

function formatNum(val) {
  return Number(val ?? 0).toLocaleString('zh-CN');
}
</script>

<template>
  <PanelShell
    title="有机肥管理"
    subtitle="项目维度 · 有机肥标段统计"
    test-id="panel-organic"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <span class="text-[10.5px] font-mono-num text-[#66E5FF] whitespace-nowrap shrink-0">
        {{ stats.organicSectionCount }}标段({{ stats.completionRate }}%)
      </span>
    </template>

    <div class="flex-1 min-h-0 flex gap-2 pt-0.5 overflow-hidden">
      <!-- 左侧 3 个斜切发光统计卡片（切图还原） -->
      <div class="w-[106px] shrink-0 flex flex-col justify-between gap-1 py-0.5">
        <div
          class="relative flex-1 min-h-[38px] px-2.5 flex flex-col justify-center bg-[length:100%_100%] bg-no-repeat"
          style="background-image: url('/assets/aistudio/__1656_2x_90c242a9.png')"
        >
          <div class="leading-tight truncate">
            <span class="font-num text-[14px] text-white">{{ formatNum(stats.totalDesignMu) }}</span>
            <span class="text-[9.5px] text-[#75FFE3] ml-0.5">亩</span>
          </div>
          <div class="text-[9.5px] text-[#9EDAD0] leading-tight">设计工作量</div>
        </div>

        <div
          class="relative flex-1 min-h-[38px] px-2.5 flex flex-col justify-center bg-[length:100%_100%] bg-no-repeat"
          style="background-image: url('/assets/aistudio/__1656_2x_1__4943a817.png')"
        >
          <div class="leading-tight truncate">
            <span class="font-num text-[14px] text-white">{{ formatNum(stats.totalSpreadTons) }}</span>
            <span class="text-[9.5px] text-[#75CEFF] ml-0.5">吨</span>
          </div>
          <div class="text-[9.5px] text-[#9EDAD0] leading-tight">播撒工作量</div>
        </div>

        <div
          class="relative flex-1 min-h-[38px] px-2.5 flex flex-col justify-center bg-[length:100%_100%] bg-no-repeat"
          style="background-image: url('/assets/aistudio/__1656_2x_2__4dac70df.png')"
        >
          <div class="leading-tight truncate">
            <span class="font-num text-[14px] text-white">{{ formatNum(stats.totalStockedTons) }}</span>
            <span class="text-[9.5px] text-[#FFA6E6] ml-0.5">吨</span>
          </div>
          <div class="text-[9.5px] text-[#9EDAD0] leading-tight">入库数量</div>
        </div>
      </div>

      <!-- 右侧项目明细表 -->
      <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
        <div
          v-if="stats.byProject.length === 0"
          class="flex-1 flex items-center justify-center text-xs text-[#7DB3A8] text-center"
        >
          当前条件下暂无「有机肥标段」工程
        </div>

        <template v-else>
          <div
            class="grid grid-cols-[1fr_44px_42px_42px_32px] gap-1 px-2 py-1 text-[9.5px] font-medium text-[#84E8D5] shrink-0 bg-[length:100%_100%] bg-no-repeat"
            style="background-image: url('/assets/aistudio/____7f9274c2.png')"
          >
            <span>项目名称</span>
            <span class="text-right">设计(亩)</span>
            <span class="text-right">播撒(吨)</span>
            <span class="text-right">入库(吨)</span>
            <span class="text-right">进度</span>
          </div>

          <div class="flex-1 min-h-0 overflow-y-auto panel-scroll pr-1">
            <button
              v-for="(item, idx) in stats.byProject"
              :key="item.projectId"
              type="button"
              :class="[
                'w-full text-left grid grid-cols-[1fr_44px_42px_42px_32px] gap-1 items-center px-2 py-1 text-[10px] hover:bg-[#0B3630]/85 transition-colors cursor-pointer group',
                idx % 2 === 1 ? 'bg-[#092825]/65' : 'bg-transparent',
              ]"
              :title="item.projectName"
              @click="emit('select-project-id', item.projectId)"
            >
              <span class="text-[#DDFCF5] group-hover:text-[#5FFCE0] truncate">
                {{ item.projectName }}
              </span>
              <span class="text-right font-mono-num text-[#BBEAE0] tabular-nums">
                {{ formatNum(item.designMu) }}
              </span>
              <span class="text-right font-mono-num text-[#BBEAE0] tabular-nums">
                {{ formatNum(item.spreadTons) }}
              </span>
              <span class="text-right font-mono-num text-[#77D8FF] tabular-nums">
                {{ formatNum(item.stockedTons) }}
              </span>
              <span class="text-right font-mono-num font-semibold text-[#45FAD7] tabular-nums">
                {{ item.rate }}%
              </span>
            </button>
          </div>
        </template>
      </div>
    </div>
  </PanelShell>
</template>
