<script setup>
import { ChevronsLeft, ChevronsRight } from 'lucide-vue-next';

const props = defineProps({
  title: { type: String, required: true },
  secondaryTitle: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  className: { type: String, default: '' },
  testId: { type: String, default: undefined },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' }, // 'left' | 'right'
  tabShape: { type: String, default: 'inner' }, // 'outer' (152px) | 'inner' (98px)
  tabBg: { type: String, default: '' },
});

const emit = defineEmits(['toggle-collapse']);
</script>

<template>
  <div
    :class="[
      'h-full min-h-0 min-w-0 transition-[width] duration-200 ease-out',
      collapsible && collapsed
        ? tabShape === 'outer'
          ? 'w-full xl:w-[72px]'
          : 'w-full xl:w-[46px]'
        : 'w-full',
    ]"
  >
    <!-- 收起态：贴边斜面玻璃竖向页签，按切图 152:98 原比例还原弧度 -->
    <button
      v-if="collapsible && collapsed"
      type="button"
      :data-testid="testId ? `${testId}-collapsed` : undefined"
      :aria-expanded="false"
      :aria-label="`展开${title}模块`"
      :title="`点击展开${title}`"
      class="relative w-full h-full pointer-events-auto flex flex-row xl:flex-col items-center justify-between gap-2 px-3 py-2 xl:px-0 xl:py-3 overflow-hidden cursor-pointer group"
      @click="emit('toggle-collapse')"
    >
      <!-- 切图斜面玻璃底框（桌面端竖向展示） -->
      <img
        v-if="tabBg"
        :src="tabBg"
        alt=""
        class="hidden xl:block absolute inset-0 w-full h-full object-fill pointer-events-none opacity-95 group-hover:opacity-100 transition-opacity"
      />
      <!-- 兜底科技感玻璃框（窄屏横向时使用） -->
      <span
        class="xl:hidden absolute inset-0 bg-[#051F1D]/90 border border-[#228575]/70 rounded-[4px] pointer-events-none"
        aria-hidden="true"
      />

      <!-- 标题文字（按 152/98 外/内弧几何中心对齐） -->
      <div
        :class="[
          'relative z-10 flex-1 flex items-center justify-center min-h-0',
          collapseDirection === 'left'
            ? tabShape === 'outer'
              ? 'xl:pr-[28px]'
              : 'xl:pr-[8px]'
            : tabShape === 'outer'
              ? 'xl:pl-[28px]'
              : 'xl:pl-[8px]',
        ]"
      >
        <div class="flex xl:flex-row items-center justify-center gap-0.5">
          <span
            v-if="secondaryTitle"
            class="hidden xl:inline-block text-[10px] font-medium tracking-[0.04em] text-[#BEECE3] group-hover:text-white whitespace-nowrap xl:[writing-mode:vertical-rl]"
          >
            {{ secondaryTitle }}
          </span>
          <span
            :class="[
              'font-semibold text-[#E8FFFA] group-hover:text-[#78FFE3] whitespace-nowrap xl:[writing-mode:vertical-rl] transition-colors',
              secondaryTitle ? 'text-[10.5px] tracking-[0.06em]' : 'text-[12.5px] tracking-[0.22em]',
            ]"
          >
            {{ title }}
          </span>
        </div>
      </div>

      <!-- 底部圆形青色展开箭头按钮 -->
      <span
        :class="[
          'relative z-10 flex items-center justify-center shrink-0',
          collapseDirection === 'left'
            ? tabShape === 'outer'
              ? 'xl:pr-[28px]'
              : 'xl:pr-[8px]'
            : tabShape === 'outer'
              ? 'xl:pl-[28px]'
              : 'xl:pl-[8px]',
        ]"
      >
        <img
          v-if="collapseDirection === 'left'"
          src="/assets/aistudio/___2x_3ded6096.png"
          alt=""
          class="w-4 h-4 object-contain transition-transform group-hover:scale-110"
        />
        <img
          v-else
          src="/assets/aistudio/___2x_1__137bf6d6.png"
          alt=""
          class="w-4 h-4 object-contain transition-transform group-hover:scale-110"
        />
      </span>
    </button>

    <!-- 展开态：恢复视觉稿翠青科技面板 -->
    <section
      v-else
      :data-testid="testId"
      :class="[
        'flex flex-col min-h-0 h-full w-full pointer-events-auto sci-card rounded-[6px] overflow-hidden',
        className,
      ]"
    >
      <header class="flex items-center justify-between gap-2 px-2.5 pt-2 pb-1 shrink-0">
        <button
          v-if="collapsible"
          type="button"
          :data-testid="testId ? `${testId}-collapse-btn` : undefined"
          :aria-expanded="true"
          :aria-label="`收起${title}模块`"
          :title="`点击收起${title}`"
          class="sci-header-bar flex-1 min-w-0 h-[26px] pl-6 pr-2.5 flex items-center gap-2 text-left group cursor-pointer"
          @click="emit('toggle-collapse')"
        >
          <h2 class="text-[13px] font-bold tracking-wide text-[#F0FFFC] group-hover:text-[#77FFE3] whitespace-nowrap shrink-0 transition-colors">
            {{ title }}
          </h2>
          <span v-if="subtitle" class="text-[10.5px] text-[#A2D8CE] truncate">
            {{ subtitle }}
          </span>
        </button>

        <div
          v-else
          class="sci-header-bar flex-1 min-w-0 h-[26px] pl-6 pr-2.5 flex items-center gap-2"
        >
          <h2 class="text-[13px] font-bold tracking-wide text-[#F0FFFC] whitespace-nowrap shrink-0">
            {{ title }}
          </h2>
          <span v-if="subtitle" class="text-[10.5px] text-[#A2D8CE] truncate">
            {{ subtitle }}
          </span>
        </div>

        <div
          v-if="$slots.right || collapsible"
          class="flex items-center gap-1 shrink-0"
        >
          <slot name="right" />
          <button
            v-if="collapsible"
            type="button"
            :data-testid="collapseDirection === 'right' && testId ? `${testId}-collapse-right-btn` : undefined"
            :aria-label="`收起${title}模块`"
            :title="`收起${title}`"
            class="p-0.5 rounded text-[#5BE8CE] hover:text-white hover:bg-[#0B3530] transition-colors cursor-pointer"
            @click="emit('toggle-collapse')"
          >
            <ChevronsLeft v-if="collapseDirection === 'left'" class="w-3.5 h-3.5" aria-hidden="true" />
            <ChevronsRight v-else class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div class="flex-1 min-h-0 px-2.5 pb-2 pt-0.5 flex flex-col overflow-hidden">
        <slot />
      </div>
    </section>
  </div>
</template>
