<template>
  <div
    v-if="person"
    class="fixed inset-0 z-[1100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    @click.self="handleClose"
  >
    <div
      role="dialog"
      aria-modal="true"
      data-testid="recorder-modal"
      :aria-label="mode === 'live' ? `实时视频：${person.name}` : `视频通话：${person.name}`"
      class="sci-card w-full max-w-[680px] overflow-hidden rounded-[6px] text-[#E6FAF5]"
    >
      <!-- Header -->
      <div class="border-b border-[#1A6256]/70 px-3 pb-2 pt-2.5">
        <div class="flex items-center justify-between gap-3">
          <div class="sci-header-bar flex h-[28px] min-w-0 flex-1 items-center pl-6 pr-2.5">
            <h3 class="truncate text-[13.5px] font-bold tracking-wide text-[#F0FFFC]">
              {{ mode === 'live' ? '执法记录仪实时视频' : '执法记录仪视频通话' }} · {{ person.name }}
            </h3>
          </div>
          <button
            type="button"
            aria-label="关闭视频窗口"
            class="cursor-pointer rounded p-1 text-[#7CCFC0] transition hover:bg-[#0B3530] hover:text-white"
            @click="handleClose"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
        <p class="mt-1 px-1 text-[11px] text-[#84BDB3] tabular-nums">
          {{ person.role }} · {{ person.unit }} · 设备 {{ person.deviceId }}
        </p>
      </div>

      <!-- Video Viewport -->
      <div class="relative aspect-video w-full overflow-hidden bg-[#020c0a]">
        <img
          :src="resolveExpoMedia(person.feedKey)"
          :alt="`${person.name} 现场画面`"
          class="h-full w-full object-cover"
          :class="{ 'opacity-25': callEnded }"
        />
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/45" />

        <!-- Overlay Metadata -->
        <div class="absolute left-3 top-3 flex items-center gap-2 rounded bg-black/60 px-2.5 py-1 text-[11px] text-emerald-100 tabular-nums">
          <span
            class="inline-block h-2 w-2 rounded-full"
            :class="callEnded ? 'bg-slate-400' : 'bg-emerald-400'"
          />
          <span>{{ mode === 'live' ? '演示通道 · 模拟实时流' : callEnded ? '通话已结束' : `通话中 · ${elapsedText}` }}</span>
          <span class="text-emerald-200/70">{{ clockText }}</span>
        </div>

        <!-- Local preview PIP in call mode -->
        <div
          v-if="mode === 'call' && !callEnded"
          class="absolute bottom-3 right-3 h-24 w-36 overflow-hidden rounded border border-emerald-400/50 bg-[#041411]"
        >
          <video
            v-if="hasLocalStream && !cameraOff"
            ref="localVideoEl"
            autoplay
            muted
            playsinline
            class="h-full w-full object-cover"
          />
          <div v-else class="flex h-full w-full items-center justify-center px-2 text-center text-[10px] text-emerald-200/70">
            {{ cameraOff ? '本地画面已关闭' : '本地模拟回传' }}
          </div>
        </div>

        <div
          v-if="callEnded"
          data-testid="call-ended-banner"
          class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center"
        >
          <PhoneOff class="h-8 w-8 text-rose-400" />
          <p class="text-sm font-medium text-emerald-50">{{ endedReason }}</p>
          <p class="text-xs text-emerald-200/65">本地媒体轨道与连接会话已释放</p>
        </div>
      </div>

      <!-- Fallback notice / Snapshot strip -->
      <div v-if="mediaFallbackNote && mode === 'call' && !callEnded" class="border-t border-emerald-500/15 bg-amber-500/10 px-4 py-1.5 text-[11px] text-amber-200">
        {{ mediaFallbackNote }}
      </div>
      <div v-if="snapshots.length" class="flex items-center gap-2 border-t border-emerald-500/20 bg-[#03120f] px-4 py-2">
        <span class="shrink-0 text-[11px] text-emerald-200/70">本次抓拍：</span>
        <div class="flex gap-2 overflow-x-auto">
          <div v-for="snap in snapshots" :key="snap.id" class="flex shrink-0 items-center gap-1.5 rounded border border-emerald-500/25 bg-emerald-950/60 px-2 py-1 text-[10px] text-emerald-100 tabular-nums">
            <Camera class="h-3 w-3 text-emerald-400" />
            {{ snap.time }}
          </div>
        </div>
      </div>

      <!-- Controls -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#1A6256]/70 px-4 py-3">
        <div v-if="mode === 'live'" class="flex items-center gap-2">
          <button
            type="button"
            class="sci-action-btn inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs font-medium transition"
            @click="takeSnapshot"
          >
            <Camera class="h-3.5 w-3.5" />
            抓拍存证
          </button>
        </div>
        <div v-else class="flex flex-wrap items-center gap-2">
          <button
            v-if="!callEnded"
            type="button"
            class="sci-action-btn inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs transition"
            @click="toggleMute"
          >
            <MicOff v-if="muted" class="h-3.5 w-3.5 text-amber-300" />
            <Mic v-else class="h-3.5 w-3.5" />
            {{ muted ? '取消静音' : '静音' }}
          </button>
          <button
            v-if="!callEnded"
            type="button"
            class="sci-action-btn inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-xs transition"
            @click="toggleCamera"
          >
            <VideoOff v-if="cameraOff" class="h-3.5 w-3.5 text-amber-300" />
            <Video v-else class="h-3.5 w-3.5" />
            {{ cameraOff ? '开启画面' : '关闭画面' }}
          </button>
          <button
            v-if="!callEnded"
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-amber-400/45 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200 transition hover:bg-amber-500/20"
            @click="simulateRemoteHangup"
          >
            模拟远端挂断
          </button>
        </div>

        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 text-xs font-semibold transition"
          :class="
            mode === 'call' && !callEnded
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'sci-action-btn'
          "
          @click="handleClose"
        >
          <PhoneOff v-if="mode === 'call' && !callEnded" class="h-3.5 w-3.5" />
          {{ mode === 'call' && !callEnded ? '挂断通话' : '关闭窗口' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { Camera, Mic, MicOff, PhoneOff, Video, VideoOff, X } from 'lucide-vue-next';
import { resolveExpoMedia } from '../data/expoMedia.js';

const props = defineProps({
  person: { type: Object, default: null },
  mode: { type: String, default: 'live' }, // 'live' | 'call'
});

const emit = defineEmits(['close']);

const localVideoEl = ref(null);
const hasLocalStream = ref(false);
const mediaFallbackNote = ref('');
const muted = ref(false);
const cameraOff = ref(false);
const callEnded = ref(false);
const endedReason = ref('');
const elapsedSec = ref(0);
const clockText = ref('');
const snapshots = ref([]);

let localStream = null;
let tickTimer = null;

function formatClock() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const elapsedText = computed(() => {
  const m = String(Math.floor(elapsedSec.value / 60)).padStart(2, '0');
  const s = String(elapsedSec.value % 60).padStart(2, '0');
  return `${m}:${s}`;
});

function stopAllMedia() {
  if (localStream) {
    for (const track of localStream.getTracks()) {
      track.stop();
    }
    localStream = null;
  }
  if (localVideoEl.value) {
    localVideoEl.value.srcObject = null;
  }
  hasLocalStream.value = false;
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

async function initSession() {
  stopAllMedia();
  muted.value = false;
  cameraOff.value = false;
  callEnded.value = false;
  endedReason.value = '';
  elapsedSec.value = 0;
  snapshots.value = [];
  mediaFallbackNote.value = '';
  clockText.value = formatClock();

  if (!props.person) return;

  tickTimer = setInterval(() => {
    clockText.value = formatClock();
    if (props.mode === 'call' && !callEnded.value) {
      elapsedSec.value += 1;
    }
  }, 1000);

  if (props.mode === 'call') {
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        hasLocalStream.value = true;
        await nextTick();
        if (localVideoEl.value) {
          localVideoEl.value.srcObject = localStream;
        }
      } catch {
        mediaFallbackNote.value = '未检测到本地摄像头/麦克风或权限未授予，已切换为模拟通话通道。';
      }
    } else {
      mediaFallbackNote.value = '当前浏览器环境不支持本地媒体采集，已切换为模拟通话通道。';
    }
  }
}

function toggleMute() {
  muted.value = !muted.value;
  if (localStream) {
    for (const t of localStream.getAudioTracks()) t.enabled = !muted.value;
  }
}

function toggleCamera() {
  cameraOff.value = !cameraOff.value;
  if (localStream) {
    for (const t of localStream.getVideoTracks()) t.enabled = !cameraOff.value;
  }
}

function simulateRemoteHangup() {
  callEnded.value = true;
  endedReason.value = `${props.person?.name || '远端设备'} 已挂断通话`;
  stopAllMedia();
}

function takeSnapshot() {
  snapshots.value.unshift({
    id: `${Date.now()}-${snapshots.value.length}`,
    time: formatClock(),
  });
}

function handleClose() {
  stopAllMedia();
  emit('close');
}

watch(() => [props.person?.id, props.mode], initSession, { immediate: true });
onBeforeUnmount(stopAllMedia);
</script>
