<template>
  <header class="relative z-[950] shrink-0 select-none text-[#E6FAF5]">
    <!-- 复用一屏主顶栏切图（锁定 2422:128 原比例，两侧控制条居中于上翼带且避开发光斜纹） -->
    <div
      class="pointer-events-none relative w-full aspect-[2422/128] min-h-[56px] bg-[length:100%_100%] bg-top bg-no-repeat px-3.5 xl:-mb-[2.3vw]"
      style="background-image: url('/assets/aistudio/___2x_ce0e3c3b.png')"
    >
      <h1 class="sr-only">吉农全档 吉林省高标准农田建设全档案大屏幕 · 农田建设监管大屏</h1>

      <div class="pointer-events-auto flex h-[52%] w-full items-center justify-between gap-2">
        <!-- 左翼：返回总览 + 行政区面包屑（严格控制在左侧斜纹之前） -->
        <div class="z-10 flex min-w-0 max-w-[19.5%] items-center gap-2">
          <button
            type="button"
            class="sci-action-btn inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[2px] px-2 py-0.5 text-[11px] font-medium transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
            @click="$emit('back')"
          >
            <img
              src="/assets/aistudio/__1645_2x_49a10996.png"
              alt=""
              class="h-3 w-3 shrink-0 object-contain"
            />
            <span>返回总览</span>
          </button>

          <div
            class="hidden min-w-0 items-center gap-1 text-[11.5px] text-[#C6F4EA] sm:flex"
            :title="fullBreadcrumb"
          >
            <span class="truncate">{{ shortBreadcrumb }}</span>
          </div>
        </div>

        <!-- 右翼：权限与设备 + 用户信息与角色徽章 -->
        <div ref="popoverRoot" class="relative z-10 flex max-w-[20.5%] shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            :aria-expanded="menuOpen"
            aria-haspopup="true"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[2px] border px-2 py-0.5 text-[11px] font-medium transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
            :class="
              !hasLoopPermission || !recorderConnected
                ? 'border-amber-400/65 bg-amber-950/75 text-amber-200 hover:border-amber-300'
                : 'border-[#29B69E]/75 bg-[#052320]/85 text-[#E0FCF6] hover:border-[#4AFCE0] hover:text-white'
            "
            @click="menuOpen = !menuOpen"
          >
            <SlidersHorizontal class="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>权限与设备</span>
          </button>

          <div class="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] sm:flex">
            <img
              src="/assets/aistudio/__1645_2x_1__ef18c104.png"
              alt=""
              class="h-3.5 w-3.5 shrink-0 object-contain"
            />
            <span class="font-medium text-[#E9FFF9]">张建华</span>
            <span class="hidden rounded-full border border-[#2AB39A]/60 bg-[#104A3F]/90 px-2 py-0.5 text-[10px] font-medium text-[#72FDE1] lg:inline-block">
              省级管理员
            </span>
          </div>

          <!-- 权限与设备联调弹层（复用 sci-card + sci-header-bar） -->
          <div
            v-if="menuOpen"
            role="dialog"
            aria-label="权限与设备联调开关"
            class="sci-card absolute right-0 top-[calc(100%+10px)] z-[1050] w-[286px] rounded-[6px] p-2.5 text-left"
          >
            <div class="sci-header-bar flex h-[26px] items-center pl-6 pr-2.5">
              <span class="text-[12px] font-bold tracking-wide text-[#F0FFFC]">权限与记录仪平台</span>
            </div>

            <div class="mt-2.5 space-y-2.5 px-1">
              <label class="flex cursor-pointer items-start justify-between gap-3">
                <span class="text-xs leading-snug text-[#DDFCF5]">
                  巡查轨迹权限
                  <span class="block text-[11px] text-[#84BDB3]">权限码 dp:user:loop</span>
                </span>
                <input
                  type="checkbox"
                  :checked="hasLoopPermission"
                  class="mt-0.5 h-4 w-4 cursor-pointer accent-[#39F8D3]"
                  @change="$emit('update:hasLoopPermission', $event.target.checked)"
                />
              </label>
              <div class="h-[1px] bg-[#1A6256]/60" />
              <label class="flex cursor-pointer items-start justify-between gap-3">
                <span class="text-xs leading-snug text-[#DDFCF5]">
                  记录仪平台已连接
                  <span class="block text-[11px] text-[#84BDB3]">控制在线态、实时视频与通话</span>
                </span>
                <input
                  type="checkbox"
                  :checked="recorderConnected"
                  class="mt-0.5 h-4 w-4 cursor-pointer accent-[#39F8D3]"
                  @change="$emit('update:recorderConnected', $event.target.checked)"
                />
              </label>
            </div>
            <p class="mt-2.5 border-t border-[#1A6256]/60 px-1 pt-2 text-[11px] leading-relaxed text-[#7EB3A8]">
              用于切换权限与平台连通状态，验证界面隐藏与降级逻辑。
            </p>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { SlidersHorizontal } from 'lucide-vue-next';

const props = defineProps({
  cityName: { type: String, default: '' },
  countyName: { type: String, default: '' },
  areaName: { type: String, default: '' },
  hasLoopPermission: { type: Boolean, default: true },
  recorderConnected: { type: Boolean, default: true },
});

defineEmits(['back', 'update:hasLoopPermission', 'update:recorderConnected']);

const menuOpen = ref(false);
const popoverRoot = ref(null);

const shortBreadcrumb = computed(() => {
  if (props.cityName && props.countyName) return `${props.cityName} · ${props.countyName}`;
  if (props.cityName) return `吉林省 · ${props.cityName}`;
  return '吉林省 · 长春市';
});

const fullBreadcrumb = computed(() => {
  const parts = ['吉林省'];
  if (props.cityName) parts.push(props.cityName);
  if (props.countyName) parts.push(props.countyName);
  if (props.areaName) parts.push(props.areaName);
  return parts.join(' · ');
});

function handleOutsideClick(e) {
  if (menuOpen.value && popoverRoot.value && !popoverRoot.value.contains(e.target)) {
    menuOpen.value = false;
  }
}

onMounted(() => document.addEventListener('mousedown', handleOutsideClick));
onBeforeUnmount(() => document.removeEventListener('mousedown', handleOutsideClick));
</script>
