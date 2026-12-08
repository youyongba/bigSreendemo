<script setup>
import { X } from 'lucide-vue-next';

defineProps({
  project: { type: Object, default: null },
});

const emit = defineEmits(['close', 'toggle-organic-attribute', 'open-disbursement']);

function sumDisbursed(sec) {
  return sec.disbursements.reduce((s, d) => s + d.amount, 0);
}
</script>

<template>
  <div
    v-if="project"
    role="dialog"
    aria-modal="true"
    aria-labelledby="project-detail-title"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#010807]/80 backdrop-blur-sm p-4"
  >
    <div class="w-full max-w-3xl sci-card rounded-[6px] overflow-hidden">
      <header class="flex items-start justify-between gap-3 px-4 py-2.5 border-b border-[#1A6256]/70 bg-[#041B19]/90">
        <div class="flex-1 min-w-0">
          <div class="sci-header-bar h-[26px] pl-6 pr-3 flex items-center">
            <h2
              id="project-detail-title"
              class="text-[13px] font-bold text-[#F0FFFC] tracking-wide truncate"
            >
              {{ project.name }}
            </h2>
          </div>
          <p class="text-[11px] text-[#9BD5CA] mt-1 pl-1 truncate">
            {{ project.year }}年度 · {{ project.city }} / {{ project.county }} · 建设规模 {{ project.areaMu }} 万亩 · 总投资 {{ project.totalInvestment }} 万元
          </p>
        </div>
        <button
          type="button"
          aria-label="关闭项目档案弹窗"
          class="p-1.5 text-[#78C7B8] hover:text-[#F0FFFC] rounded hover:bg-[#0B3731] border border-transparent hover:border-[#2AA590]/60 transition-colors cursor-pointer shrink-0"
          @click="emit('close')"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <div class="p-5 max-h-[80vh] overflow-y-auto panel-scroll flex flex-col gap-4">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-[4px] bg-[#041A18]/90 border border-[#195E53]/80 text-xs">
          <div>
            <div class="text-[10px] text-[#7FB9AE]">当前状态</div>
            <div class="font-semibold text-[#5EE7FF] mt-0.5">
              {{ project.status }} ({{ project.progressPercent }}%)
            </div>
          </div>
          <div>
            <div class="text-[10px] text-[#7FB9AE]">安全标牌总数</div>
            <div class="font-mono-num font-semibold text-[#FFD166] mt-0.5">
              {{ project.safetySignCount }} 块（警示{{ project.safetySignDetails.warning }}/公示{{ project.safetySignDetails.notice }}/路牌{{ project.safetySignDetails.road }}/保护{{ project.safetySignDetails.protection }}）
            </div>
          </div>
          <div>
            <div class="text-[10px] text-[#7FB9AE]">质量检测结果</div>
            <div class="font-mono-num font-semibold text-[#E9FFF9] mt-0.5">
              共 {{ project.qualityChecks.length }} 项（合格 {{ project.qualityChecks.filter((q) => q.result === '合格').length }}）
            </div>
          </div>
          <div>
            <div class="text-[10px] text-[#7FB9AE]">移交管护状态</div>
            <div class="font-semibold text-[#45FAD7] mt-0.5">
              {{ project.handover.status }}
            </div>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-xs font-semibold text-[#D6FFF7]">
              标段台账与工程明细（可切换标段「有机肥标段」属性）
            </h3>
            <button
              v-if="project.status === '施工中'"
              type="button"
              class="px-2.5 py-0.5 text-[11px] font-medium sci-action-btn rounded-[2px] cursor-pointer"
              @click="emit('close'); emit('open-disbursement')"
            >
              去上传材料拨付
            </button>
          </div>

          <div class="flex flex-col gap-3">
            <div
              v-for="sec in project.sections"
              :key="sec.id"
              class="p-3 rounded-[4px] bg-[#041A18]/85 border border-[#185B50]/80"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#164C44]/75">
                <div>
                  <div class="text-xs font-semibold text-[#F0FFFC]">
                    {{ sec.name }}
                  </div>
                  <div class="text-[11px] text-[#8AC4B9] mt-0.5">
                    施工单位：{{ sec.contractor }} · 状态：{{ sec.status }} · 中标
                    <span class="font-mono-num text-[#E6FAF5]">{{ sec.bidAmount }}</span> 万元 · 已拨
                    <span class="font-mono-num text-[#FFD166]">{{ sumDisbursed(sec) }}</span> 万元
                  </div>
                </div>
                <button
                  type="button"
                  :class="[
                    'px-2.5 py-1 text-[11px] font-medium rounded-[3px] border transition-colors cursor-pointer',
                    sec.isOrganicFertilizer
                      ? 'bg-[#0C4F43]/85 text-[#6DFCE0] border-[#3BF7D4]/65 hover:bg-[#116556]'
                      : 'bg-[#031614] text-[#85BFB4] border-[#1D6357] hover:text-[#E6FAF5]',
                  ]"
                  @click="emit('toggle-organic-attribute', project.id, sec.id)"
                >
                  {{ sec.isOrganicFertilizer ? '标段属性：有机肥标段' : '标段属性：普通工程标段' }}
                </button>
              </div>

              <div class="mt-2 flex flex-col gap-1.5">
                <div
                  v-for="item in sec.engineeringItems"
                  :key="item.id"
                  class="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1 border-b border-[#13423B]/55 last:border-b-0"
                >
                  <div class="flex items-center gap-2">
                    <span class="text-[#DFFCF6]">{{ item.name }}</span>
                    <span
                      v-if="sec.isOrganicFertilizer"
                      class="text-[10px] text-[#45FAD7] font-mono-num"
                    >
                      [有机肥工程：设计 {{ item.organicDesignTons ?? 0 }}吨 / 播撒 {{ item.organicSpreadTons ?? 0 }}吨]
                    </span>
                  </div>
                  <div class="flex items-center gap-3 font-mono-num shrink-0">
                    <span class="text-[#8AC4B9]">
                      预算 {{ item.budgetAmount }}万 · 完成 {{ Math.round(item.completedRatio * 100) }}%
                    </span>
                    <span
                      :class="
                        item.acceptanceStatus === '已验收'
                          ? 'text-[#45FAD7]'
                          : 'text-[#FFD166]'
                      "
                    >
                      {{ item.acceptanceStatus }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
