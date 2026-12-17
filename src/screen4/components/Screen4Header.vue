<template>
  <header class="s4-header relative z-30 h-[62px] w-full shrink-0 select-none 2xl:h-[70px]">
    <!-- 翡翠科技梯形顶栏背景（矢量描边 + 光晕，不拉伸锯齿） -->
    <svg
      class="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1920 74"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="s4-hdr-wing" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#01150E" stop-opacity="0.96" />
          <stop offset="22%" stop-color="#032A1C" stop-opacity="0.94" />
          <stop offset="50%" stop-color="#064A31" stop-opacity="0.92" />
          <stop offset="78%" stop-color="#032A1C" stop-opacity="0.94" />
          <stop offset="100%" stop-color="#01150E" stop-opacity="0.96" />
        </linearGradient>
        <linearGradient id="s4-hdr-sideglow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#053B27" stop-opacity="0.7" />
          <stop offset="100%" stop-color="#13A86B" stop-opacity="0.38" />
        </linearGradient>
        <linearGradient id="s4-hdr-center" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#053B27" stop-opacity="0.94" />
          <stop offset="46%" stop-color="#0D8C5A" stop-opacity="0.92" />
          <stop offset="100%" stop-color="#2AF09E" stop-opacity="0.92" />
        </linearGradient>
        <linearGradient id="s4-hdr-line-l" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#169D66" stop-opacity="0.22" />
          <stop offset="68%" stop-color="#22D98E" stop-opacity="0.78" />
          <stop offset="100%" stop-color="#5EFFC2" stop-opacity="0.98" />
        </linearGradient>
        <linearGradient id="s4-hdr-line-r" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#5EFFC2" stop-opacity="0.98" />
          <stop offset="32%" stop-color="#22D98E" stop-opacity="0.78" />
          <stop offset="100%" stop-color="#169D66" stop-opacity="0.22" />
        </linearGradient>
        <radialGradient id="s4-hdr-flare" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1" />
          <stop offset="28%" stop-color="#8CFFD0" stop-opacity="0.88" />
          <stop offset="62%" stop-color="#28EB9A" stop-opacity="0.38" />
          <stop offset="100%" stop-color="#12B875" stop-opacity="0" />
        </radialGradient>
      </defs>

      <!-- 左右暗底长翼 -->
      <rect x="0" y="0" width="1920" height="44" fill="url(#s4-hdr-wing)" />
      <!-- 外层半透发光副翼 -->
      <polygon points="480,0 1440,0 1358,56 562,56" fill="url(#s4-hdr-sideglow)" />
      <polygon points="442,44 548,44 612,68 574,68" fill="#0D6E48" fill-opacity="0.32" />
      <polygon points="1478,44 1372,44 1308,68 1346,68" fill="#0D6E48" fill-opacity="0.32" />

      <!-- 居中主倒梯形铭牌 -->
      <polygon points="546,0 1374,0 1302,62 618,62" fill="url(#s4-hdr-center)" />
      <!-- 铭牌亮边描线 -->
      <polyline
        points="546,0 618,62 1302,62 1374,0"
        fill="none"
        stroke="#4DFAB6"
        stroke-opacity="0.82"
        stroke-width="1.4"
        vector-effect="non-scaling-stroke"
      />

      <!-- 左右延展细光边 -->
      <line x1="0" y1="44" x2="556" y2="44" stroke="url(#s4-hdr-line-l)" stroke-width="1.2" vector-effect="non-scaling-stroke" />
      <line x1="1364" y1="44" x2="1920" y2="44" stroke="url(#s4-hdr-line-r)" stroke-width="1.2" vector-effect="non-scaling-stroke" />
      <polyline
        points="492,44 542,67 608,67"
        fill="none"
        stroke="#27D990"
        stroke-opacity="0.55"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />
      <polyline
        points="1428,44 1378,67 1312,67"
        fill="none"
        stroke="#27D990"
        stroke-opacity="0.55"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />

      <!-- 底部两侧装饰短横刻度 -->
      <g fill="#45F5AE" fill-opacity="0.9">
        <polygon points="710,64 726,64 722,68 706,68" />
        <polygon points="732,64 748,64 744,68 728,68" />
        <polygon points="754,64 770,64 766,68 750,68" />
        <polygon points="1150,64 1166,64 1170,68 1154,68" />
        <polygon points="1172,64 1188,64 1192,68 1176,68" />
        <polygon points="1194,64 1210,64 1214,68 1198,68" />
      </g>

      <!-- 底部中央亮斑 -->
      <ellipse cx="960" cy="61" rx="118" ry="15" fill="url(#s4-hdr-flare)" />
      <rect x="916" y="60" width="88" height="2.8" rx="1.4" fill="#F2FFFA" fill-opacity="0.98" />
    </svg>

    <!-- 左侧：返回 + 视频/录屏图标 -->
    <div class="absolute left-0 top-0 z-10 flex h-[38px] items-center gap-5 pl-5 2xl:h-[42px] 2xl:pl-6">
      <button
        type="button"
        data-testid="s4-back-btn"
        class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#EFFFF8] transition-colors hover:text-[#63FFBF] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
        @click="$emit('back')"
      >
        <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#1EDB8F] text-[#021C14]">
          <ChevronLeft class="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
        </span>
        返回
      </button>

      <button
        type="button"
        data-testid="s4-record-btn"
        :aria-pressed="isRecording"
        :aria-label="isRecording ? '停止巡查录屏' : '开始巡查录屏'"
        :title="isRecording ? '点击停止巡查录屏' : '开启巡查录屏'"
        class="inline-flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
        :class="isRecording ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/55' : 'text-[#C8F5E4] hover:text-[#63FFBF]'"
        @click="$emit('toggle-record')"
      >
        <Video class="h-[17px] w-[17px] stroke-[1.75]" aria-hidden="true" />
        <span v-if="isRecording" class="whitespace-nowrap text-[11px] font-medium tabular-nums">录屏 {{ recordingClock }}</span>
      </button>
    </div>

    <!-- 居中主标题 -->
    <div class="s4-header-title-wrap pointer-events-none relative z-10 flex h-[50px] items-center justify-center 2xl:h-[56px]">
      <h1 class="whitespace-nowrap text-[22px] font-bold tracking-[0.09em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.48),0_0_22px_rgba(92,255,192,0.4)] xl:text-[26px] 2xl:text-[31px]">
        辽源市农田建设数字管理平台
      </h1>
    </div>

    <!-- 右侧：用户 + 管理台 + 退出 -->
    <div class="absolute right-0 top-0 z-10 flex h-[38px] items-center gap-4 pr-5 2xl:h-[42px] 2xl:pr-6">
      <div class="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-[#ECFFF8]">
        <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center text-[#1EDB8F]">
          <User class="h-4 w-4 fill-[#1EDB8F] text-[#1EDB8F]" aria-hidden="true" />
        </span>
        <span>谢春雨</span>
      </div>

      <button
        type="button"
        data-testid="s4-admin-btn"
        class="cursor-pointer whitespace-nowrap rounded-[4px] border border-[#34F0A2]/45 bg-[#0B9E5F] px-3 py-[3px] text-[12px] font-medium text-white transition-colors hover:bg-[#10B870] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#63FFBF]"
        @click="$emit('open-admin')"
      >
        管理台
      </button>

      <button
        type="button"
        data-testid="s4-logout-btn"
        class="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#EFFFF8] transition-colors hover:text-[#63FFBF] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
        @click="$emit('logout')"
      >
        <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#1EDB8F] text-[#021C14]">
          <Power class="h-3 w-3 stroke-[2.8]" aria-hidden="true" />
        </span>
        退出
      </button>
    </div>
  </header>
</template>

<script setup>
import { ChevronLeft, Power, User, Video } from 'lucide-vue-next';

defineProps({
  isRecording: { type: Boolean, default: false },
  recordingClock: { type: String, default: '00:00' },
});

defineEmits(['back', 'toggle-record', 'open-admin', 'logout']);
</script>
