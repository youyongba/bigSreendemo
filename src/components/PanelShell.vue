<script setup>
import { ChevronsLeft, ChevronsRight } from 'lucide-vue-next';

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  className: { type: String, default: '' },
  testId: { type: String, default: undefined },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  collapseDirection: { type: String, default: 'left' }, // 'left' | 'right'
});

const emit = defineEmits(['toggle-collapse']);
</script>

<template>
  <div
    :class="[
      'h-full min-h-0 transition-[width] duration-200 ease-out',
      collapsible && collapsed ? 'w-full xl:w-11' : 'w-full',
    ]"
  >
    <!-- 收起态：贴边竖向业务模块入口，点击展开 -->
    <button
      v-if="collapsible && collapsed"
      type="button"
      :data-testid="testId ? `${testId}-collapsed` : undefined"
      :aria-expanded="false"
      :aria-label="`展开${title}模块`"
      :title="`点击展开${title}`"
      class="w-full h-full pointer-events-auto flex flex-row xl:flex-col items-center justify-between gap-2 px-3 py-2 xl:px-1 xl:py-3 bg-[#0E182B]/95 hover:bg-[#132440] border border-slate-700/80 hover:border-sky-500/60 backdrop-blur-md rounded-lg shadow-lg shadow-black/40 transition-colors cursor-pointer group"
      @click="emit('toggle-collapse')"
    >
      <span class="flex items-center justify-center shrink-0">
        <ChevronsRight
          v-if="collapseDirection === 'left'"
          class="w-4 h-4 text-sky-400 group-hover:text-sky-300 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
        <ChevronsLeft
          v-else
          class="w-4 h-4 text-sky-400 group-hover:text-sky-300 transition-transform group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
      </span>

      <span class="text-[12px] font-semibold tracking-[0.2em] text-slate-100 group-hover:text-sky-200 whitespace-nowrap xl:[writing-mode:vertical-rl]">
        {{ title }}
      </span>

      <span class="flex items-center gap-1.5 shrink-0">
        <span
          v-if="subtitle"
          class="xl:hidden text-[11px] text-slate-400 truncate max-w-[160px]"
        >
          {{ subtitle }}
        </span>
        <span
          class="w-1.5 h-1.5 rounded-full bg-sky-400/75 group-hover:bg-emerald-400 transition-colors"
          aria-hidden="true"
        />
      </span>
    </button>

    <!-- 展开态：完整业务模块面板，点击标题栏可收起 -->
    <section
      v-else
      :data-testid="testId"
      :class="[
        'flex flex-col min-h-0 h-full w-full pointer-events-auto bg-[#0E182B]/95 backdrop-blur-md border border-slate-700/90 rounded-lg overflow-hidden shadow-2xl shadow-black/60',
        className,
      ]"
    >
      <header class="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-800/80 bg-[#111F38]/90 shrink-0">
        <button
          v-if="collapsible"
          type="button"
          :data-testid="testId ? `${testId}-collapse-btn` : undefined"
          :aria-expanded="true"
          :aria-label="`收起${title}模块`"
          :title="`点击收起${title}`"
          class="flex-1 flex items-baseline gap-1.5 min-w-0 text-left group cursor-pointer"
          @click="emit('toggle-collapse')"
        >
          <ChevronsLeft
            v-if="collapseDirection === 'left'"
            class="w-3.5 h-3.5 text-sky-400 group-hover:text-sky-300 self-center shrink-0 transition-transform group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <h2 class="text-[13px] font-semibold tracking-wide text-slate-100 group-hover:text-sky-300 whitespace-nowrap shrink-0 transition-colors">
            {{ title }}
          </h2>
          <span v-if="subtitle" class="text-[11px] text-slate-400 truncate">
            {{ subtitle }}
          </span>
        </button>

        <div v-else class="flex items-baseline gap-2 min-w-0">
          <h2 class="text-[13px] font-semibold tracking-wide text-slate-100 whitespace-nowrap shrink-0">
            {{ title }}
          </h2>
          <span v-if="subtitle" class="text-[11px] text-slate-400 truncate">
            {{ subtitle }}
          </span>
        </div>

        <div
          v-if="$slots.right || (collapsible && collapseDirection === 'right')"
          class="flex items-center gap-1.5 shrink-0"
        >
          <slot name="right" />
          <button
            v-if="collapsible && collapseDirection === 'right'"
            type="button"
            :data-testid="testId ? `${testId}-collapse-right-btn` : undefined"
            :aria-label="`收起${title}模块`"
            :title="`点击收起${title}`"
            class="p-0.5 rounded text-sky-400 hover:text-sky-300 hover:bg-slate-800/70 transition-colors cursor-pointer"
            @click="emit('toggle-collapse')"
          >
            <ChevronsRight class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div class="flex-1 min-h-0 px-3 py-2 flex flex-col overflow-hidden">
        <slot />
      </div>
    </section>
  </div>
</template>
