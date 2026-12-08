<script setup>
import { computed, ref } from 'vue';
import { Camera, Route, Video } from 'lucide-vue-next';
import PanelShell from '../PanelShell.vue';

const props = defineProps({
  stats: { type: Object, required: true },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'right' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['supervisor-action', 'toggle-collapse']);

const expandedSupervisorKey = ref(null);

const combinedStats = computed(() => {
  const supRecords = (props.stats?.supervisor?.records ?? []).map((r) => ({
    ...r,
    isSupervisor: true,
    rowKey: `sup-${r.id}-${r.projectName}`,
  }));
  const conRecords = (props.stats?.construction?.records ?? []).map((r) => ({
    ...r,
    isSupervisor: false,
    rowKey: `con-${r.id}-${r.projectName}`,
  }));

  const records = [...conRecords, ...supRecords];
  const todayCheckedInCount =
    (props.stats?.supervisor?.todayCheckedInCount ?? 0) +
    (props.stats?.construction?.todayCheckedInCount ?? 0);
  const totalCount =
    (props.stats?.supervisor?.totalCount ?? 0) +
    (props.stats?.construction?.totalCount ?? 0);

  return {
    todayCheckedInCount,
    totalCount,
    records,
  };
});

function toggleSupervisorActions(person) {
  if (!person.isSupervisor) return;
  expandedSupervisorKey.value =
    expandedSupervisorKey.value === person.rowKey ? null : person.rowKey;
}

function formatCheckInTime(val) {
  if (!val) return '-';
  return val.includes('今日') || val.includes('昨日') ? val : `今日 ${val}`;
}
</script>

<template>
  <PanelShell
    title="人员管理"
    subtitle="监理&施工履职打卡"
    test-id="panel-personnel"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <div class="flex-1 min-h-0 flex flex-col gap-1.5">
      <!-- 顶部KPI横幅：完全还原最新视觉稿（左侧翠绿全息双人菱形台座 + 右侧渐变条 今日已打卡/打卡总人数） -->
      <div class="relative flex items-center gap-2.5 px-1.5 py-1 shrink-0">
        <!-- 翠绿全息双人 + 叠层菱形台座 SVG -->
        <div class="relative w-[68px] h-[54px] shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 76 62"
            class="w-[68px] h-[54px] shrink-0 drop-shadow-[0_0_12px_rgba(45,255,185,0.45)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pEmeraldBeam" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stop-color="#19E6A4" stop-opacity="0.34" />
                <stop offset="65%" stop-color="#35FFC0" stop-opacity="0.12" />
                <stop offset="100%" stop-color="#69FFD8" stop-opacity="0" />
              </linearGradient>
              <linearGradient id="pEmeraldBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#E8FFF8" />
                <stop offset="45%" stop-color="#76FFC8" />
                <stop offset="100%" stop-color="#11C78C" />
              </linearGradient>
              <linearGradient id="pEmeraldBack" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#F2FFFA" />
                <stop offset="100%" stop-color="#4EEBBE" />
              </linearGradient>
              <linearGradient id="pEmeraldBaseTop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#1D7A5E" stop-opacity="0.85" />
                <stop offset="50%" stop-color="#4DFDC2" stop-opacity="0.65" />
                <stop offset="100%" stop-color="#0D4B3A" stop-opacity="0.9" />
              </linearGradient>
            </defs>

            <!-- 全息投影光柱 -->
            <polygon points="15,34 15,6 61,6 61,34 38,44" fill="url(#pEmeraldBeam)" />

            <!-- 叠层翠绿菱形底座 -->
            <polygon points="38,57 10,43 38,30 66,43" fill="#0B3B2E" fill-opacity="0.55" stroke="#2BE3A8" stroke-opacity="0.35" stroke-width="0.8" />
            <polygon points="38,51 14,39 38,27 62,39" fill="#105944" fill-opacity="0.68" stroke="#4FFAC3" stroke-opacity="0.6" stroke-width="0.9" />
            <polygon points="38,45 18,35 38,25 58,35" fill="url(#pEmeraldBaseTop)" stroke="#8DFFE0" stroke-opacity="0.9" stroke-width="1" />

            <!-- 四角科技角标 -->
            <polyline points="11,39 7,41 11,43" fill="none" stroke="#4CF8C6" stroke-opacity="0.7" stroke-width="1" />
            <polyline points="65,39 69,41 65,43" fill="none" stroke="#4CF8C6" stroke-opacity="0.7" stroke-width="1" />
            <polyline points="35,58 38,60 41,58" fill="none" stroke="#4CF8C6" stroke-opacity="0.7" stroke-width="1" />

            <!-- 后方人物 -->
            <circle cx="32" cy="14.5" r="4.3" fill="url(#pEmeraldBack)" />
            <path d="M24.2 30.2 C24.2 24.4 27.6 21.2 32 21.2 C36.4 21.2 39.8 24.4 39.8 30.2 Z" fill="url(#pEmeraldBack)" opacity="0.94" />

            <!-- 前方人物 -->
            <circle cx="43.5" cy="17.5" r="5" fill="url(#pEmeraldBody)" />
            <path d="M34.2 34.5 C34.2 27.5 38.2 24 43.5 24 C48.8 24 52.8 27.5 52.8 34.5 Z" fill="url(#pEmeraldBody)" />
          </svg>
        </div>

        <!-- 右侧柔光统计横幅 -->
        <div
          class="flex-1 min-w-0 h-[44px] px-3 rounded-[4px] flex items-center justify-between gap-2 bg-gradient-to-r from-[#072B23]/85 via-[#0B3C31]/75 to-[#041B17]/30 border-l border-[#23967C]/45"
        >
          <div class="flex items-baseline gap-1 min-w-0 whitespace-nowrap">
            <span class="text-[11px] text-[#CBEFE6]">今日已打卡:</span>
            <span
              data-testid="personnel-today-checked"
              class="font-num text-[20px] leading-none text-white"
            >
              {{ combinedStats.todayCheckedInCount }}
            </span>
            <span class="text-[11px] font-semibold text-[#54F8DC]">人</span>
          </div>

          <div class="flex items-baseline gap-1 min-w-0 whitespace-nowrap">
            <span class="text-[11px] text-[#CBEFE6]">打卡总人数:</span>
            <span
              data-testid="personnel-total-count"
              class="font-num text-[20px] leading-none text-[#2FFFE0]"
            >
              {{ combinedStats.totalCount }}
            </span>
            <span class="text-[11px] font-semibold text-[#54F8DC]">人</span>
          </div>
        </div>
      </div>

      <!-- 打卡列表（统一展示监理与施工人员履职打卡，还原倒角发光表头与斑马纹行） -->
      <div class="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div
          class="grid grid-cols-[50px_54px_1fr_54px_38px_52px] gap-1 px-2 py-1 text-[9.5px] font-medium text-[#84E8D5] shrink-0 bg-[length:100%_100%] bg-no-repeat"
          style="background-image: url('/assets/aistudio/____7f9274c2.png')"
        >
          <span>人员信息</span>
          <span>岗位</span>
          <span>项目名称</span>
          <span class="text-right">打卡状态</span>
          <span class="text-right">打卡率</span>
          <span class="text-right">时间</span>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto panel-scroll pr-1">
          <div
            v-if="combinedStats.records.length === 0"
            class="text-xs text-[#7DB3A8] py-3 text-center"
          >
            暂无人员履职打卡数据
          </div>

          <div
            v-for="(person, idx) in combinedStats.records"
            :key="person.rowKey"
            :data-testid="`personnel-row-${person.isSupervisor ? 'supervisor' : 'construction'}-${person.id}`"
            :class="[
              'transition-colors',
              idx % 2 === 1 ? 'bg-[#092825]/65' : 'bg-transparent',
            ]"
          >
            <button
              v-if="person.isSupervisor"
              type="button"
              :data-testid="`supervisor-row-toggle-${person.id}`"
              :aria-expanded="expandedSupervisorKey === person.rowKey"
              :title="`${person.name}（${person.role}）· 点击展开视频通话/实时视频/查寻轨迹`"
              class="w-full text-left py-1.5 px-2 grid grid-cols-[50px_54px_1fr_54px_38px_52px] gap-1 items-center text-[10px] hover:bg-[#0D3832]/80 transition-colors cursor-pointer"
              @click="toggleSupervisorActions(person)"
            >
              <span class="font-medium text-[#E9FFF9] truncate inline-flex items-center gap-1" :title="person.name">
                <span class="w-1 h-1 rounded-full bg-[#45FAD7] shrink-0" aria-hidden="true" />
                <span class="truncate">{{ person.name }}</span>
              </span>
              <span class="text-[#9FD3C8] truncate" :title="person.role">{{ person.role }}</span>
              <span
                class="text-[#D4F3ED] truncate"
                :title="`${person.projectName}${person.sectionName ? ` (${person.sectionName})` : ''}`"
              >
                {{ person.projectName }}
              </span>
              <span class="text-right font-mono-num text-[#E2FFF8] tabular-nums">
                {{ person.actualCheckIns }}/{{ person.requiredDays }}天
              </span>
              <span class="text-right font-mono-num font-semibold text-[#45FAD7] tabular-nums">
                {{ person.rate }}%
              </span>
              <span class="text-right font-mono-num text-[#9AD3C8] truncate tabular-nums" :title="formatCheckInTime(person.lastCheckInTime)">
                {{ formatCheckInTime(person.lastCheckInTime) }}
              </span>
            </button>

            <div
              v-else
              class="py-1.5 px-2 grid grid-cols-[50px_54px_1fr_54px_38px_52px] gap-1 items-center text-[10px]"
            >
              <span class="font-medium text-[#E9FFF9] truncate" :title="person.name">{{ person.name }}</span>
              <span class="text-[#9FD3C8] truncate" :title="person.role">{{ person.role }}</span>
              <span
                class="text-[#D4F3ED] truncate"
                :title="`${person.projectName}${person.sectionName ? ` (${person.sectionName})` : ''}`"
              >
                {{ person.projectName }}
              </span>
              <span class="text-right font-mono-num text-[#E2FFF8] tabular-nums">
                {{ person.actualCheckIns }}/{{ person.requiredDays }}天
              </span>
              <span class="text-right font-mono-num font-semibold text-[#45FAD7] tabular-nums">
                {{ person.rate }}%
              </span>
              <span class="text-right font-mono-num text-[#9AD3C8] truncate tabular-nums" :title="formatCheckInTime(person.lastCheckInTime)">
                {{ formatCheckInTime(person.lastCheckInTime) }}
              </span>
            </div>

            <!-- 监理人员展开后的三枚操作按钮：视频通话、实时视频、查寻轨迹 -->
            <div
              v-if="person.isSupervisor && expandedSupervisorKey === person.rowKey"
              class="grid grid-cols-3 gap-1 px-2 pb-1.5 pt-0.5"
            >
              <button
                type="button"
                :aria-label="`${person.name} 视频通话`"
                :data-testid="`supervisor-btn-call-${person.id}`"
                class="inline-flex items-center justify-center gap-1 px-1 py-0.5 rounded-[2px] bg-[#062E35]/85 border border-[#2AB4D6]/50 text-[9.5px] font-medium text-[#79E2FF] hover:bg-[#0B434C] hover:border-[#5BE8FF] transition-colors whitespace-nowrap cursor-pointer"
                @click="emit('supervisor-action', { person, mode: 'call' })"
              >
                <Video class="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>视频通话</span>
              </button>
              <button
                type="button"
                :aria-label="`${person.name} 实时视频`"
                :data-testid="`supervisor-btn-live-${person.id}`"
                class="inline-flex items-center justify-center gap-1 px-1 py-0.5 rounded-[2px] bg-[#07332C]/85 border border-[#2CE0B7]/50 text-[9.5px] font-medium text-[#6DFCE0] hover:bg-[#0C4C42] hover:border-[#62FFE0] transition-colors whitespace-nowrap cursor-pointer"
                @click="emit('supervisor-action', { person, mode: 'live' })"
              >
                <Camera class="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>实时视频</span>
              </button>
              <button
                type="button"
                :aria-label="`${person.name} 查寻轨迹`"
                :data-testid="`supervisor-btn-track-${person.id}`"
                class="inline-flex items-center justify-center gap-1 px-1 py-0.5 rounded-[2px] bg-[#2D240B]/85 border border-[#F2B544]/50 text-[9.5px] font-medium text-[#FFD37A] hover:bg-[#42340E] hover:border-[#FFE08A] transition-colors whitespace-nowrap cursor-pointer"
                @click="emit('supervisor-action', { person, mode: 'track' })"
              >
                <Route class="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>查寻轨迹</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </PanelShell>
</template>
