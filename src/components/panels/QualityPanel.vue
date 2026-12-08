<script setup>
import { ref } from 'vue';
import PanelShell from '../PanelShell.vue';

defineProps({
  stats: { type: Object, required: true },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' },
  tabShape: { type: String, default: 'inner' },
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['open-detail', 'toggle-collapse']);

// 子页签：施工自检（默认匹配视觉稿）、平行检测、监理旁站、自检文件上传、质量巡查
const activeTab = ref('self');
</script>

<template>
  <PanelShell
    title="工程质量"
    :subtitle="`资料员上传${stats.docFileUpload.total}份 · 旁站${stats.supervisorSideBySide.count}次`"
    test-id="panel-quality"
    :collapsible="collapsible"
    :collapsed="collapsed"
    :collapse-direction="collapseDirection"
    :tab-shape="tabShape"
    :tab-bg="tabBg"
    @toggle-collapse="emit('toggle-collapse')"
  >
    <template #right>
      <button
        type="button"
        class="px-2 py-0.5 text-[10.5px] font-medium sci-action-btn rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('open-detail')"
      >
        巡查/检测明细
      </button>
    </template>

    <div class="flex-1 min-h-0 flex flex-col justify-between gap-1">
      <!-- 1. 施工自检（默认：完全还原视觉稿无边框柔光标签 + 大白小青优设数字 + 3D圆盘底座） -->
      <div v-if="activeTab === 'self'" class="flex-1 min-h-0 grid grid-cols-3 gap-2 items-center pt-0.5">
        <!-- 工序自检 -->
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            工序自检
          </div>
          <div class="font-num leading-none tracking-wide flex items-baseline justify-center">
            <span class="text-[20px] text-white">{{ stats.processSelfCheck.uploaded }}</span>
            <span class="text-[12.5px] text-[#45F0C5]">/{{ stats.processSelfCheck.supervisorApproved }}</span>
          </div>
          <img
            src="/assets/aistudio/__2x_dc394d6c.png"
            alt=""
            class="w-[96px] h-[36px] object-contain -mt-0.5 select-none pointer-events-none"
          />
        </div>

        <!-- 隐蔽工程 -->
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            隐蔽工程
          </div>
          <div class="font-num leading-none tracking-wide flex items-baseline justify-center">
            <span class="text-[20px] text-white">{{ stats.concealedSelfCheck.uploaded }}</span>
            <span class="text-[12.5px] text-[#45F0C5]">/{{ stats.concealedSelfCheck.supervisorApproved }}</span>
          </div>
          <img
            src="/assets/aistudio/__2x_dc394d6c.png"
            alt=""
            class="w-[96px] h-[36px] object-contain -mt-0.5 select-none pointer-events-none"
          />
        </div>

        <!-- 混凝土 -->
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            混凝土
          </div>
          <div class="font-num leading-none tracking-wide flex items-baseline justify-center">
            <span class="text-[20px] text-white">{{ stats.concreteSelfCheck.uploaded }}</span>
            <span class="text-[12.5px] text-[#45F0C5]">/{{ stats.concreteSelfCheck.supervisorApproved }}</span>
          </div>
          <img
            src="/assets/aistudio/__2x_dc394d6c.png"
            alt=""
            class="w-[96px] h-[36px] object-contain -mt-0.5 select-none pointer-events-none"
          />
        </div>
      </div>

      <!-- 2. 平行检测 -->
      <div v-else-if="activeTab === 'parallel'" class="flex-1 min-h-0 grid grid-cols-2 gap-3 items-center pt-0.5">
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[116px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            工序平行检测
          </div>
          <div data-testid="parallel-process-count" class="font-num leading-none flex items-baseline justify-center">
            <span class="text-[21px] text-white">{{ stats.parallelCheck.processReported }}</span>
            <span class="text-[13px] text-[#45F0C5]">/{{ stats.parallelCheck.processPassed }}</span>
          </div>
          <img
            src="/assets/aistudio/__2x_dc394d6c.png"
            alt=""
            class="w-[96px] h-[36px] object-contain -mt-0.5 select-none pointer-events-none"
          />
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[116px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            隐蔽平行检测
          </div>
          <div data-testid="parallel-concealed-count" class="font-num leading-none flex items-baseline justify-center">
            <span class="text-[21px] text-white">{{ stats.parallelCheck.concealedReported }}</span>
            <span class="text-[13px] text-[#45F0C5]">/{{ stats.parallelCheck.concealedPassed }}</span>
          </div>
          <img
            src="/assets/aistudio/__2x_dc394d6c.png"
            alt=""
            class="w-[96px] h-[36px] object-contain -mt-0.5 select-none pointer-events-none"
          />
        </div>
      </div>

      <!-- 3. 监理旁站 -->
      <div v-else-if="activeTab === 'sidebyside'" class="flex-1 min-h-0 grid grid-cols-3 gap-2 items-center pt-0.5">
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            旁站次数
          </div>
          <div class="font-num text-[20px] leading-none text-white">
            {{ stats.supervisorSideBySide.count }}<span class="font-sans text-[10px] text-[#45F0C5] ml-0.5">次</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            累计时长
          </div>
          <div class="font-num text-[20px] leading-none text-[#45F0C5]">
            {{ stats.supervisorSideBySide.hours }}<span class="font-sans text-[10px] text-[#9EFCEB] ml-0.5">小时</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            关键工序
          </div>
          <div class="font-num text-[20px] leading-none text-[#6EE7FF]">
            {{ stats.supervisorSideBySide.keyProcesses }}<span class="font-sans text-[10px] text-[#9EFCEB] ml-0.5">项</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
      </div>

      <!-- 4. 自检文件上传 -->
      <div
        v-else-if="activeTab === 'docs'"
        data-testid="doc-clerk-uploads"
        class="flex-1 min-h-0 grid grid-cols-3 gap-2 items-center pt-0.5"
      >
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            工序文件
          </div>
          <div class="font-num text-[20px] leading-none text-white">
            {{ stats.docFileUpload.process }}<span class="font-sans text-[10px] text-[#45F0C5] ml-0.5">份</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            隐蔽文件
          </div>
          <div class="font-num text-[20px] leading-none text-[#45F0C5]">
            {{ stats.docFileUpload.concealed }}<span class="font-sans text-[10px] text-[#9EFCEB] ml-0.5">份</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
        <div class="flex flex-col items-center text-center">
          <div class="w-full max-w-[96px] py-0.5 mb-1 text-[10.5px] font-medium text-[#D6F7EF] bg-gradient-to-r from-transparent via-[#13554B]/75 to-transparent">
            混凝土文件
          </div>
          <div class="font-num text-[20px] leading-none text-[#6EE7FF]">
            {{ stats.docFileUpload.concrete }}<span class="font-sans text-[10px] text-[#9EFCEB] ml-0.5">份</span>
          </div>
          <img src="/assets/aistudio/__2x_dc394d6c.png" alt="" class="w-[92px] h-[34px] object-contain -mt-0.5" />
        </div>
      </div>

      <!-- 5. 质量巡查 -->
      <div v-else class="flex-1 min-h-0 grid grid-cols-4 gap-1.5 items-center pt-0.5 text-center">
        <div class="py-1.5 rounded bg-[#041816] border border-[#1A5D52]/70">
          <div class="text-[10px] text-[#7DB3A8]">巡查数</div>
          <div class="font-num text-[17px] text-white mt-0.5">{{ stats.qualityPatrol.totalPatrols }}</div>
        </div>
        <div class="py-1.5 rounded bg-[#041816] border border-[#1A5D52]/70">
          <div class="text-[10px] text-[#7DB3A8]">问题数</div>
          <div class="font-num text-[17px] text-[#6EE7FF] mt-0.5">{{ stats.qualityPatrol.issueCount }}</div>
        </div>
        <div class="py-1.5 rounded bg-[#041816] border border-[#1A5D52]/70">
          <div class="text-[10px] text-[#7DB3A8]">待整改</div>
          <div
            :class="[
              'font-num text-[17px] mt-0.5',
              stats.qualityPatrol.pendingRectifyCount > 0 ? 'text-rose-400' : 'text-[#7DB3A8]',
            ]"
          >
            {{ stats.qualityPatrol.pendingRectifyCount }}
          </div>
        </div>
        <div class="py-1.5 rounded bg-[#041816] border border-[#1A5D52]/70">
          <div class="text-[10px] text-[#7DB3A8]">已整改</div>
          <div class="font-num text-[17px] text-[#3CF7B9] mt-0.5">{{ stats.qualityPatrol.rectifiedCount }}</div>
        </div>
      </div>

      <!-- 底部5项子分类切换导航（与视觉稿一致：无顶部线条，仅选中项底部带有柔和翠绿光晕） -->
      <div class="shrink-0 flex items-center justify-between gap-1 pt-0.5 text-[10px]">
        <button
          v-for="tab in [
            { key: 'self', label: `施工自检(${stats.selfUploadTotal})` },
            { key: 'parallel', label: '平行检测' },
            { key: 'sidebyside', label: '监理旁站' },
            { key: 'docs', label: `自检文件上传(${stats.docFileUpload.total})` },
            { key: 'patrol', label: '质量巡查' },
          ]"
          :key="tab.key"
          type="button"
          :class="[
            'relative px-1.5 py-1 transition-colors whitespace-nowrap cursor-pointer',
            activeTab === tab.key
              ? 'text-white font-semibold'
              : 'text-[#8EC3B8] hover:text-[#DDFCF6]',
          ]"
          @click="activeTab = tab.key"
        >
          <span>{{ tab.label }}</span>
          <span
            v-if="activeTab === tab.key"
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] bg-radial from-[#4BFCE0]/45 via-[#25B99E]/15 to-transparent"
          />
          <span
            v-if="activeTab === tab.key"
            aria-hidden="true"
            class="pointer-events-none absolute left-1 right-1 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#52FFE1] to-transparent"
          />
        </button>
      </div>
    </div>
  </PanelShell>
</template>
