<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import {
  Camera,
  MapPin,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Route,
  Video,
  VideoOff,
  X,
} from 'lucide-vue-next';
import { buildSupervisorTrackData } from '../../utils/dashboardCalculations.js';

const props = defineProps({
  actionState: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close']);

const activeMode = ref('call');
const callSeconds = ref(0);
const isMuted = ref(false);
const isCameraOff = ref(false);
const callEnded = ref(false);

const selectedRecorderIdx = ref(0);
const snapshots = ref([]);

const trackRange = ref('today');
const selectedWaypointIdx = ref(0);

let callTimer = null;

function stopCallTimer() {
  if (callTimer !== null) {
    clearInterval(callTimer);
    callTimer = null;
  }
}

function startCallTimer() {
  stopCallTimer();
  callSeconds.value = 0;
  callEnded.value = false;
  callTimer = setInterval(() => {
    callSeconds.value += 1;
  }, 1000);
}

watch(
  () => props.actionState,
  (next) => {
    if (!next) {
      stopCallTimer();
      return;
    }
    activeMode.value = next.mode || 'call';
    isMuted.value = false;
    isCameraOff.value = false;
    selectedRecorderIdx.value = 0;
    snapshots.value = [];
    trackRange.value = 'today';
    selectedWaypointIdx.value = 0;
    if (activeMode.value === 'call') {
      startCallTimer();
    } else {
      stopCallTimer();
    }
  },
  { immediate: true }
);

watch(activeMode, (mode) => {
  if (!props.actionState) return;
  if (mode === 'call') {
    startCallTimer();
  } else {
    stopCallTimer();
  }
});

onBeforeUnmount(() => {
  stopCallTimer();
});

const person = computed(() => props.actionState?.person ?? null);

const formattedDuration = computed(() => {
  const mins = String(Math.floor(callSeconds.value / 60)).padStart(2, '0');
  const secs = String(callSeconds.value % 60).padStart(2, '0');
  return `${mins}:${secs}`;
});

const recorderList = computed(() => {
  if (!person.value) return [];
  const points = person.value.recorderPoints ?? [];
  if (points.length > 0) return points;
  return [
    {
      name: `${person.value.projectName} 监理随身记录仪`,
      township: person.value.county ?? person.value.city ?? '项目区',
      coords: person.value.coords ?? [125.32, 43.88],
      online: true,
      deviceCode: `REC-${String(person.value.id ?? '01').toUpperCase()}`,
    },
  ];
});

const activeRecorder = computed(
  () => recorderList.value[selectedRecorderIdx.value] ?? recorderList.value[0] ?? null
);

function handleCaptureSnapshot() {
  if (!person.value || !activeRecorder.value) return;
  const now = new Date();
  const timeStr = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  snapshots.value.unshift({
    id: `${Date.now()}-${snapshots.value.length}`,
    time: timeStr,
    device: activeRecorder.value.name,
    deviceCode: activeRecorder.value.deviceCode,
    township: activeRecorder.value.township,
  });
}

const trackData = computed(() =>
  buildSupervisorTrackData(person.value, trackRange.value)
);

const svgTrackPoints = computed(() => {
  const wps = trackData.value.waypoints;
  if (wps.length === 0) return [];
  const lngs = wps.map((w) => Number(w.coords?.[0] ?? 125.32));
  const lats = wps.map((w) => Number(w.coords?.[1] ?? 43.88));
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const spanLng = Math.max(0.01, maxLng - minLng);
  const spanLat = Math.max(0.01, maxLat - minLat);

  return wps.map((w, idx) => {
    const x = 44 + ((Number(w.coords?.[0] ?? minLng) - minLng) / spanLng) * 292;
    const y = 176 - ((Number(w.coords?.[1] ?? minLat) - minLat) / spanLat) * 132;
    return {
      ...w,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      idx,
    };
  });
});

const svgPolylinePoints = computed(() =>
  svgTrackPoints.value.map((p) => `${p.x},${p.y}`).join(' ')
);

const activeWaypoint = computed(
  () => svgTrackPoints.value[selectedWaypointIdx.value] ?? svgTrackPoints.value[0] ?? null
);

function handleHangup() {
  callEnded.value = true;
  stopCallTimer();
}

function handleReconnect() {
  startCallTimer();
}
</script>

<template>
  <div
    v-if="actionState && person"
    role="dialog"
    aria-modal="true"
    aria-labelledby="supervisor-action-title"
    data-testid="supervisor-action-modal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#010807]/80 backdrop-blur-sm p-4"
  >
    <div class="w-full max-w-3xl sci-card rounded-[6px] overflow-hidden">
      <header class="flex items-start justify-between gap-3 px-4 py-2.5 border-b border-[#1A6256]/70 bg-[#041B19]/90">
        <div class="flex-1 min-w-0">
          <div class="sci-header-bar h-[26px] pl-6 pr-3 flex items-center gap-2">
            <h2
              id="supervisor-action-title"
              class="text-[13px] font-bold text-[#F0FFFC] tracking-wide truncate"
            >
              {{ person.name }} · {{ person.role }}
            </h2>
            <span class="px-1.5 py-0.2 text-[10px] rounded-[2px] bg-[#0B463D] text-[#6DFCE0] border border-[#2CB59B]/50 shrink-0">
              {{ person.city }}{{ person.county ? ` · ${person.county}` : '' }}
            </span>
          </div>
          <p class="text-[11px] text-[#9BD5CA] mt-1 pl-1 truncate">
            {{ person.projectName }} ｜ {{ person.org }}
          </p>
        </div>

        <button
          type="button"
          aria-label="关闭监理调度窗口"
          data-testid="supervisor-modal-close"
          class="p-1.5 text-[#78C7B8] hover:text-[#F0FFFC] rounded hover:bg-[#0B3731] border border-transparent hover:border-[#2AA590]/60 transition-colors cursor-pointer shrink-0"
          @click="emit('close')"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <div class="px-5 pt-3 pb-2 border-b border-[#164C44]/75 bg-[#031715] flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1 p-1 bg-[#021210] border border-[#1B5C52]/80 rounded-[4px]">
          <button
            type="button"
            data-testid="modal-mode-call"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
              activeMode === 'call'
                ? 'bg-[#084A52] border-[#38DDF8]/70 text-[#ECFFFD] font-medium'
                : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
            ]"
            @click="activeMode = 'call'"
          >
            <Video class="w-3.5 h-3.5" aria-hidden="true" />
            <span>视频通话</span>
          </button>
          <button
            type="button"
            data-testid="modal-mode-live"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
              activeMode === 'live'
                ? 'bg-[#0F6959] border-[#42FAD7]/70 text-[#F0FFFC] font-medium'
                : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
            ]"
            @click="activeMode = 'live'"
          >
            <Camera class="w-3.5 h-3.5" aria-hidden="true" />
            <span>实时视频</span>
          </button>
          <button
            type="button"
            data-testid="modal-mode-track"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-[2px] border transition-colors cursor-pointer',
              activeMode === 'track'
                ? 'bg-[#3D2E0B] border-[#F5C74D]/70 text-[#FFE8A3] font-medium'
                : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
            ]"
            @click="activeMode = 'track'"
          >
            <Route class="w-3.5 h-3.5" aria-hidden="true" />
            <span>查寻轨迹</span>
          </button>
        </div>

        <div class="text-[11px] text-[#8AC4B9] font-mono-num">
          履职打卡：<span class="text-[#45FAD7] font-semibold">{{ person.actualCheckIns }}/{{ person.requiredDays }}天</span>
          （{{ person.rate }}%）
        </div>
      </div>

      <!-- 模式一：视频通话 -->
      <div
        v-if="activeMode === 'call'"
        data-testid="supervisor-call-view"
        class="p-5 flex flex-col gap-3"
      >
        <div class="relative h-64 rounded-[5px] border border-[#1C6A5D]/85 bg-gradient-to-br from-[#031614] via-[#062722] to-[#031311] overflow-hidden flex items-center justify-center">
          <div class="absolute inset-0 opacity-20 bg-[radial-gradient(#3cf7d2_1px,transparent_1px)] [background-size:18px_18px]" />

          <div class="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 rounded-[3px] bg-[#021210]/90 border border-[#1E7566]/80 text-[11px]">
            <span
              :class="[
                'w-2 h-2 rounded-full',
                callEnded ? 'bg-[#5B8F85]' : 'bg-[#3CF7B9] animate-pulse',
              ]"
            />
            <span class="text-[#E6FAF5]">
              {{ callEnded ? '通话已结束' : '加密音视频连线中' }}
            </span>
            <span class="font-num text-[12px] text-[#5EE7FF]">{{ formattedDuration }}</span>
          </div>

          <div class="relative z-10 flex flex-col items-center text-center px-4">
            <div class="w-16 h-16 rounded-full bg-[#094137]/80 border border-[#42FAD7]/65 shadow-[0_0_18px_rgba(66,250,215,0.25)] flex items-center justify-center text-xl font-bold text-[#6DFCE0] mb-2">
              {{ person.name.slice(0, 1) }}
            </div>
            <div class="text-sm font-semibold text-[#F0FFFC]">
              {{ person.name }}（{{ person.role }}）
            </div>
            <div class="text-xs text-[#8AC4B9] mt-1">
              {{ callEnded ? '本次现场监理调度视频通话已挂断，通话时长 ' + formattedDuration : '正在同步施工现场旁站画面与语音对讲…' }}
            </div>
          </div>

          <div class="absolute bottom-3 right-3 w-36 h-20 rounded-[4px] border border-[#1E7566]/85 bg-[#031513]/95 p-2 flex flex-col justify-between text-[10px]">
            <div class="flex items-center justify-between text-[#CBEFE6]">
              <span>指挥端画面</span>
              <span :class="isCameraOff ? 'text-rose-400' : 'text-[#45FAD7]'">
                {{ isCameraOff ? '已关闭' : '正常' }}
              </span>
            </div>
            <div class="text-[#7FB9AE] truncate">
              {{ isMuted ? '麦克风已静音' : '语音通道开启' }}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="callEnded"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-[#1E6E61] bg-[#041A18] text-xs text-[#DFFCF6] hover:border-[#42FAD7] disabled:opacity-40 cursor-pointer"
              @click="isMuted = !isMuted"
            >
              <MicOff v-if="isMuted" class="w-3.5 h-3.5 text-[#FFD166]" aria-hidden="true" />
              <Mic v-else class="w-3.5 h-3.5 text-[#45FAD7]" aria-hidden="true" />
              <span>{{ isMuted ? '取消静音' : '静音麦克风' }}</span>
            </button>
            <button
              type="button"
              :disabled="callEnded"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] border border-[#1E6E61] bg-[#041A18] text-xs text-[#DFFCF6] hover:border-[#42FAD7] disabled:opacity-40 cursor-pointer"
              @click="isCameraOff = !isCameraOff"
            >
              <VideoOff v-if="isCameraOff" class="w-3.5 h-3.5 text-[#FFD166]" aria-hidden="true" />
              <Video v-else class="w-3.5 h-3.5 text-[#5EE7FF]" aria-hidden="true" />
              <span>{{ isCameraOff ? '开启摄像头' : '关闭摄像头' }}</span>
            </button>
          </div>

          <div class="flex items-center gap-2">
            <button
              v-if="callEnded"
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] sci-action-btn text-xs font-medium cursor-pointer"
              @click="handleReconnect"
            >
              <Video class="w-3.5 h-3.5" aria-hidden="true" />
              <span>重新连线</span>
            </button>
            <button
              v-else
              type="button"
              data-testid="supervisor-hangup-btn"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] bg-rose-700/90 hover:bg-rose-600 border border-rose-400/60 text-xs font-medium text-white cursor-pointer"
              @click="handleHangup"
            >
              <PhoneOff class="w-3.5 h-3.5" aria-hidden="true" />
              <span>挂断通话</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 模式二：实时视频 -->
      <div
        v-else-if="activeMode === 'live'"
        data-testid="supervisor-live-view"
        class="p-5 flex flex-col gap-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="(rec, idx) in recorderList"
              :key="rec.deviceCode || rec.name"
              type="button"
              :class="[
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-[11px] border transition-colors cursor-pointer',
                selectedRecorderIdx === idx
                  ? 'bg-[#0C4F43]/85 border-[#42FAD7]/70 text-[#E6FAF5]'
                  : 'bg-[#041A18] border-[#195E53] text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="selectedRecorderIdx = idx"
            >
              <span
                :class="[
                  'w-1.5 h-1.5 rounded-full',
                  rec.online ? 'bg-[#3CF7B9]' : 'bg-[#5B8F85]',
                ]"
              />
              <span>{{ rec.name }}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="supervisor-capture-btn"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-semibold text-[#021412] bg-gradient-to-r from-[#2EE6B8] to-[#52FFE1] hover:brightness-110 cursor-pointer"
            @click="handleCaptureSnapshot"
          >
            <Camera class="w-3.5 h-3.5" aria-hidden="true" />
            <span>抓拍留档</span>
          </button>
        </div>

        <div
          v-if="activeRecorder"
          class="relative h-56 rounded-[5px] border border-[#1C6A5D]/85 bg-[#031513] overflow-hidden flex flex-col justify-between p-3.5"
        >
          <div class="absolute inset-0 opacity-25 bg-[linear-gradient(to_right,#155248_1px,transparent_1px),linear-gradient(to_bottom,#155248_1px,transparent_1px)] [background-size:28px_28px]" />
          <div class="relative z-10 flex items-center justify-between text-[11px]">
            <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#021210]/90 border border-[#1E7566]/80 text-[#E6FAF5]">
              <Radio
                :class="['w-3.5 h-3.5', activeRecorder.online ? 'text-[#3CF7B9] animate-pulse' : 'text-[#5B8F85]']"
                aria-hidden="true"
              />
              <span>{{ activeRecorder.online ? 'LIVE 实时视频流 · 1080P 25fps' : '设备当前离线 · 显示最近回传帧' }}</span>
            </div>
            <span class="font-mono-num text-[#66E5FF] bg-[#021210]/90 px-2 py-0.5 rounded-[3px] border border-[#195E53]">
              {{ activeRecorder.deviceCode }}
            </span>
          </div>

          <div class="relative z-10 text-center my-auto">
            <div class="text-sm font-semibold text-[#F0FFFC]">
              {{ activeRecorder.name }}
            </div>
            <div class="text-xs text-[#8AC4B9] mt-1">
              责任监理：{{ person.name }} ｜ 所在区域：{{ activeRecorder.township }}
            </div>
          </div>

          <div class="relative z-10 flex items-center justify-between text-[10px] text-[#7FB9AE] font-mono-num">
            <span>
              坐标：{{ Number(activeRecorder.coords?.[0] ?? 125.32).toFixed(4) }}°E,
              {{ Number(activeRecorder.coords?.[1] ?? 43.88).toFixed(4) }}°N
            </span>
            <span>旁站监督实时通道</span>
          </div>
        </div>

        <div class="bg-[#041A18]/90 border border-[#185B50]/80 rounded-[4px] p-2.5">
          <div class="flex items-center justify-between text-[11px] mb-1.5">
            <span class="text-[#D6FFF7] font-medium">实时视频抓拍留档记录</span>
            <span class="text-[#8AC4B9] font-mono-num">已留档 {{ snapshots.length }} 张</span>
          </div>
          <div
            v-if="snapshots.length === 0"
            class="text-[11px] text-[#6CA398] py-1"
          >
            点击右上角“抓拍留档”可保存当前实时监控画面至监理旁站台账。
          </div>
          <div
            v-else
            class="flex flex-col gap-1 max-h-24 overflow-y-auto panel-scroll"
          >
            <div
              v-for="shot in snapshots"
              :key="shot.id"
              class="flex items-center justify-between text-[11px] px-2 py-1 rounded-[3px] bg-[#062420] border border-[#1B6458]/80"
            >
              <span class="text-[#E6FAF5] truncate">
                {{ shot.device }}（{{ shot.township }}）
              </span>
              <span class="font-mono-num text-[#45FAD7] shrink-0 ml-2">
                {{ shot.time }} 已归档
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 模式三：查寻轨迹 -->
      <div
        v-else
        data-testid="supervisor-track-view"
        class="p-5 flex flex-col gap-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1 p-0.5 bg-[#031614] border border-[#1B5C52]/80 rounded-[4px]">
            <button
              v-for="tab in [
                { key: 'today', label: '今日轨迹' },
                { key: '3days', label: '近3日' },
                { key: 'week', label: '本周' },
              ]"
              :key="tab.key"
              type="button"
              :data-testid="`track-range-${tab.key}`"
              :class="[
                'px-2.5 py-1 text-[11px] rounded-[2px] border cursor-pointer transition-colors',
                trackRange === tab.key
                  ? 'bg-[#3D2E0B] border-[#F5C74D]/70 text-[#FFE8A3] font-medium'
                  : 'border-transparent text-[#85BFB4] hover:text-[#E6FAF5]',
              ]"
              @click="trackRange = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="flex items-center gap-3 text-[11px] font-mono-num">
            <span class="text-[#CBEFE6]">
              巡检里程：<strong class="text-[#FFD166]">{{ trackData.totalDistanceKm }} km</strong>
            </span>
            <span class="text-[#CBEFE6]">
              打卡点位：<strong class="text-[#45FAD7]">{{ trackData.waypoints.length }} 处</strong>
            </span>
            <span class="text-[#7FB9AE]">
              时段：{{ trackData.startTime }} ~ {{ trackData.endTime }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div class="md:col-span-6 rounded-[4px] border border-[#195E53]/80 bg-[#041A18]/90 p-2.5 flex flex-col">
            <div class="text-[11px] text-[#D6FFF7] font-medium mb-1.5 flex items-center justify-between">
              <span>空间巡检轨迹示意图</span>
              <span
                v-if="activeWaypoint"
                class="text-[10px] text-[#FFD166] truncate max-w-[180px]"
              >
                当前：#{{ activeWaypoint.seq }} {{ activeWaypoint.label }}
              </span>
            </div>
            <svg
              viewBox="0 0 380 210"
              class="w-full h-48 rounded-[3px] bg-[#031311] border border-[#154D44]/85"
              role="img"
              aria-label="监理人员巡检轨迹图"
            >
              <g stroke="#144A41" stroke-width="1" stroke-dasharray="3 3">
                <line x1="20" y1="55" x2="360" y2="55" />
                <line x1="20" y1="105" x2="360" y2="105" />
                <line x1="20" y1="155" x2="360" y2="155" />
                <line x1="95" y1="15" x2="95" y2="195" />
                <line x1="190" y1="15" x2="190" y2="195" />
                <line x1="285" y1="15" x2="285" y2="195" />
              </g>
              <polyline
                v-if="svgPolylinePoints"
                :points="svgPolylinePoints"
                fill="none"
                stroke="#42FAD7"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <g
                v-for="pt in svgTrackPoints"
                :key="pt.id"
                class="cursor-pointer"
                @click="selectedWaypointIdx = pt.idx"
              >
                <circle
                  :cx="pt.x"
                  :cy="pt.y"
                  :r="selectedWaypointIdx === pt.idx ? 10 : 7.5"
                  :fill="selectedWaypointIdx === pt.idx ? '#F5C74D' : '#18C79F'"
                  stroke="#031311"
                  stroke-width="2"
                />
                <text
                  :x="pt.x"
                  :y="pt.y + 3.5"
                  text-anchor="middle"
                  :fill="selectedWaypointIdx === pt.idx ? '#031311' : '#ffffff'"
                  font-size="9"
                  font-weight="700"
                >
                  {{ pt.seq }}
                </text>
              </g>
            </svg>
          </div>

          <div class="md:col-span-6 rounded-[4px] border border-[#195E53]/80 bg-[#041A18]/90 p-2.5 flex flex-col">
            <div class="text-[11px] text-[#D6FFF7] font-medium mb-1.5">
              巡检打卡节点明细
            </div>
            <div class="flex flex-col gap-1.5 max-h-48 overflow-y-auto panel-scroll pr-1">
              <button
                v-for="pt in svgTrackPoints"
                :key="pt.id"
                type="button"
                :class="[
                  'w-full text-left px-2.5 py-1.5 rounded-[3px] border transition-colors cursor-pointer',
                  selectedWaypointIdx === pt.idx
                    ? 'bg-[#2E240B]/70 border-[#F5C74D]/65'
                    : 'bg-[#031614] border-[#164E45]/80 hover:border-[#2AA590]/80',
                ]"
                @click="selectedWaypointIdx = pt.idx"
              >
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="font-medium text-[#E6FAF5] truncate">
                    #{{ pt.seq }} {{ pt.label }}
                  </span>
                  <span class="font-mono-num text-[#FFD166] shrink-0">
                    {{ pt.timeLabel }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2 text-[10px] text-[#8AC4B9] mt-0.5">
                  <span class="truncate">{{ pt.action }}</span>
                  <span class="inline-flex items-center gap-0.5 text-[#45FAD7] shrink-0">
                    <MapPin class="w-2.5 h-2.5" aria-hidden="true" />
                    {{ pt.status }}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
