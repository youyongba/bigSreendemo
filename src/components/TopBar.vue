<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { ChevronRight, CircleDot, RotateCcw, Square } from 'lucide-vue-next';

const props = defineProps({
  activeLevel: { type: Number, required: true }, // 1 | 2 | 3
  accountRole: { type: String, default: 'province' },
  selectedCity: { type: String, default: null },
  selectedCounty: { type: String, default: null },
  level3Projects: { type: Array, default: () => [] },
  activeProjectId: { type: String, default: null },
  townshipOptions: { type: Array, default: () => [] },
  sectionOptions: { type: Array, default: () => [] },
  categoryOptions: { type: Array, default: () => [] },
  level3Filters: { type: Object, required: true },
});

const emit = defineEmits([
  'go-back-province',
  'go-back-city',
  'select-project-id',
  'update-level3-filter',
  'reset-level3-filters',
  'exit-session',
]);

const ACCOUNT_PRESETS = {
  province: { name: '张建华', roleLabel: '省级管理员' },
  city: { name: '李志伟', roleLabel: '市级管理员' },
  county: { name: '王海峰', roleLabel: '县级管理员' },
};

const currentAccount = computed(
  () => ACCOUNT_PRESETS[props.accountRole] ?? ACCOUNT_PRESETS.province
);

// 录屏状态
const isRecording = ref(false);
const recordSeconds = ref(0);
const recordNotice = ref('');
let mediaRecorder = null;
let activeStream = null;
let recordedChunks = [];
let recordTimer = null;

function formatDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function cleanupRecording() {
  if (recordTimer) {
    clearInterval(recordTimer);
    recordTimer = null;
  }
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
  isRecording.value = false;
}

