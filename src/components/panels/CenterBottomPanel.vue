<script setup>
import { ref } from 'vue';
import PanelShell from '../PanelShell.vue';

defineProps({
  investmentStats: { type: Object, required: true },
  safetyStats: { type: Object, required: true },
  overlayCounts: { type: Object, required: true },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['open-disbursement', 'toggle-collapse']);

const activeView = ref('investment'); // 'investment' | 'safety'

function formatWan(val) {
  return Number(val ?? 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}
</script>

<template>
  <PanelShell
    title="投资与资金拨付"
    secondary-title="安全管理与设备在线"
    test-id="panel-center-bottom"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <div class="flex items-center gap-1 shrink-0">
        <button
          type="button"
          data-testid="tab-switch-safety"
          :class="[
            'px-1.5 py-0.5 text-[9.5px] rounded-[2px] border transition-colors whitespace-nowrap cursor-pointer',
            activeView === 'safety'
              ? 'bg-[#0E4A40] border-[#42FAD7] text-[#E6FFF9]'
              : 'bg-[#041B19]/80 border-[#1C5C52] text-[#8AC4B9] hover:text-white',
          ]"
          @click="activeView = activeView === 'investment' ? 'safety' : 'investment'"
        >
          {{ activeView === 'investment' ? '安全管理与设备在线' : '投资与资金拨付' }}
        </button>
        <button
          type="button"
          class="px-1.5 py-0.5 text-[9.5px] font-medium sci-action-btn rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
          @click="emit('open-disbursement')"
        >
          标段材料拨付录入
        </button>
      </div>
    </template>

    <!-- 视图1：投资与资金拨付（默认，匹配视觉稿 2x2 3D绿色圆形图标阵列） -->
    <div
      v-if="activeView === 'investment'"
      data-testid="bottom-card-investment"
      class="flex-1 min-h-0 grid grid-cols-2 gap-x-3 gap-y-2 items-center py-1 px-1"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <img
          src="/assets/aistudio/__1652_2x_1__6a111cd5.png"
          alt=""
          class="w-9 h-9 object-contain shrink-0 select-none"
        />
        <div class="min-w-0">
          <div class="font-num text-[17px] leading-tight text-white truncate">
            {{ formatWan(investmentStats.totalInvestment) }}
          </div>
          <div class="text-[10.5px] text-[#8AC4B9] truncate">项目总投资(万元)</div>
        </div>
      </div>

      <div class="flex items-center gap-2.5 min-w-0">
        <img
          src="/assets/aistudio/__1653_2x_04e6696f.png"
          alt=""
          class="w-9 h-9 object-contain shrink-0 select-none"
        />
        <div class="min-w-0">
          <div class="font-num text-[17px] leading-tight text-white truncate">
            {{ formatWan(investmentStats.totalBidAmount) }}
          </div>
          <div class="text-[10.5px] text-[#8AC4B9] truncate">中标金额(万元)</div>
        </div>
      </div>

      <div class="flex items-center gap-2.5 min-w-0">
        <img
          src="/assets/aistudio/__1654_2x_3dde5cb2.png"
          alt=""
          class="w-9 h-9 object-contain shrink-0 select-none"
        />
        <div class="min-w-0">
          <div class="font-num text-[17px] leading-tight text-white truncate">
            {{ formatWan(investmentStats.totalDisbursed) }}
          </div>
          <div class="text-[10.5px] text-[#8AC4B9] truncate">
            已拨付({{ investmentStats.disbursementRate }}%)
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2.5 min-w-0">
        <img
          src="/assets/aistudio/__1655_2x_42df5c98.png"
          alt=""
          class="w-9 h-9 object-contain shrink-0 select-none"
        />
        <div class="min-w-0">
          <div class="font-num text-[17px] leading-tight text-white truncate">
            {{ formatWan(investmentStats.totalCompletedAmount) }}
          </div>
          <div class="text-[10.5px] text-[#8AC4B9] truncate">
            已完成({{ investmentStats.completionRate }}%)
          </div>
        </div>
      </div>
    </div>

    <!-- 视图2：安全管理与设备在线 -->
    <div
      v-else
      data-testid="bottom-card-safety"
      class="flex-1 min-h-0 flex flex-col justify-center gap-2 py-1"
    >
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="px-2 py-2 rounded-[4px] bg-[#041816] border border-[#1B5C52]/75">
          <div class="text-[10.5px] text-[#8AC4B9]">安全标牌</div>
          <div class="font-num text-[18px] text-[#FFE082] mt-0.5">
            {{ safetyStats.totalSigns }}
            <span class="font-sans text-[10px] text-[#9AC8BF]">块</span>
          </div>
        </div>
        <div class="px-2 py-2 rounded-[4px] bg-[#041816] border border-[#1B5C52]/75">
          <div class="text-[10.5px] text-[#8AC4B9]">安全点位</div>
          <div class="font-num text-[18px] text-white mt-0.5">
            {{ overlayCounts.safetyTotal }}
          </div>
          <div
            v-if="overlayCounts.pendingSafetyCount > 0"
            class="text-[9.5px] text-rose-400"
          >
            待整改 {{ overlayCounts.pendingSafetyCount }}
          </div>
        </div>
        <div class="px-2 py-2 rounded-[4px] bg-[#041816] border border-[#1B5C52]/75">
          <div class="text-[10.5px] text-[#8AC4B9]">记录仪在线</div>
          <div class="font-num text-[18px] text-[#3EF8C6] mt-0.5">
            {{ overlayCounts.onlineRecorderCount }}/{{ overlayCounts.recorderTotal }}
          </div>
        </div>
      </div>
      <div class="text-[10.5px] text-[#7DB3A8] flex items-center justify-between px-1">
        <span>安全管理与现场记录仪设备实时监测</span>
        <span class="font-mono-num text-[#66E5FF]">标牌均 {{ safetyStats.avgPerProject }} 块/项目</span>
      </div>
    </div>
  </PanelShell>
</template>
