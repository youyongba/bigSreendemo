<template>
  <div
    v-if="image"
    role="dialog"
    aria-modal="true"
    aria-label="图片放大预览"
    class="fixed inset-0 z-[1200] flex items-center justify-center bg-black/88 p-6 backdrop-blur-sm"
    @click.self="$emit('close')"
  >
    <div class="relative flex max-h-full max-w-4xl flex-col items-center gap-3">
      <button
        type="button"
        aria-label="关闭大图预览"
        class="self-end rounded border border-emerald-400/40 bg-[#051814]/90 p-1.5 text-emerald-100 transition hover:border-emerald-300 hover:text-white"
        @click="$emit('close')"
      >
        <X class="h-4 w-4" />
      </button>
      <img
        :src="image.src"
        :alt="image.caption || '现场图片'"
        class="max-h-[78vh] w-auto rounded border border-emerald-500/35 object-contain shadow-2xl"
      />
      <p v-if="image.caption" class="text-xs text-emerald-100/85">{{ image.caption }}</p>
    </div>
  </div>
</template>

<script setup>
import { X } from 'lucide-vue-next';

defineProps({
  image: { type: Object, default: null },
});

defineEmits(['close']);
</script>
