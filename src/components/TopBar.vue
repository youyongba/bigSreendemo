<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { CircleDot, RotateCcw, Square, UserCircle2, Video } from 'lucide-vue-next';

const props = defineProps({
  activeLevel: { type: Number, required: true }, // 1 | 2 | 3
  accountRole: { type: String, default: 'province' }, // 'province' | 'city' | 'county'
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

onBeforeUnmount(() => {
  cleanupRecording();
});
</script>

<template>
  <header class="bg-[#0B1426] border-b border-slate-800 shrink-0 relative z-30">
    <!-- 主顶栏 -->
    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-2">
      <!-- 品牌名称 -->
      <div class="flex items-baseline gap-2 min-w-0 shrink-0">
        <h1 class="text-lg font-bold tracking-wider text-slate-50 whitespace-nowrap shrink-0">
          吉农全档
        </h1>
        <span class="hidden md:inline text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
          吉林省高标准农田建设全档案大屏
        </span>
      </div>

      <!-- 区域返回 + 录屏功能 + 账号姓名与角色文字链（不展开） -->
      <div class="flex items-center gap-3 shrink-0">
        <button
          v-if="activeLevel === 3 && selectedCity"
          type="button"
          class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-sky-300 bg-sky-950/60 border border-sky-700/50 rounded-md hover:bg-sky-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          @click="emit('go-back-city')"
        >
          <RotateCcw class="w-3 h-3" aria-hidden="true" />
          <span>返回{{ selectedCity }}</span>
        </button>
        <button
          v-if="activeLevel >= 2"
          type="button"
          class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-sky-300 bg-sky-950/60 border border-sky-700/50 rounded-md hover:bg-sky-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          @click="emit('go-back-province')"
        >
          <RotateCcw class="w-3 h-3" aria-hidden="true" />
          <span>返回全省</span>
        </button>

        <!-- 录屏功能按钮 -->
        <button
          type="button"
          data-testid="screen-record-btn"
          :class="[
            'inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer',
            isRecording
              ? 'bg-rose-600 border-rose-500 text-white hover:bg-rose-500'
              : 'bg-[#111F38] border-slate-700 text-slate-200 hover:border-sky-500 hover:text-sky-300',
          ]"
          @click="toggleScreenRecording"
        >
          <Square v-if="isRecording" class="w-3 h-3 fill-current" aria-hidden="true" />
          <CircleDot v-if="isRecording" class="w-3 h-3 text-rose-200" aria-hidden="true" />
          <Video v-else class="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          <span>
            {{ isRecording ? `停止录屏 (${formatDuration(recordSeconds)})` : '开始录屏' }}
          </span>
        </button>

        <!-- 右上角账号信息：仅显示姓名与角色文字，不展开 -->
        <div
          data-testid="account-info-text"
          class="inline-flex items-center gap-1.5 pl-1 text-xs whitespace-nowrap shrink-0"
        >
          <UserCircle2 class="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <span class="font-medium text-slate-100">{{ currentAccount.name }}</span>
          <span class="text-slate-500" aria-hidden="true">·</span>
          <span class="text-sky-300 font-medium">{{ currentAccount.roleLabel }}</span>
        </div>
      </div>
    </div>

    <!-- 录屏提示消息 -->
    <div
      v-if="recordNotice"
      class="px-4 py-1 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-[11px] text-amber-300"
    >
      <span>{{ recordNotice }}</span>
      <button
        type="button"
        class="text-slate-400 hover:text-slate-200 cursor-pointer"
        @click="recordNotice = ''"
      >
        关闭提示
      </button>
    </div>

    <!-- 三级页面顶部筛选栏（参考高标三级页） -->
    <div
      v-if="activeLevel === 3"
      data-testid="level3-filter-bar"
      class="px-4 py-1.5 bg-[#091223] border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div class="flex flex-wrap items-center gap-2.5">
        <span class="text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0">
          县级档案筛选（{{ selectedCity }} · {{ selectedCounty }}）：
        </span>

        <div class="flex items-center gap-1.5">
          <label for="l3-project" class="text-[11px] text-slate-400 whitespace-nowrap">项目</label>
          <select
            id="l3-project"
            :value="activeProjectId ?? ''"
            class="px-2 py-0.5 text-[11px] bg-[#08101E] text-slate-100 border border-slate-700 rounded focus:outline-none focus:border-sky-500 max-w-[200px]"
            @change="emit('select-project-id', $event.target.value)"
          >
            <option v-for="proj in level3Projects" :key="proj.id" :value="proj.id">
              {{ proj.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-township" class="text-[11px] text-slate-400 whitespace-nowrap">乡镇</label>
          <select
            id="l3-township"
            :value="level3Filters.township"
            class="px-2 py-0.5 text-[11px] bg-[#08101E] text-slate-100 border border-slate-700 rounded focus:outline-none focus:border-sky-500"
            @change="emit('update-level3-filter', 'township', $event.target.value)"
          >
            <option value="ALL">全部乡镇</option>
            <option v-for="tw in townshipOptions" :key="tw" :value="tw">
              {{ tw }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-section" class="text-[11px] text-slate-400 whitespace-nowrap">标段</label>
          <select
            id="l3-section"
            :value="level3Filters.sectionId"
            class="px-2 py-0.5 text-[11px] bg-[#08101E] text-slate-100 border border-slate-700 rounded focus:outline-none focus:border-sky-500 max-w-[180px]"
            @change="emit('update-level3-filter', 'sectionId', $event.target.value)"
          >
            <option value="ALL">全部标段</option>
            <option v-for="sec in sectionOptions" :key="sec.id" :value="sec.id">
              {{ sec.name }}
            </option>
          </select>
        </div>

        <div class="flex items-center gap-1.5">
          <label for="l3-category" class="text-[11px] text-slate-400 whitespace-nowrap">工程类型</label>
          <select
            id="l3-category"
            :value="level3Filters.category"
            class="px-2 py-0.5 text-[11px] bg-[#08101E] text-slate-100 border border-slate-700 rounded focus:outline-none focus:border-sky-500"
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
        class="px-2 py-0.5 text-[11px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        @click="emit('reset-level3-filters')"
      >
        重置筛选
      </button>
    </div>
  </header>
</template>
