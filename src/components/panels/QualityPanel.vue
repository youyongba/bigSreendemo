<script setup>
import PanelShell from '../PanelShell.vue';

defineProps({
  stats: { type: Object, required: true },
});

const emit = defineEmits(['open-detail']);
</script>

<template>
  <PanelShell
    title="工程质量"
    :subtitle="`资料员上传 ${stats.docFileUpload.total} 份 · 旁站 ${stats.supervisorSideBySide.count} 次`"
    test-id="panel-quality"
  >
    <template #right>
      <button
        type="button"
        class="text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('open-detail')"
      >
        巡查/检测明细
      </button>
    </template>

    <div class="flex-1 min-h-0 flex flex-col gap-1.5 overflow-y-auto panel-scroll pr-1">
      <!-- 1. 施工自检（上报数量 / 监理审核合格数量） -->
      <div class="rounded bg-[#091222] border border-slate-800/80 px-2 py-1.5 shrink-0">
        <div class="flex items-center justify-between text-[11px] mb-1">
          <span class="font-semibold text-sky-300">施工自检（上报 / 监理审核合格）</span>
          <span class="text-[10px] font-mono-num text-slate-400">
            合计 <strong class="text-slate-100">{{ stats.selfUploadTotal }}</strong> 项
          </span>
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center">
          <div class="px-1.5 py-1 rounded bg-[#08101E] border border-slate-800/70">
            <div class="text-[10px] text-slate-400">工序自检</div>
            <div class="text-xs font-bold font-mono-num mt-0.5">
              <span class="text-slate-100">{{ stats.processSelfCheck.uploaded }}</span>
              <span class="text-slate-500 mx-0.5">/</span>
              <span class="text-emerald-400">{{ stats.processSelfCheck.supervisorApproved }}</span>
            </div>
          </div>
          <div class="px-1.5 py-1 rounded bg-[#08101E] border border-slate-800/70">
            <div class="text-[10px] text-slate-400">隐蔽工程</div>
            <div class="text-xs font-bold font-mono-num mt-0.5">
              <span class="text-slate-100">{{ stats.concealedSelfCheck.uploaded }}</span>
              <span class="text-slate-500 mx-0.5">/</span>
              <span class="text-emerald-400">{{ stats.concealedSelfCheck.supervisorApproved }}</span>
            </div>
          </div>
          <div class="px-1.5 py-1 rounded bg-[#08101E] border border-slate-800/70">
            <div class="text-[10px] text-slate-400">混凝土</div>
            <div class="text-xs font-bold font-mono-num mt-0.5">
              <span class="text-slate-100">{{ stats.concreteSelfCheck.uploaded }}</span>
              <span class="text-slate-500 mx-0.5">/</span>
              <span class="text-emerald-400">{{ stats.concreteSelfCheck.supervisorApproved }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. 平行检测（监理上报数量 / 合格数量，前面白色后面绿色） & 监理旁站（项目维所有） -->
      <div class="grid grid-cols-2 gap-1.5 shrink-0">
        <div class="rounded bg-[#091222] border border-slate-800/80 px-2 py-1.5">
          <div class="text-[11px] font-semibold text-emerald-300 mb-1">
            平行检测（上报 / 合格）
          </div>
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-slate-400">工序</span>
            <span data-testid="parallel-process-count" class="font-mono-num font-bold">
              <span class="text-slate-100">{{ stats.parallelCheck.processReported }}</span>
              <span class="text-slate-500 mx-0.5">/</span>
              <span class="text-emerald-400">{{ stats.parallelCheck.processPassed }}</span>
            </span>
          </div>
          <div class="flex items-center justify-between text-[11px] mt-0.5">
            <span class="text-slate-400">隐蔽工程</span>
            <span data-testid="parallel-concealed-count" class="font-mono-num font-bold">
              <span class="text-slate-100">{{ stats.parallelCheck.concealedReported }}</span>
              <span class="text-slate-500 mx-0.5">/</span>
              <span class="text-emerald-400">{{ stats.parallelCheck.concealedPassed }}</span>
            </span>
          </div>
        </div>

        <div class="rounded bg-[#091222] border border-slate-800/80 px-2 py-1.5">
          <div class="text-[11px] font-semibold text-amber-300 mb-1">
            监理旁站（项目维）
          </div>
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-slate-400">旁站次数</span>
            <span class="font-mono-num font-semibold text-slate-100">
              {{ stats.supervisorSideBySide.count }} 次
            </span>
          </div>
          <div class="flex items-center justify-between text-[11px] mt-0.5">
            <span class="text-slate-400">累计时长</span>
            <span class="font-mono-num font-semibold text-sky-300">
              {{ stats.supervisorSideBySide.hours }} 小时
            </span>
          </div>
        </div>
      </div>

      <!-- 3. 自检上传文件数量（后台资料员上传：工序自检、隐蔽工程、混凝土） -->
      <div
        data-testid="doc-clerk-uploads"
        class="rounded bg-[#091222] border border-slate-800/80 px-2 py-1.5 shrink-0"
      >
        <div class="flex items-center justify-between text-[11px] mb-1">
          <span class="font-semibold text-slate-200">自检文件上传（后台资料员）</span>
          <span class="text-[10px] font-mono-num text-sky-300">
            共 {{ stats.docFileUpload.total }} 份
          </span>
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div class="px-1.5 py-0.5 rounded bg-[#08101E] border border-slate-800/70 flex items-center justify-between">
            <span class="text-slate-400">工序</span>
            <span class="font-mono-num font-semibold text-slate-100">{{ stats.docFileUpload.process }}份</span>
          </div>
          <div class="px-1.5 py-0.5 rounded bg-[#08101E] border border-slate-800/70 flex items-center justify-between">
            <span class="text-slate-400">隐蔽</span>
            <span class="font-mono-num font-semibold text-slate-100">{{ stats.docFileUpload.concealed }}份</span>
          </div>
          <div class="px-1.5 py-0.5 rounded bg-[#08101E] border border-slate-800/70 flex items-center justify-between">
            <span class="text-slate-400">混凝土</span>
            <span class="font-mono-num font-semibold text-slate-100">{{ stats.docFileUpload.concrete }}份</span>
          </div>
        </div>
      </div>

      <!-- 4. 质量巡查（参考高标质量巡查） -->
      <div class="rounded bg-[#091222] border border-slate-800/80 px-2 py-1.5 shrink-0">
        <div class="flex items-center justify-between text-[11px] mb-0.5">
          <span class="font-semibold text-slate-200">质量巡查</span>
          <span class="text-[10px] text-slate-400">参考高标质量巡查</span>
        </div>
        <div class="grid grid-cols-4 gap-1 text-center">
          <div>
            <div class="text-[10px] text-slate-400">巡查数</div>
            <div class="text-xs font-bold font-mono-num text-slate-100">
              {{ stats.qualityPatrol.totalPatrols }}
            </div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">问题数</div>
            <div class="text-xs font-bold font-mono-num text-sky-300">
              {{ stats.qualityPatrol.issueCount }}
            </div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">待整改</div>
            <div
              :class="[
                'text-xs font-bold font-mono-num',
                stats.qualityPatrol.pendingRectifyCount > 0
                  ? 'text-rose-400'
                  : 'text-slate-400',
              ]"
            >
              {{ stats.qualityPatrol.pendingRectifyCount }}
            </div>
          </div>
          <div>
            <div class="text-[10px] text-slate-400">已整改</div>
            <div class="text-xs font-bold font-mono-num text-emerald-400">
              {{ stats.qualityPatrol.rectifiedCount }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </PanelShell>
</template>
