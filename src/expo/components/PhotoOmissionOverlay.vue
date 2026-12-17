<template>
  <section
    v-if="omission"
    data-testid="photo-omission-overlay"
    role="dialog"
    :aria-label="`漏项提醒：${omission.featureName}`"
    class="sci-card absolute z-[930] flex max-h-[340px] w-[328px] flex-col overflow-hidden rounded-[6px] !border-amber-400/55 text-[#E6FAF5]"
    :style="{ left: `${position.left}px`, top: `${position.top}px` }"
  >
    <div class="border-b border-amber-400/30 px-2.5 pb-2 pt-2">
      <div class="flex items-center justify-between gap-2">
        <div class="sci-header-bar flex h-[26px] min-w-0 flex-1 items-center gap-1.5 pl-6 pr-2 text-amber-300">
          <CameraOff class="h-3.5 w-3.5 shrink-0" />
          <span class="text-[12.5px] font-bold tracking-wide">拍照遗漏提醒</span>
        </div>
        <button
          type="button"
          aria-label="关闭漏项提醒浮层"
          class="shrink-0 cursor-pointer rounded p-1 text-[#7CCFC0] transition hover:bg-amber-400/15 hover:text-white focus:outline-none"
          @click="$emit('close')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
      <h3 class="mt-1 truncate px-1 text-xs font-medium text-[#E8FFFA]" :title="omission.featureName">
        {{ omission.featureName }}
      </h3>
    </div>

    <div class="panel-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-2.5">
      <div v-if="!omission.records?.length" class="py-6 text-center text-xs text-emerald-200/60">
        当前工程暂无未拍照工序
      </div>
      <ul v-else class="divide-y divide-emerald-500/15">
        <li v-for="rec in omission.records" :key="rec.id" class="py-2 first:pt-0 last:pb-0">
          <div class="flex items-start justify-between gap-2">
            <span class="text-xs font-medium text-amber-100">{{ rec.processName }}</span>
          </div>
          <p class="mt-0.5 text-[11px] text-amber-200/75 tabular-nums">
            记录时间：{{ rec.recordTime }}
          </p>
          <p v-if="rec.reason" class="mt-1 text-[11px] leading-relaxed text-emerald-100/70">
            {{ rec.reason }}
          </p>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { CameraOff, X } from 'lucide-vue-next';

defineProps({
  omission: { type: Object, default: null },
  position: { type: Object, default: () => ({ left: 320, top: 140 }) },
});

defineEmits(['close']);
</script>
