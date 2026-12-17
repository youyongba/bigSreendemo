<template>
  <aside
    aria-label="项目与标段概况面板"
    data-testid="s4-right-panel"
    class="pointer-events-auto relative flex max-h-full w-[326px] flex-col xl:w-[356px] 2xl:w-[404px]"
  >
    <div class="panel-scroll s4-right-stack flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-2">
      <!-- 1. 项目概况 -->
      <section class="s4-acc-card">
        <div class="s4-acc-ticks" aria-hidden="true">
          <span /><span />
        </div>
        <div class="s4-acc-header">
          <h2 class="text-[14.5px] font-medium tracking-[0.06em] text-[#F0FFFA]">项目概况</h2>
          <button
            type="button"
            data-testid="s4-toggle-project-sec"
            :aria-expanded="openSections.project"
            class="s4-acc-btn"
            @click="openSections.project = !openSections.project"
          >
            {{ openSections.project ? '收起' : '展开' }}
            <ChevronDown
              class="h-3 w-3 transition-transform duration-150"
              :class="openSections.project ? 'rotate-180' : ''"
              aria-hidden="true"
            />
          </button>
        </div>

        <div v-if="openSections.project" class="bg-[#032A1C]/86 px-4 py-3 text-[12px] text-[#DCF7EC]">
          <p v-if="!project" class="py-3 text-center text-[#8AC4B0]">暂无项目概况</p>
          <dl v-else class="divide-y divide-[#116445]/50">
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">项目名称</dt>
              <dd class="text-right font-medium text-[#F0FFFA]">{{ project.name }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">区域编码</dt>
              <dd
                data-testid="s4-project-region-code"
                class="text-right tabular-nums"
                :class="regionCode ? 'text-[#5CF2FF]' : 'text-[#89BBA9]'"
              >
                {{ regionCode ? `${regionCode}${regionName ? `（${regionName}）` : ''}` : '未配置（不高亮）' }}
              </dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">建设规模</dt>
              <dd class="tabular-nums">{{ Number(project.areaMu).toLocaleString('en-US') }} 亩</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">总投资额</dt>
              <dd class="tabular-nums">{{ formatAmountWan(project.totalInvestmentYuan) }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">建设单位</dt>
              <dd class="text-right">{{ project.ownerUnit }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">涉及乡镇</dt>
              <dd class="text-right">{{ project.towns }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">建设工期</dt>
              <dd class="tabular-nums">{{ project.period }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- 2. 项目区概况（仅项目包含项目区时展示） -->
      <section v-if="hasAreas" class="s4-acc-card" data-testid="s4-area-card">
        <div class="s4-acc-ticks" aria-hidden="true">
          <span /><span />
        </div>
        <div class="s4-acc-header">
          <h2 class="text-[14.5px] font-medium tracking-[0.06em] text-[#F0FFFA]">项目区概况</h2>
          <button
            type="button"
            data-testid="s4-toggle-area-sec"
            :aria-expanded="openSections.area"
            class="s4-acc-btn"
            @click="openSections.area = !openSections.area"
          >
            {{ openSections.area ? '收起' : '展开' }}
            <ChevronDown
              class="h-3 w-3 transition-transform duration-150"
              :class="openSections.area ? 'rotate-180' : ''"
              aria-hidden="true"
            />
          </button>
        </div>

        <div v-if="openSections.area" class="bg-[#032A1C]/86 px-4 py-3 text-[12px] text-[#DCF7EC]">
          <p v-if="!area" class="py-3 text-center text-[#8AC4B0]">暂无项目区概况</p>
          <dl v-else class="divide-y divide-[#116445]/50">
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">项目区</dt>
              <dd class="font-medium text-[#F0FFFA]">{{ area.name }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">片区面积</dt>
              <dd class="tabular-nums">{{ Number(area.areaMu).toLocaleString('en-US') }} 亩</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">计划投资</dt>
              <dd class="tabular-nums">{{ formatAmountWan(area.plannedInvestmentYuan) }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">包含乡镇</dt>
              <dd class="text-right">{{ area.towns }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-1.5">
              <dt class="shrink-0 text-[#9ADBC4]">监理单位</dt>
              <dd class="text-right">{{ area.supervisorUnit }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- 3. 标段概况（默认展开，完全还原视觉稿） -->
      <section class="s4-acc-card">
        <div class="s4-acc-ticks" aria-hidden="true">
          <span /><span />
        </div>
        <div class="s4-acc-header">
          <h2 class="text-[14.5px] font-medium tracking-[0.06em] text-[#F0FFFA]">标段概况</h2>
          <button
            type="button"
            data-testid="s4-toggle-block-sec"
            :aria-expanded="openSections.block"
            class="s4-acc-btn"
            @click="openSections.block = !openSections.block"
          >
            {{ openSections.block ? '收起' : '展开' }}
            <ChevronDown
              class="h-3 w-3 transition-transform duration-150"
              :class="openSections.block ? 'rotate-180' : ''"
              aria-hidden="true"
            />
          </button>
        </div>

        <div v-if="openSections.block" class="s4-block-body bg-[#022117]/88 p-2">
          <p v-if="!block" class="py-6 text-center text-[12px] text-[#8AC4B0]">暂无标段数据</p>
          <template v-else>
            <!-- 标段名称 & 总金额 -->
            <div class="s4-block-meta flex items-center justify-between gap-3 bg-[#043222]/85 px-3.5 py-2.5 text-[12px] text-[#E6FAF2]">
              <span class="shrink-0 whitespace-nowrap">标段名称：{{ block.name }}</span>
              <span
                class="min-w-0 truncate text-right tabular-nums"
                :title="`标段总金额：${formatAmountPlain(block.amountYuan)}`"
              >
                标段总金额：{{ formatAmountPlain(block.amountYuan) }}
              </span>
            </div>

            <!-- 施工内容三列居中表格 -->
            <div class="s4-block-table-wrap mt-2 bg-[#043322]/78 px-2 py-2.5">
              <table class="s4-block-table w-full table-fixed border-collapse text-center text-[11.5px]">
                <colgroup>
                  <col class="w-[46%]" />
                  <col class="w-[27%]" />
                  <col class="w-[27%]" />
                </colgroup>
                <thead>
                  <tr class="text-[#ECFFF8]">
                    <th class="pb-2 font-medium">施工内容</th>
                    <th class="pb-2 font-medium">数量(条/座)</th>
                    <th class="pb-2 font-medium">累计完成数量</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in block.items"
                    :key="row.name"
                    :data-testid="`s4-item-row-${row.name}`"
                    class="cursor-pointer transition-colors"
                    :class="
                      selectedCategory === row.name
                        ? 'bg-[#0C5E3E]/75 text-[#66FFBE]'
                        : 'text-[#D6F4E8] hover:bg-[#094C32]/55'
                    "
                    :title="`点击在地图高亮「${row.name}」`"
                    @click="$emit('select-category', selectedCategory === row.name ? 'ALL' : row.name)"
                  >
                    <td class="truncate px-1 py-[7px]">{{ row.name }}</td>
                    <td class="py-[7px] tabular-nums">{{ row.total }}</td>
                    <td class="py-[7px] tabular-nums">{{ row.completed }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 施工进度条 -->
            <div class="s4-block-progress mt-2 bg-[#043020]/85 px-3.5 py-2.5">
              <div class="flex items-center gap-2">
                <span class="shrink-0 whitespace-nowrap text-[12px] text-[#E6FAF2]">施工进度：</span>
                <div
                  class="relative h-[13px] min-w-0 flex-1 overflow-hidden rounded-full border border-[#19A86A]/55 bg-[#021912]"
                  role="progressbar"
                  :aria-valuenow="progress.percent"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  :aria-label="`施工进度 ${progress.percent}%`"
                >
                  <div
                    class="flex h-full items-center justify-end rounded-full bg-gradient-to-r from-[#14C480] via-[#26DF96] to-[#0C8253] pr-2 transition-all duration-300"
                    :style="{ width: `${Math.max(progress.percent, 0)}%` }"
                  >
                    <span
                      v-if="progress.percent >= 22"
                      class="text-[9.5px] font-semibold leading-none text-white tabular-nums [text-shadow:0_1px_2px_rgba(0,24,14,0.9)]"
                    >
                      {{ progress.percent }}%
                    </span>
                  </div>
                  <span
                    v-if="progress.percent < 22"
                    class="absolute inset-0 flex items-center justify-center text-[9.5px] font-medium leading-none text-[#D8FFF0] tabular-nums"
                  >
                    {{ progress.percent }}%
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="s4-progress-detail-btn"
                  :aria-expanded="showProgressDetail"
                  aria-label="展开或收起施工进度统计"
                  class="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#8ADBC0] transition-colors hover:bg-[#0B4A32] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4DFFBA]"
                  @click="showProgressDetail = !showProgressDetail"
                >
                  <ChevronDown
                    class="h-3.5 w-3.5 transition-transform duration-150"
                    :class="showProgressDetail ? 'rotate-180' : ''"
                    aria-hidden="true"
                  />
                </button>
              </div>
              <p v-if="showProgressDetail" class="mt-2 border-t border-[#14744C]/45 pt-1.5 text-[11px] text-[#9EE2C9] tabular-nums">
                累计完成 {{ progress.completed }} / {{ progress.total }} 项 · 共 {{ block.items.length }} 类施工内容 · 面积 {{ Number(block.areaMu).toLocaleString('en-US') }} 亩
              </p>
            </div>
          </template>
        </div>
      </section>

      <!-- 4. 施工人员列表 -->
      <section class="s4-acc-card" data-testid="s4-workers-card">
        <div class="s4-acc-ticks" aria-hidden="true">
          <span /><span />
        </div>
        <div class="s4-acc-header">
          <h2 class="text-[14.5px] font-medium tracking-[0.06em] text-[#F0FFFA]">施工人员列表</h2>
          <button
            type="button"
            data-testid="s4-toggle-workers-sec"
            :aria-expanded="openSections.workers"
            class="s4-acc-btn"
            @click="openSections.workers = !openSections.workers"
          >
            {{ openSections.workers ? '收起' : '展开' }}
            <ChevronDown
              class="h-3 w-3 transition-transform duration-150"
              :class="openSections.workers ? 'rotate-180' : ''"
              aria-hidden="true"
            />
          </button>
        </div>

        <div v-if="openSections.workers" class="bg-[#032A1C]/86 px-3 py-2.5 text-[11.5px] text-[#DCF7EC]">
          <p v-if="!workers.length" class="py-3 text-center text-[#8AC4B0]">暂无施工人员记录</p>
          <table v-else class="w-full table-fixed border-collapse text-center">
            <thead>
              <tr class="border-b border-[#14744C]/55 text-[#9ADBC4]">
                <th class="pb-1.5 font-medium">姓名</th>
                <th class="pb-1.5 font-medium">班组</th>
                <th class="pb-1.5 font-medium">工种</th>
                <th class="pb-1.5 font-medium">状态</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#10573C]/45">
              <tr v-for="w in workers" :key="w.id">
                <td class="truncate py-1.5 text-[#F0FFFA]">{{ w.name }}</td>
                <td class="truncate py-1.5">{{ w.crew }}</td>
                <td class="truncate py-1.5 text-[#B4E8D5]">{{ w.role }}</td>
                <td class="py-1.5" :class="w.status === '在岗' ? 'text-[#2CE8A4]' : 'text-[#8EC4B1]'">
                  {{ w.status }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- 右侧边缘细翡翠轨道线（还原视觉稿右侧细竖线） -->
    <span
      class="pointer-events-none absolute bottom-10 right-0 top-2 w-[2px] rounded-full bg-gradient-to-b from-[#17A86B]/70 via-[#22E89B]/88 to-[#17A86B]/30"
      aria-hidden="true"
    />
  </aside>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { computeBlockProgress, formatAmountPlain, formatAmountWan } from '../screen4Logic.js';

const props = defineProps({
  project: { type: Object, default: null },
  area: { type: Object, default: null },
  block: { type: Object, default: null },
  hasAreas: { type: Boolean, default: true },
  regionCode: { type: String, default: '' },
  regionName: { type: String, default: '' },
  selectedCategory: { type: String, default: 'ALL' },
});

defineEmits(['select-category']);

const openSections = reactive({
  project: false,
  area: false,
  block: true,
  workers: false,
});

const showProgressDetail = ref(false);
const progress = computed(() => computeBlockProgress(props.block?.items || []));
const workers = computed(() => props.block?.workers || []);
</script>
