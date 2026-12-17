<template>
  <header class="pointer-events-none relative z-30 w-full shrink-0 select-none">
    <!-- 复用一屏主顶栏切图（锁定 2422:128 原比例，两侧控制条居中于上翼带且避开发光斜纹） -->
    <div
      class="s4-header-shell relative aspect-[2422/128] min-h-[56px] w-full px-3.5 xl:px-5 -mb-[0.75vw]"
    >
      <!-- 顶部暗色过渡衬底，使顶栏切图透明边角与深青地图自然融合 -->
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-[56%] bg-gradient-to-b from-[#020d0b]/94 via-[#021410]/72 to-transparent"
        aria-hidden="true"
      />

      <!-- 一屏顶部底图切图 -->
      <img
        src="/assets/aistudio/___2x_ce0e3c3b.png"
        alt=""
        data-testid="s4-header-bg"
        referrerpolicy="no-referrer"
        class="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
      />

      <h1 class="sr-only">吉农全档 吉林省高标准农田建设全档案大屏幕 · 辽源市农田建设数字管理平台</h1>

      <!-- 左右翼控制栏（严格居中于上翼 52% 带内，避开中间发光斜纹与标题） -->
      <div class="pointer-events-auto relative z-10 flex h-[52%] w-full items-center justify-between gap-2">
        <!-- 左翼：返回 + 视频/录屏图标 -->
        <div data-testid="s4-header-left" class="flex max-w-[20%] shrink-0 items-center gap-3.5 xl:gap-4">
          <button
            type="button"
            data-testid="s4-back-btn"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium text-[#EFFFF8] transition-colors hover:text-[#63FFBF] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA] 2xl:text-[13px]"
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
            class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
            :class="isRecording ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/55' : 'text-[#C8F5E4] hover:text-[#63FFBF]'"
            @click="$emit('toggle-record')"
          >
            <Video class="h-[16px] w-[16px] shrink-0 stroke-[1.75]" aria-hidden="true" />
            <span v-if="isRecording" class="whitespace-nowrap text-[11px] font-medium tabular-nums">录屏 {{ recordingClock }}</span>
          </button>
        </div>

        <!-- 右翼：用户 + 管理台 + 退出 -->
        <div data-testid="s4-header-right" class="flex max-w-[20.5%] shrink-0 items-center justify-end gap-2.5 xl:gap-3.5">
          <div class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12.5px] text-[#ECFFF8] 2xl:text-[13px]">
            <img
              src="/assets/aistudio/__1645_2x_1__ef18c104.png"
              alt=""
              referrerpolicy="no-referrer"
              class="h-3.5 w-3.5 shrink-0 object-contain"
            />
            <span>谢春雨</span>
          </div>

          <button
            type="button"
            data-testid="s4-admin-btn"
            class="shrink-0 cursor-pointer whitespace-nowrap rounded-[3px] border border-[#34F0A2]/45 bg-[#0B9E5F] px-2.5 py-[2px] text-[11.5px] font-medium text-white transition-colors hover:bg-[#10B870] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#63FFBF] 2xl:px-3 2xl:py-[3px] 2xl:text-[12px]"
            @click="$emit('open-admin')"
          >
            管理台
          </button>

          <button
            type="button"
            data-testid="s4-logout-btn"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-[12.5px] font-medium text-[#EFFFF8] transition-colors hover:text-[#63FFBF] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA] 2xl:text-[13px]"
            @click="$emit('logout')"
          >
            <img
              src="/assets/aistudio/__1645_2x_49a10996.png"
              alt=""
              referrerpolicy="no-referrer"
              class="h-3.5 w-3.5 shrink-0 object-contain"
            />
            退出
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ChevronLeft, Video } from 'lucide-vue-next';

defineProps({
  isRecording: { type: Boolean, default: false },
  recordingClock: { type: String, default: '00:00' },
});

defineEmits(['back', 'toggle-record', 'open-admin', 'logout']);
</script>
