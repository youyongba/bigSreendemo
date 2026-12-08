<script setup>
import { X } from 'lucide-vue-next';
import PanelShell from '../PanelShell.vue';

defineProps({
  stats: { type: Object, required: true },
  query: { type: String, required: true },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'right' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['update:query', 'select-project-id', 'toggle-collapse']);
</script>

<template>
  <PanelShell
    title="验收管理"
    :subtitle="`工程(${stats.totalEngineering})·验收率(${stats.overallRate}%)`"
    test-id="panel-acceptance"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <div class="relative w-[114px] shrink-0">
        <label for="acceptance-project-search" class="sr-only">
          查询项目验收工程数量
        </label>
        <img
          src="/assets/aistudio/__1656_2x_3__b7b7c451.png"
          alt=""
          class="w-2.5 h-2.5 object-contain absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-85"
        />
        <input
          id="acceptance-project-search"
          type="text"
          :value="query"
          placeholder="查询项目/县区..."
          class="w-full h-[21px] pl-5 pr-5 text-[10px] bg-[#041B19]/90 text-[#E9FFF9] placeholder:text-[#71A89E] border border-[#1E6E61]/80 rounded-full focus:outline-none focus:border-[#42FAD7]"
          @input="emit('update:query', $event.target.value)"
        />
        <button
          v-if="query"
          type="button"
          aria-label="清空验收查询"
          class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#85BFB4] hover:text-white cursor-pointer"
          @click="emit('update:query', '')"
        >
          <X class="w-2.5 h-2.5" aria-hidden="true" />
        </button>
      </div>
    </template>

    <!-- 三枚六边形总数/待验/已验徽标（切图还原） -->
    <div class="flex items-center justify-around gap-1 py-1 shrink-0">
      <div
        class="relative w-[92px] h-[54px] flex flex-col items-center justify-center bg-[length:100%_100%] bg-no-repeat"
        style="background-image: url('/assets/aistudio/___1271_2x_07c7f479.png')"
      >
        <div class="font-num text-[17px] leading-none text-[#ECFFF9]">
          {{ stats.totalEngineering }}
        </div>
        <div class="text-[9.5px] text-[#77F7DE] mt-0.5">总数</div>
      </div>

      <img
        src="/assets/aistudio/__1632_2x_a6f52877.png"
        alt=""
        class="w-2 h-6 object-contain shrink-0 opacity-85"
      />

      <div
        class="relative w-[92px] h-[54px] flex flex-col items-center justify-center bg-[length:100%_100%] bg-no-repeat"
        style="background-image: url('/assets/aistudio/___1271_2x_07c7f479.png')"
      >
        <div class="font-num text-[17px] leading-none text-[#FFE082]">
          {{ stats.totalPending }}
        </div>
        <div class="text-[9.5px] text-[#A2D8CE] mt-0.5">待验</div>
      </div>

      <img
        src="/assets/aistudio/__1632_2x_a6f52877.png"
        alt=""
        class="w-2 h-6 object-contain shrink-0 opacity-85"
      />

      <div
        class="relative w-[92px] h-[54px] flex flex-col items-center justify-center bg-[length:100%_100%] bg-no-repeat"
        style="background-image: url('/assets/aistudio/___1271_2x_07c7f479.png')"
      >
        <div class="font-num text-[17px] leading-none text-[#3EF8C6]">
          {{ stats.totalAccepted }}
        </div>
        <div class="text-[9.5px] text-[#A2D8CE] mt-0.5">已验</div>
      </div>
    </div>

    <!-- 明细表格 -->
    <div class="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div
        v-if="stats.rows.length === 0"
        class="text-xs text-[#7DB3A8] py-4 text-center"
      >
        未查询到匹配项目的验收记录
      </div>
      <template v-else>
        <div
          class="grid grid-cols-[1fr_42px_42px_42px] gap-1 px-2 py-1 text-[9.5px] font-medium text-[#84E8D5] shrink-0 bg-[length:100%_100%] bg-no-repeat"
          style="background-image: url('/assets/aistudio/____7f9274c2.png')"
        >
          <span>项目名称</span>
          <span class="text-right">总数</span>
          <span class="text-right">待验</span>
          <span class="text-right">已验</span>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto panel-scroll pr-1">
          <div
            v-for="(row, idx) in stats.rows"
            :key="row.projectId"
            :class="[
              'grid grid-cols-[1fr_42px_42px_42px] gap-1 items-center px-2 py-1 text-[10px] hover:bg-[#0B3630]/85 transition-colors',
              idx % 2 === 1 ? 'bg-[#092825]/65' : 'bg-transparent',
            ]"
          >
            <button
              type="button"
              class="text-left text-[#DDFCF5] hover:text-[#5FFCE0] truncate block w-full cursor-pointer"
              :title="row.projectName"
              @click="emit('select-project-id', row.projectId)"
            >
              {{ row.projectName }}
            </button>
            <span class="text-right font-mono-num text-[#E9FFF9] tabular-nums">
              {{ row.totalCount }}
            </span>
            <span class="text-right font-mono-num text-[#FFE082] tabular-nums">
              {{ row.pendingCount }}
            </span>
            <span class="text-right font-mono-num text-[#45FAD7] tabular-nums">
              {{ row.acceptedCount }}
            </span>
          </div>
        </div>
      </template>
    </div>
  </PanelShell>
</template>
