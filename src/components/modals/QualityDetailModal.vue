<script setup>
import { computed, ref } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  engineeringQuality: { type: Object, required: true },
  rectificationItems: { type: Array, default: () => [] },
});

const emit = defineEmits(['close']);

const mainTab = ref('patrol');
const patrolStatusFilter = ref('ALL');
const checkTypeFilter = ref('ALL');

const filteredPatrols = computed(() =>
  (props.engineeringQuality?.qualityPatrol?.records ?? []).filter((r) =>
    patrolStatusFilter.value === 'ALL' ? true : r.status === patrolStatusFilter.value
  )
);

const filteredChecks = computed(() =>
  (props.engineeringQuality?.checkDetailStats?.records ?? []).filter((r) =>
    checkTypeFilter.value === 'ALL' ? true : r.checkType === checkTypeFilter.value
  )
);
</script>

<template>
  <div
    v-if="isOpen"
    role="dialog"
    aria-modal="true"
    aria-labelledby="quality-detail-title"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#010807]/80 backdrop-blur-sm p-4"
  >
    <div class="w-full max-w-4xl sci-card rounded-[6px] overflow-hidden">
      <header class="flex items-start justify-between gap-3 px-4 py-2.5 border-b border-[#1A6256]/70 bg-[#041B19]/90">
        <div class="flex-1 min-w-0">
          <div class="sci-header-bar h-[26px] pl-6 pr-3 flex items-center">
            <h2
              id="quality-detail-title"
              class="text-[13px] font-bold text-[#F0FFFC] tracking-wide truncate"
            >
              工程质量巡查、待整改台账与检测明细
            </h2>
          </div>
          <p class="text-[11px] text-[#9BD5CA] mt-1 pl-1">
            涵盖质量巡查记录、安全/质量待整改提示及施工自检/平行检测原始台账
          </p>
        </div>
        <button
          type="button"
          aria-label="关闭工程质量明细窗口"
          class="p-1.5 text-[#78C7B8] hover:text-[#F0FFFC] rounded hover:bg-[#0B3731] border border-transparent hover:border-[#2AA590]/60 transition-colors cursor-pointer shrink-0"
          @click="emit('close')"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <div class="p-5 flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1 p-1 bg-[#031614] border border-[#1B5C52]/80 rounded-[4px]">
            <button
              type="button"
              :class="[
                'px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
                mainTab === 'patrol'
                  ? 'bg-[#0F6959] border-[#42FAD7]/70 text-[#F0FFFC] font-medium'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="mainTab = 'patrol'"
            >
              质量巡查台账 ({{ engineeringQuality.qualityPatrol.records.length }})
            </button>
            <button
              type="button"
              :class="[
                'px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
                mainTab === 'rectify'
                  ? 'bg-rose-900/75 border-rose-400/70 text-rose-100 font-medium'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="mainTab = 'rectify'"
            >
              待整改点位提示 ({{ rectificationItems.length }})
            </button>
            <button
              type="button"
              :class="[
                'px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
                mainTab === 'checks'
                  ? 'bg-[#0F6959] border-[#42FAD7]/70 text-[#F0FFFC] font-medium'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="mainTab = 'checks'"
            >
              自检/平行检测 ({{ engineeringQuality.checkDetailStats.records.length }})
            </button>
          </div>

          <div
            v-if="mainTab === 'patrol'"
            class="flex items-center gap-1 p-1 bg-[#031614] border border-[#1B5C52]/80 rounded-[4px]"
          >
            <button
              v-for="s in ['ALL', '待整改', '已整改']"
              :key="s"
              type="button"
              :class="[
                'px-2.5 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
                patrolStatusFilter === s
                  ? 'bg-[#0C4E43] border-[#3CECC8]/60 text-[#E6FAF5]'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="patrolStatusFilter = s"
            >
              {{ s === 'ALL' ? '全部状态' : s }}
            </button>
          </div>

          <div
            v-else-if="mainTab === 'checks'"
            class="flex items-center gap-1 p-1 bg-[#031614] border border-[#1B5C52]/80 rounded-[4px]"
          >
            <button
              v-for="t in ['ALL', '施工自检', '平行检测']"
              :key="t"
              type="button"
              :class="[
                'px-2.5 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
                checkTypeFilter === t
                  ? 'bg-[#0C4E43] border-[#3CECC8]/60 text-[#E6FAF5]'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="checkTypeFilter = t"
            >
              {{ t === 'ALL' ? '全部类型' : t }}
            </button>
          </div>
        </div>

        <!-- Tab 1: 质量巡查 -->
        <div
          v-if="mainTab === 'patrol'"
          class="max-h-[55vh] overflow-y-auto panel-scroll border border-[#195E53]/80 rounded-[4px]"
        >
          <table class="w-full text-xs text-left border-collapse">
            <thead class="bg-[#072B26] text-[#84E8D5] border-b border-[#1E6E61] sticky top-0">
              <tr>
                <th class="px-3 py-2 font-medium">项目名称</th>
                <th class="px-3 py-2 font-medium">乡镇</th>
                <th class="px-3 py-2 font-medium">标段</th>
                <th class="px-3 py-2 font-medium">巡查事项</th>
                <th class="px-3 py-2 font-medium">状态</th>
                <th class="px-3 py-2 font-medium">巡查日期</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#154A42]/65 bg-[#041A18]">
              <tr v-if="filteredPatrols.length === 0">
                <td colspan="6" class="px-3 py-6 text-center text-[#7DB3A8]">
                  暂无符合条件的质量巡查记录
                </td>
              </tr>
              <tr
                v-for="(rec, idx) in filteredPatrols"
                :key="rec.id"
                :class="[
                  'hover:bg-[#0B3630]/85 transition-colors',
                  idx % 2 === 1 ? 'bg-[#072420]/70' : '',
                ]"
              >
                <td class="px-3 py-2 text-[#E6FAF5] max-w-[180px] truncate">{{ rec.projectName }}</td>
                <td class="px-3 py-2 text-[#BBEAE0]">{{ rec.township }}</td>
                <td class="px-3 py-2 text-[#8AC4B9]">{{ rec.sectionName }}</td>
                <td class="px-3 py-2 text-[#E6FAF5]">{{ rec.title }}</td>
                <td
                  :class="[
                    'px-3 py-2 font-semibold',
                    rec.status === '已整改' ? 'text-[#45FAD7]' : 'text-rose-400',
                  ]"
                >
                  {{ rec.status }}
                </td>
                <td class="px-3 py-2 font-mono-num text-[#8AC4B9]">{{ rec.checkedAt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Tab 2: 待整改提示 -->
        <div
          v-else-if="mainTab === 'rectify'"
          class="max-h-[55vh] overflow-y-auto panel-scroll border border-[#195E53]/80 rounded-[4px]"
        >
          <table class="w-full text-xs text-left border-collapse">
            <thead class="bg-[#072B26] text-[#84E8D5] border-b border-[#1E6E61] sticky top-0">
              <tr>
                <th class="px-3 py-2 font-medium">来源</th>
                <th class="px-3 py-2 font-medium">区县 / 乡镇</th>
                <th class="px-3 py-2 font-medium">所属项目</th>
                <th class="px-3 py-2 font-medium">待整改事项</th>
                <th class="px-3 py-2 font-medium">详情说明</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#154A42]/65 bg-[#041A18]">
              <tr v-if="rectificationItems.length === 0">
                <td colspan="5" class="px-3 py-6 text-center text-[#45FAD7]">
                  当前范围暂无待整改事项
                </td>
              </tr>
              <tr
                v-for="(item, idx) in rectificationItems"
                :key="item.id"
                :class="[
                  'hover:bg-[#0B3630]/85 transition-colors',
                  idx % 2 === 1 ? 'bg-[#072420]/70' : '',
                ]"
              >
                <td class="px-3 py-2 text-rose-400 font-semibold">{{ item.source }}</td>
                <td class="px-3 py-2 text-[#BBEAE0]">{{ item.county }} · {{ item.township }}</td>
                <td class="px-3 py-2 text-[#E6FAF5] max-w-[160px] truncate">{{ item.projectName }}</td>
                <td class="px-3 py-2 text-[#FFD166]">{{ item.title }}</td>
                <td class="px-3 py-2 text-[#8AC4B9]">{{ item.detail }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Tab 3: 自检/平行检测 -->
        <div
          v-else
          class="max-h-[55vh] overflow-y-auto panel-scroll border border-[#195E53]/80 rounded-[4px]"
        >
          <table class="w-full text-xs text-left border-collapse">
            <thead class="bg-[#072B26] text-[#84E8D5] border-b border-[#1E6E61] sticky top-0">
              <tr>
                <th class="px-3 py-2 font-medium">项目名称</th>
                <th class="px-3 py-2 font-medium">标段</th>
                <th class="px-3 py-2 font-medium">检测类型</th>
                <th class="px-3 py-2 font-medium">检测项目</th>
                <th class="px-3 py-2 font-medium">检测结果</th>
                <th class="px-3 py-2 font-medium">检测日期</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#154A42]/65 bg-[#041A18]">
              <tr v-if="filteredChecks.length === 0">
                <td colspan="6" class="px-3 py-6 text-center text-[#7DB3A8]">
                  暂无符合条件的检测记录
                </td>
              </tr>
              <tr
                v-for="(rec, idx) in filteredChecks"
                :key="rec.id"
                :class="[
                  'hover:bg-[#0B3630]/85 transition-colors',
                  idx % 2 === 1 ? 'bg-[#072420]/70' : '',
                ]"
              >
                <td class="px-3 py-2 text-[#E6FAF5] max-w-[180px] truncate">{{ rec.projectName }}</td>
                <td class="px-3 py-2 text-[#8AC4B9]">{{ rec.sectionName }}</td>
                <td class="px-3 py-2 text-[#66E5FF]">{{ rec.checkType }}</td>
                <td class="px-3 py-2 text-[#E6FAF5]">{{ rec.itemName }}</td>
                <td
                  :class="[
                    'px-3 py-2 font-semibold',
                    rec.result === '合格' ? 'text-[#45FAD7]' : 'text-rose-400',
                  ]"
                >
                  {{ rec.result }}
                </td>
                <td class="px-3 py-2 font-mono-num text-[#8AC4B9]">{{ rec.checkedAt }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