async function toggleScreenRecording() {
  recordNotice.value = '';
  if (isRecording.value && mediaRecorder) {
    mediaRecorder.stop();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    recordNotice.value = '当前浏览器环境不支持屏幕录制接口';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: false,
    });
    activeStream = stream;
    recordedChunks = [];

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    mediaRecorder = new MediaRecorder(stream, { mimeType });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `吉农全档录屏_${new Date().toISOString().slice(0, 10)}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      cleanupRecording();
      recordNotice.value = '录屏已保存为 .webm 视频文件';
    };

    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      } else {
        cleanupRecording();
      }
    });

    recordSeconds.value = 0;
    isRecording.value = true;
    mediaRecorder.start(500);
    recordTimer = setInterval(() => {
      recordSeconds.value += 1;
    }, 1000);
  } catch {
    cleanupRecording();
    recordNotice.value = '已取消屏幕共享或浏览器未授予录屏权限';
  }
}

function handleExitClick() {
  emit('exit-session');
  recordNotice.value = '已重置至省级全档案默认视图';
}

onBeforeUnmount(() => {
  cleanupRecording();
});
</script>

<template>
  <header class="relative shrink-0 z-30 select-none">
    <!-- 主顶栏（按 2422:128 原比例还原顶部切图，两侧控制条居中于上翼带） -->
    <div
      :class="[
        'relative w-full aspect-[2422/128] min-h-[56px] px-4 bg-[length:100%_100%] bg-no-repeat bg-top pointer-events-none',
        activeLevel < 3 && !recordNotice ? 'xl:-mb-[2.3vw]' : '',
      ]"
      style="background-image: url('/assets/aistudio/___2x_ce0e3c3b.png')"
    >
      <h1 class="sr-only">吉农全档 吉林省高标准农田建设全档案大屏</h1>

      <div class="w-full h-[52%] flex items-center justify-between gap-2 pointer-events-auto">
        <!-- 左侧区域层级（吉林省(一级)及下钻面包屑） -->
        <div class="flex items-center gap-1.5 min-w-0 z-10">
          <button
            type="button"
            :class="[
              'text-[12px] tracking-wide transition-colors whitespace-nowrap cursor-pointer',
              activeLevel === 1
                ? 'text-[#D6FFF7] font-medium'
                : 'text-[#89CEC2] hover:text-[#D6FFF7]',
            ]"
            @click="emit('go-back-province')"
          >
            吉林省(一级)
          </button>

          <template v-if="activeLevel >= 2 && selectedCity">
            <ChevronRight class="w-3 h-3 text-[#4BD2BA] shrink-0" aria-hidden="true" />
            <button
              type="button"
              :class="[
                'text-[12px] transition-colors whitespace-nowrap cursor-pointer',
                activeLevel === 2
                  ? 'text-[#39F8D3] font-semibold'
                  : 'text-[#89CEC2] hover:text-[#D6FFF7]',
              ]"
              @click="emit('go-back-city')"
            >
              {{ selectedCity }}(二级)
            </button>
          </template>

          <template v-if="activeLevel === 3 && selectedCounty">
            <ChevronRight class="w-3 h-3 text-[#4BD2BA] shrink-0" aria-hidden="true" />
            <span class="text-[12px] font-semibold text-[#64FFE2] whitespace-nowrap">
              {{ selectedCounty }}(三级)
            </span>
          </template>

          <button
            v-if="activeLevel >= 2"
            type="button"
            class="ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium sci-action-btn rounded-[2px] whitespace-nowrap cursor-pointer"
            @click="emit('go-back-province')"
          >
            <RotateCcw class="w-2.5 h-2.5" aria-hidden="true" />
            <span>返回全省</span>
          </button>
        </div>

        <!-- 右侧：开始录屏 + 姓名与角色文字（不展开） + 退出 -->
        <div class="flex items-center gap-3.5 shrink-0 z-10">
          <button
            type="button"
            data-testid="screen-record-btn"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-0.5 text-[11px] font-medium rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer',
              isRecording
                ? 'bg-rose-700/90 border-rose-400 text-white hover:bg-rose-600'
                : 'bg-[#052320]/85 border-[#29B69E]/75 text-[#E0FCF6] hover:border-[#4AFCE0] hover:text-white',
            ]"
            @click="toggleScreenRecording"
          >
            <Square v-if="isRecording" class="w-2.5 h-2.5 fill-current" aria-hidden="true" />
            <CircleDot v-if="isRecording" class="w-3 h-3 text-rose-200" aria-hidden="true" />
            <span>
              {{ isRecording ? `停止录屏 (${formatDuration(recordSeconds)})` : '开始录屏' }}
            </span>
          </button>

          <!-- 右上角账号信息：仅显示姓名与角色文字，不展开 -->
          <div
            data-testid="account-info-text"
            class="inline-flex items-center gap-1.5 text-[12px] whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/__1645_2x_1__ef18c104.png"
              alt=""
              class="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span class="font-medium text-[#E9FFF9]">{{ currentAccount.name }}</span>
            <span class="px-2 py-0.5 text-[10px] font-medium rounded-full bg-[#104A3F]/90 border border-[#2AB39A]/60 text-[#72FDE1]">
              {{ currentAccount.roleLabel }}
            </span>
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1 text-[12px] text-[#C5EBE3] hover:text-[#6EFFDF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            @click="handleExitClick"
          >
            <img
              src="/assets/aistudio/__1645_2x_49a10996.png"
              alt=""
              class="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span>退出</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 录屏/系统提示消息 -->
    <div
      v-if="recordNotice"
      class="px-4 py-1 bg-[#031614]/95 border-b border-[#1E6B5F]/60 flex items-center justify-between text-[11px] text-[#7CFCE2]"
    >
      <span>{{ recordNotice }}</span>
      <button
        type="button"
        class="text-[#7DB3A9] hover:text-white cursor-pointer"
        @click="recordNotice = ''"
      >
        关闭提示
      </button>
    </div>

    <!-- 三级页面顶部筛选栏 -->
    <div
      v-if="activeLevel === 3"
      data-testid="level3-filter-bar"
      class="px-4 py-1.5 bg-[#031413]/95 border-b border-[#1E6B5F]/70 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="text-[11px] font-semibold text-[#5FFCE0] whitespace-nowrap shrink-0">
          县级档案筛选（{{ selectedCity }} · {{ selectedCounty }}）：
        </span>

        <div class="flex items-center gap-1.5">
          <label for="l3-project" class="text-[11px] text-[#8AC4B9] whitespace-nowrap">项目</label>
          <select
            id="l3-project"
            :value="activeProjectId ?? ''"
            class="px-2 py-0.5 text-[11px] bg-[#041B19] text-[#E6FAF5] border border-[#22796B] rounded focus:outline-none focus:border-[#39F8D3] max-w-[200px]"
            @change="emit('select-project-id', $event.target.value)"
          >
            <option v-for="proj in level3Projects" :key="proj.id" :value="proj.id">
              {{ proj.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-township" class="text-[11px] text-[#8AC4B9] whitespace-nowrap">乡镇</label>
          <select
            id="l3-township"
            :value="level3Filters.township"
            class="px-2 py-0.5 text-[11px] bg-[#041B19] text-[#E6FAF5] border border-[#22796B] rounded focus:outline-none focus:border-[#39F8D3]"
            @change="emit('update-level3-filter', 'township', $event.target.value)"
          >
            <option value="ALL">全部乡镇</option>
            <option v-for="tw in townshipOptions" :key="tw" :value="tw">
              {{ tw }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-section" class="text-[11px] text-[#8AC4B9] whitespace-nowrap">标段</label>
          <select
            id="l3-section"
            :value="level3Filters.sectionId"
            class="px-2 py-0.5 text-[11px] bg-[#041B19] text-[#E6FAF5] border border-[#22796B] rounded focus:outline-none focus:border-[#39F8D3] max-w-[180px]"
            @change="emit('update-level3-filter', 'sectionId', $event.target.value)"
          >
            <option value="ALL">全部标段</option>
            <option v-for="sec in sectionOptions" :key="sec.id" :value="sec.id">
              {{ sec.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-category" class="text-[11px] text-[#8AC4B9] whitespace-nowrap">工程类型</label>
          <select
            id="l3-category"
            :value="level3Filters.category"
            class="px-2 py-0.5 text-[11px] bg-[#041B19] text-[#E6FAF5] border border-[#22796B] rounded focus:outline-none focus:border-[#39F8D3]"
            @change="emit('update-level3-filter', 'category', $event.target.value)"
          >
            <option value="ALL">全部工程</option>
            <option v-for="cat in categoryOptions" :key="cat" :value="cat">
              {{ cat }}
            </option>
          </select>
        </div>
      </div>

      <button
        type="button"
        class="px-2 py-0.5 text-[11px] sci-action-btn rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('reset-level3-filters')"
      >
        重置筛选
      </button>
    </div>
  </header>
</template>
