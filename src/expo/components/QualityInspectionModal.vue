<template>
  <div
    v-if="inspection"
    class="fixed inset-0 z-[1120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    @click.self="$emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true"
      data-testid="quality-inspection-modal"
      aria-label="质量巡查详情"
      class="sci-card flex max-h-[86vh] w-full max-w-[660px] flex-col overflow-hidden rounded-[6px] text-[#E6FAF5]"
    >
      <div class="border-b border-[#1A6256]/70 px-3 pb-2.5 pt-2.5">
        <div class="flex items-center justify-between gap-3">
          <div class="sci-header-bar flex h-[28px] min-w-0 flex-1 items-center gap-2 pl-6 pr-2.5">
            <h3 class="text-[13.5px] font-bold tracking-wide text-[#F0FFFC]">质量巡查详情</h3>
            <span
              class="rounded px-2 py-0.5 text-[10.5px] font-medium"
              :class="
                inspection.qualified
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/20 text-rose-300'
              "
            >
              {{ inspection.result }}
            </span>
          </div>
          <button
            type="button"
            aria-label="关闭质量巡查详情"
            class="cursor-pointer rounded p-1 text-[#7CCFC0] transition hover:bg-[#0B3530] hover:text-white"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
        <p class="mt-1 px-1 text-[11px] text-[#84BDB3] tabular-nums">
          巡查日期：{{ inspection.date }} · 巡查人：{{ inspection.inspector }} · 进度：{{ inspection.progressAtCheck }}%
        </p>
      </div>

      <div class="panel-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5 text-xs">
        <dl class="grid grid-cols-1 gap-y-2 border-b border-emerald-500/20 pb-3 sm:grid-cols-2 sm:gap-x-4">
          <div>
            <dt class="text-[11px] text-emerald-200/60">所属项目</dt>
            <dd class="mt-0.5 text-emerald-50">{{ projectName || '—' }}</dd>
          </div>
          <div>
            <dt class="text-[11px] text-emerald-200/60">所属标段</dt>
            <dd class="mt-0.5 text-emerald-50">{{ blockName || '—' }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-[11px] text-emerald-200/60">检查工程</dt>
            <dd class="mt-0.5 font-medium text-emerald-100">{{ featureName || '—' }}</dd>
          </div>
        </dl>

        <div>
          <h4 class="text-[11px] font-semibold text-emerald-200/75">巡查问题与整改说明</h4>
          <p class="mt-1.5 leading-relaxed text-emerald-50/90">
            {{ inspection.issueText || inspection.summary }}
          </p>
        </div>

        <!-- 问题图片 (separated from 施工图片 per F28) -->
        <section class="border-t border-emerald-500/20 pt-3">
          <h4 class="text-xs font-semibold text-rose-300">
            问题图片（{{ inspection.issuePhotos?.length || 0 }}）
          </h4>
          <div v-if="inspection.issuePhotos?.length" class="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              v-for="(photo, idx) in inspection.issuePhotos"
              :key="`issue-${idx}`"
              type="button"
              :aria-label="`查看问题图片：${photo.caption}`"
              class="group overflow-hidden rounded border border-rose-400/35 bg-black/40 text-left focus:outline-none focus:ring-1 focus:ring-rose-400"
              @click="$emit('preview-image', { src: resolveExpoMedia(photo.key), caption: photo.caption })"
            >
              <img
                :src="resolveExpoMedia(photo.key)"
                :alt="photo.caption"
                class="h-24 w-full object-cover transition duration-200 group-hover:scale-105"
              />
              <div class="truncate px-2 py-1 text-[10px] text-emerald-100/80">{{ photo.caption }}</div>
            </button>
          </div>
          <p v-else class="mt-1.5 text-[11px] text-emerald-200/50">无问题留证图片</p>
        </section>

        <!-- 施工图片 -->
        <section class="border-t border-emerald-500/20 pt-3">
          <h4 class="text-xs font-semibold text-emerald-300">
            施工图片（{{ inspection.constructionPhotos?.length || 0 }}）
          </h4>
          <div v-if="inspection.constructionPhotos?.length" class="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              v-for="(photo, idx) in inspection.constructionPhotos"
              :key="`work-${idx}`"
              type="button"
              :aria-label="`查看施工图片：${photo.caption}`"
              class="group overflow-hidden rounded border border-emerald-400/30 bg-black/40 text-left focus:outline-none focus:ring-1 focus:ring-emerald-400"
              @click="$emit('preview-image', { src: resolveExpoMedia(photo.key), caption: photo.caption })"
            >
              <img
                :src="resolveExpoMedia(photo.key)"
                :alt="photo.caption"
                class="h-24 w-full object-cover transition duration-200 group-hover:scale-105"
              />
              <div class="truncate px-2 py-1 text-[10px] text-emerald-100/80">{{ photo.caption }}</div>
            </button>
          </div>
          <p v-else class="mt-1.5 text-[11px] text-emerald-200/50">无施工对照图片</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { X } from 'lucide-vue-next';
import { resolveExpoMedia } from '../data/expoMedia.js';

defineProps({
  inspection: { type: Object, default: null },
  projectName: { type: String, default: '' },
  blockName: { type: String, default: '' },
  featureName: { type: String, default: '' },
});

defineEmits(['close', 'preview-image']);
</script>
