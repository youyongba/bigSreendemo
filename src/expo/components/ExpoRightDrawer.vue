<template>
  <aside
    aria-label="项目概况与人员监管面板"
    class="pointer-events-none absolute bottom-[22px] right-2.5 top-2 z-[860] flex items-center"
  >
    <!-- Expanded Drawer -->
    <div
      v-if="open"
      data-testid="expo-right-drawer"
      class="sci-card pointer-events-auto flex h-full w-[320px] flex-col overflow-hidden rounded-[6px] text-[#E6FAF5] 2xl:w-[356px]"
    >
      <!-- Top Tabs + Collapse -->
      <div class="flex shrink-0 items-center border-b border-[#1A6256]/75 bg-[#031513]/85 px-1.5">
        <button
          type="button"
          aria-label="收起右侧概况面板"
          class="cursor-pointer rounded p-1.5 text-[#5BE8CE] transition hover:bg-[#0B3530] hover:text-white focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
          @click="$emit('update:open', false)"
        >
          <ChevronsRight class="h-4 w-4" />
        </button>
        <div class="grid flex-1 grid-cols-4" role="tablist" aria-label="右侧监管面板页签">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.key"
            class="relative cursor-pointer py-2.5 text-xs font-medium transition focus:outline-none"
            :class="
              activeTab === tab.key
                ? 'text-[#5FFCE0]'
                : 'text-[#8EC6BC] hover:text-[#E8FFFA]'
            "
            @click="$emit('update:activeTab', tab.key)"
          >
            {{ tab.label }}
            <span
              v-if="activeTab === tab.key"
              class="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-[#39F8D3] shadow-[0_0_8px_rgba(57,248,211,0.75)]"
            />
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="panel-scroll min-h-0 flex-1 overflow-y-auto px-3 py-2.5">
        <div v-if="tabLoading" class="py-12 text-center text-xs text-[#7EB3A8]">
          正在加载当前标段数据…
        </div>

        <!-- TAB 1: 项目 (F30) -->
        <div v-else-if="activeTab === 'project'">
          <div v-if="!project" class="py-12 text-center text-xs text-[#7EB3A8]">
            {{ emptyReason || '暂无项目概况数据' }}
          </div>
          <div v-else class="space-y-3">
            <div>
              <div class="sci-header-bar flex h-[26px] items-center pl-6 pr-2">
                <h2
                  class="truncate text-[12.5px] font-bold tracking-wide text-[#F0FFFC]"
                  :title="project.name"
                >
                  {{ project.name }}
                </h2>
              </div>
              <p class="mt-1 px-0.5 text-[11px] text-[#84BDB3] tabular-nums">
                {{ project.code }} · {{ project.city }} {{ project.county }}
              </p>
            </div>

            <!-- 双环形进度对比卡（左计划进度蓝环、右实际进度绿环，锁定 248:64 原比例） -->
            <div class="grid grid-cols-2 place-items-center gap-2 border-y border-[#1A6256]/60 py-2.5">
              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1650_2x_88750b7b.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span
                    class="font-num text-white drop-shadow-[0_0_6px_rgba(72,224,255,0.45)]"
                    :class="getRingValueClass(projPlanned.rawValue)"
                  >
                    {{ projPlanned.rawValue != null ? projPlanned.rawValue : '--' }}
                  </span>
                  <span v-if="projPlanned.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  计划进度
                </span>
              </div>

              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1649_2x_1__0a59f570.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span
                    class="font-num text-white drop-shadow-[0_0_6px_rgba(72,255,204,0.45)]"
                    :class="getRingValueClass(projActual.rawValue)"
                  >
                    {{ projActual.rawValue != null ? projActual.rawValue : '--' }}
                  </span>
                  <span v-if="projActual.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  实际进度
                </span>
              </div>
            </div>

            <dl class="divide-y divide-emerald-500/15 text-xs">
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">建设规模</dt>
                <dd class="font-medium text-emerald-50 tabular-nums">
                  {{ Number(project.constructionAreaMu).toLocaleString('en-US') }} 亩
                </dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">计划总投资</dt>
                <dd class="font-medium text-emerald-50 tabular-nums">{{ formatYuan(project.plannedInvestmentYuan) }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">实际完成投资</dt>
                <dd class="font-medium text-emerald-300 tabular-nums">{{ formatYuan(project.actualInvestmentYuan) }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">涉及乡镇</dt>
                <dd class="text-right text-emerald-50">{{ project.towns }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="shrink-0 text-emerald-200/65">建设单位</dt>
                <dd class="text-right text-emerald-50">{{ project.ownerUnit }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">计划工期</dt>
                <dd class="text-emerald-50 tabular-nums">{{ project.startDate }} ~ {{ project.endDate }}</dd>
              </div>
            </dl>

            <p class="text-[11px] leading-relaxed text-emerald-100/70">
              {{ project.summary }}
            </p>
          </div>
        </div>

        <!-- TAB 2: 项目区 (F31) -->
        <div v-else-if="activeTab === 'area'">
          <div v-if="!area" class="py-12 text-center text-xs text-emerald-200/55">
            {{ emptyReason || '暂无项目区概况数据' }}
          </div>
          <div v-else class="space-y-3">
            <div>
              <div class="sci-header-bar flex h-[26px] items-center pl-6 pr-2">
                <h2 class="truncate text-[12.5px] font-bold tracking-wide text-[#F0FFFC]" :title="area.name">{{ area.name }}</h2>
              </div>
              <p class="mt-1 px-0.5 text-[11px] text-[#84BDB3] tabular-nums">{{ area.code }} · {{ area.town }}</p>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div class="rounded-[3px] border border-[#175148]/75 bg-[#031211]/90 px-2.5 py-1.5">
                <div class="text-[10.5px] text-[#7DB3A8]">项目区面积</div>
                <div class="font-num mt-0.5 text-[18px] leading-tight text-[#45FAD7]">
                  {{ Number(area.areaMu).toLocaleString('en-US') }}
                  <span class="font-sans text-[10px] text-[#9AD3C8]">亩</span>
                </div>
              </div>
              <div class="rounded-[3px] border border-[#175148]/75 bg-[#031211]/90 px-2.5 py-1.5">
                <div class="text-[10.5px] text-[#7DB3A8]">包含标段</div>
                <div class="font-num mt-0.5 text-[18px] leading-tight text-[#66E5FF]">
                  {{ area.blocks?.length || 0 }}
                  <span class="font-sans text-[10px] text-[#9AD3C8]">个</span>
                </div>
              </div>
            </div>

            <!-- 双环形进度对比卡 -->
            <div class="grid grid-cols-2 place-items-center gap-2 border-y border-[#1A6256]/60 py-2.5">
              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1650_2x_88750b7b.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span class="font-num text-white" :class="getRingValueClass(areaPlanned.rawValue)">
                    {{ areaPlanned.rawValue != null ? areaPlanned.rawValue : '--' }}
                  </span>
                  <span v-if="areaPlanned.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  计划进度
                </span>
              </div>

              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1649_2x_1__0a59f570.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span class="font-num text-white" :class="getRingValueClass(areaActual.rawValue)">
                    {{ areaActual.rawValue != null ? areaActual.rawValue : '--' }}
                  </span>
                  <span v-if="areaActual.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  实际进度
                </span>
              </div>
            </div>

            <dl class="divide-y divide-emerald-500/15 text-xs">
              <div class="flex justify-between gap-2 py-2">
                <dt class="shrink-0 text-emerald-200/65">涉及行政村</dt>
                <dd class="text-right text-emerald-50">{{ area.villages }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">计划投资</dt>
                <dd class="text-emerald-50 tabular-nums">{{ formatYuan(area.plannedInvestmentYuan) }}</dd>
              </div>
              <div class="flex justify-between gap-2 py-2">
                <dt class="text-emerald-200/65">实际完成投资</dt>
                <dd class="font-medium text-emerald-300 tabular-nums">{{ formatYuan(area.actualInvestmentYuan) }}</dd>
              </div>
            </dl>
          </div>
        </div>

        <!-- TAB 3: 标段 (F32–F36) -->
        <div v-else-if="activeTab === 'block'">
          <div v-if="!block" class="py-12 text-center text-xs text-emerald-200/55">
            {{ emptyReason || '暂无标段概况数据' }}
          </div>
          <div v-else class="space-y-2.5">
            <div>
              <div class="sci-header-bar flex h-[26px] items-center pl-6 pr-2">
                <h2 class="truncate text-[12.5px] font-bold tracking-wide text-[#F0FFFC]" :title="block.name">{{ block.name }}</h2>
              </div>
              <p class="mt-1 truncate px-0.5 text-[11px] text-[#96CEC4]" :title="block.contractor">
                施工：{{ block.contractor }}
              </p>
              <p class="truncate px-0.5 text-[11px] text-[#7BB1A7]" :title="block.supervisorUnit">
                监理：{{ block.supervisorUnit }}
              </p>
            </div>

            <!-- 双环形进度对比卡（左计划进度蓝环、右实际进度绿环，锁定 248:64 原比例） -->
            <div class="grid grid-cols-2 place-items-center gap-2 border-y border-[#1A6256]/60 py-2">
              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1650_2x_88750b7b.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 72%, transparent 95%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span
                    class="font-num text-white drop-shadow-[0_0_6px_rgba(72,224,255,0.45)]"
                    :class="getRingValueClass(blockPlanned.rawValue)"
                  >
                    {{ blockPlanned.rawValue != null ? blockPlanned.rawValue : '--' }}
                  </span>
                  <span v-if="blockPlanned.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  计划进度
                </span>
              </div>

              <div class="relative flex h-[36px] w-[140px] max-w-full shrink-0 items-center 2xl:h-[40px] 2xl:w-[155px]">
                <span
                  class="pointer-events-none absolute inset-0 bg-[length:100%_100%] bg-no-repeat"
                  style="
                    background-image: url('/assets/aistudio/__1649_2x_1__0a59f570.png');
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                    mask-image: linear-gradient(90deg, #000 0%, #000 76%, transparent 97%);
                  "
                  aria-hidden="true"
                />
                <div class="relative z-10 flex h-[36px] w-[36px] shrink-0 flex-col items-center justify-center gap-[0.5px] pt-[2px] leading-[0.9] 2xl:h-[40px] 2xl:w-[40px]">
                  <span
                    class="font-num text-white drop-shadow-[0_0_6px_rgba(72,255,204,0.45)]"
                    :class="getRingValueClass(blockActual.rawValue)"
                  >
                    {{ blockActual.rawValue != null ? blockActual.rawValue : '--' }}
                  </span>
                  <span v-if="blockActual.rawValue != null" class="text-[7.5px] text-[#D8FFF7] 2xl:text-[8px]">%</span>
                </div>
                <span class="relative z-10 flex-1 whitespace-nowrap pl-2 text-[12px] font-medium tracking-wide text-[#EEFFFC] 2xl:text-[12.5px]">
                  实际进度
                </span>
              </div>
            </div>

            <!-- Quantities (F32) -->
            <div v-if="block.quantities?.length" class="space-y-1">
              <div
                class="flex h-[24px] items-center justify-between bg-[length:100%_100%] bg-no-repeat px-2.5 text-[11px] font-medium text-[#B8F0E5]"
                style="background-image: url('/assets/aistudio/____7f9274c2.png')"
              >
                <span>主要工程量</span>
                <span class="text-[10px] text-[#7DB8AE]">累计完成 / 计划</span>
              </div>
              <div class="divide-y divide-[#154A42]/60 px-1">
                <div
                  v-for="q in block.quantities"
                  :key="q.name"
                  class="flex items-center justify-between py-1 text-xs"
                >
                  <span class="text-[#D4F6EE]">{{ q.name }}</span>
                  <span class="tabular-nums text-[#EEFFFC]">
                    <span class="text-[#45FAD7]">{{ q.completed }}</span>
                    <span class="text-[#7BB1A7]"> / {{ q.planned }} {{ q.unit }}</span>
                  </span>
                </div>
              </div>
            </div>

            <!-- F35 & F36: 一键入库 -->
            <div v-if="showIngest || isIngested" class="space-y-1.5">
              <button
                v-if="showIngest"
                type="button"
                data-testid="ingest-block-btn"
                :disabled="ingesting"
                class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-gradient-to-r from-[#10c99e] to-[#39f8d3] px-3 py-2 text-xs font-semibold text-[#021914] shadow-[0_0_12px_rgba(45,232,196,0.28)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#72FDE1] disabled:cursor-wait disabled:opacity-65"
                @click="$emit('ingest-block')"
              >
                <Database class="h-3.5 w-3.5" />
                {{ ingesting ? '正在校验并入库…' : '一键入库' }}
              </button>
              <div
                v-else-if="isIngested"
                data-testid="ingested-status-label"
                class="flex items-center gap-1.5 text-xs text-[#45FAD7]"
              >
                <CheckCircle2 class="h-3.5 w-3.5 shrink-0" />
                当前标段已完成入库
              </div>
              <p
                v-if="ingestError"
                role="alert"
                data-testid="ingest-error-msg"
                class="rounded border border-rose-400/45 bg-rose-500/15 px-2.5 py-1.5 text-[11px] leading-snug text-rose-200"
              >
                {{ ingestError }}
              </p>
            </div>

            <!-- F33 & F34: Search + Feature List -->
            <div class="space-y-2 pt-1">
              <div
                class="flex h-[24px] items-center justify-between bg-[length:100%_100%] bg-no-repeat px-2.5 text-[11px]"
                style="background-image: url('/assets/aistudio/____7f9274c2.png')"
              >
                <span class="font-medium text-[#B8F0E5]">分项工程清单</span>
                <span class="text-[10.5px] text-[#7DB8AE] tabular-nums">
                  {{ filteredFeatures.length }} / {{ block.features?.length || 0 }}
                </span>
              </div>
              <div
                class="relative overflow-hidden rounded-[3px] bg-[length:100%_100%] bg-no-repeat"
                style="background-image: url('/assets/aistudio/____2x_07184547.png')"
              >
                <Search class="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#58F5D6]/80" />
                <input
                  v-model="searchKeyword"
                  type="search"
                  aria-label="搜索标段工程名称或编码"
                  placeholder="搜索工程名称或编码（仅过滤列表）"
                  class="h-[28px] w-full bg-[#041D1B]/72 pl-8 pr-2.5 text-xs text-[#ECFFF9] placeholder:text-[#78B0A5] focus:outline-none"
                />
              </div>

              <div v-if="filteredFeatures.length === 0" class="py-5 text-center text-xs text-emerald-200/50">
                未找到匹配的工程要素
              </div>
              <ul v-else class="space-y-1">
                <li v-for="feat in filteredFeatures" :key="feat.id || feat.typeCodeUnion">
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[3px] border px-2.5 py-2 text-left transition focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
                    :class="
                      selectedFeatureKey === (feat.typeCodeUnion || feat.id)
                        ? 'border-[#39F8D3] bg-[#0D463C]/85'
                        : 'border-[#1A5D52]/65 bg-[#031412]/80 hover:border-[#39F8D3]/60 hover:bg-[#072622]'
                    "
                    @click="$emit('locate-feature', feat)"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5">
                        <span
                          class="inline-block h-2 w-2 shrink-0 rounded-full"
                          :class="(STATUS_META[feat.status] || STATUS_META.not_started).dotClass"
                        />
                        <span class="truncate text-xs font-medium text-emerald-50" :title="feat.name">
                          {{ feat.name }}
                        </span>
                      </div>
                      <div class="mt-0.5 flex items-center gap-1.5 pl-3.5 text-[10px] text-emerald-200/60 tabular-nums">
                        <span class="truncate">{{ feat.typeCodeUnion || '编码缺失' }}</span>
                        <span>·</span>
                        <span>{{ feat.category }}</span>
                      </div>
                    </div>
                    <div class="flex shrink-0 flex-col items-end gap-0.5">
                      <span
                        class="text-xs font-semibold tabular-nums"
                        :class="feat.progressPercent > 100 ? 'text-amber-300' : 'text-emerald-200'"
                      >
                        {{ feat.progressPercent }}%
                      </span>
                      <span
                        v-if="feat.hasPendingQualityDefect"
                        class="text-[10px] text-rose-300"
                      >
                        待整改
                      </span>
                      <span
                        v-else-if="feat.photoOmissions?.length"
                        class="text-[10px] text-amber-300"
                      >
                        缺影像
                      </span>
                    </div>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- TAB 4: 人员 (F37–F42) -->
        <div v-else class="space-y-4">
          <div v-if="!block" class="py-12 text-center text-xs text-emerald-200/55">
            {{ emptyReason || '暂无人员数据' }}
          </div>
          <template v-else>
            <!-- Recorder platform disconnected degradation banner -->
            <p
              v-if="!recorderConnected"
              data-testid="recorder-disconnected-banner"
              class="rounded border border-amber-400/45 bg-amber-500/12 px-2.5 py-2 text-[11px] leading-snug text-amber-200"
            >
              记录仪平台未连接，设备在线状态、实时视频与视频通话已暂停使用。
            </p>

            <!-- Managers (F37, F39–F42) -->
            <section class="space-y-2">
              <div class="sci-header-bar flex h-[25px] items-center justify-between pl-6 pr-2">
                <h3 class="text-[12px] font-bold tracking-wide text-[#F0FFFC]">监理与管理人员</h3>
                <span class="text-[10px] text-[#84BDB3]">每 60 秒刷新</span>
              </div>

              <div
                v-if="!managers.length"
                data-testid="managers-empty-state"
                class="py-6 text-center text-xs text-emerald-200/55"
              >
                暂无管理人员数据
              </div>

              <ul v-else class="divide-y divide-emerald-500/18">
                <li v-for="person in managers" :key="person.id" class="py-2.5 first:pt-0">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span
                          class="text-xs font-semibold"
                          :class="isPersonOnline(person) ? 'text-emerald-200' : 'text-emerald-50/80'"
                        >
                          {{ person.name }}
                        </span>
                        <span class="text-[11px] text-emerald-200/65">{{ person.role }}</span>
                      </div>
                      <p class="mt-0.5 truncate text-[10px] text-emerald-200/55 tabular-nums">
                        {{ person.unit }} · {{ person.deviceId || '未绑定记录仪' }}
                      </p>
                    </div>
                    <span
                      class="shrink-0 text-[11px] font-medium"
                      :class="
                        !recorderConnected && person.deviceId
                          ? 'text-amber-300/80'
                          : isPersonOnline(person)
                            ? 'text-emerald-300'
                            : 'text-slate-400'
                      "
                    >
                      {{
                        !person.deviceId
                          ? '未绑定'
                          : !recorderConnected
                            ? '未连通'
                            : isPersonOnline(person)
                              ? '在线'
                              : '离线'
                      }}
                    </span>
                  </div>

                  <!-- Action buttons -->
                  <div class="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      :disabled="!isPersonOnline(person)"
                      :aria-label="`查看${person.name}实时视频`"
                      class="sci-action-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40"
                      @click="$emit('open-live-video', person)"
                    >
                      <Video class="h-3 w-3" />
                      实时视频
                    </button>
                    <button
                      type="button"
                      :disabled="!isPersonOnline(person)"
                      :aria-label="`与${person.name}视频通话`"
                      class="sci-action-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40"
                      @click="$emit('open-video-call', person)"
                    >
                      <PhoneCall class="h-3 w-3" />
                      视频通话
                    </button>
                    <button
                      type="button"
                      :disabled="!person.deviceId"
                      :aria-label="`查询${person.name}记录仪轨迹`"
                      class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border px-2 py-1 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40"
                      :class="
                        expandedTrackPersonId === person.id
                          ? 'border-[#39F8D3] bg-[#0F4D42]/90 text-[#7EFFEA]'
                          : 'sci-action-btn'
                      "
                      @click="toggleTrackPicker(person.id)"
                    >
                      <Route class="h-3 w-3" />
                      查询轨迹
                    </button>
                  </div>

                  <!-- F42 Inline Device Track Date Picker -->
                  <div
                    v-if="expandedTrackPersonId === person.id && person.deviceId"
                    class="mt-2 flex items-center gap-1.5 rounded bg-emerald-950/70 p-2"
                  >
                    <input
                      v-model="trackQueryDate"
                      type="date"
                      :aria-label="`${person.name}轨迹查询日期`"
                      class="min-w-0 flex-1 rounded border border-emerald-500/30 bg-[#03120f] px-1.5 py-1 text-[11px] text-emerald-50 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      class="shrink-0 rounded bg-cyan-500 px-2.5 py-1 text-[11px] font-medium text-[#031914] transition hover:bg-cyan-400"
                      @click="$emit('query-device-track', { person, date: trackQueryDate })"
                    >
                      加载轨迹
                    </button>
                  </div>
                </li>
              </ul>
            </section>

            <!-- Workers grouped by crew (F38) -->
            <section class="space-y-2 border-t border-emerald-500/20 pt-3">
              <div class="sci-header-bar flex h-[25px] items-center justify-between pl-6 pr-2">
                <h3 class="text-[12px] font-bold tracking-wide text-[#F0FFFC]">施工人员</h3>
                <span class="text-[10.5px] text-[#84BDB3] tabular-nums">{{ workers.length }} 人</span>
              </div>

              <div v-if="!crewGroups.length" class="py-5 text-center text-xs text-emerald-200/55">
                暂无施工人员数据
              </div>

              <div v-else class="space-y-3">
                <div v-for="group in crewGroups" :key="group.crewName">
                  <div class="flex items-center justify-between border-b border-emerald-500/20 pb-1 text-[11px]">
                    <span class="font-medium text-emerald-300/90">{{ group.crewName }}</span>
                    <span class="text-emerald-200/55 tabular-nums">{{ group.members.length }} 人</span>
                  </div>
                  <ul class="divide-y divide-emerald-500/10">
                    <li
                      v-for="w in group.members"
                      :key="w.id"
                      class="flex items-center justify-between py-1.5 text-xs"
                    >
                      <div>
                        <span class="text-emerald-50">{{ w.name }}</span>
                        <span class="ml-1.5 text-[11px] text-emerald-200/60">{{ w.trade }}</span>
                      </div>
                      <span
                        class="text-[11px]"
                        :class="w.status === '在岗' ? 'text-emerald-300/85' : 'text-slate-400'"
                      >
                        {{ w.status }}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>

    <!-- Collapsed Trigger（复用一屏贴边斜面竖向页签 + 右侧弧形装饰线） -->
    <template v-else>
      <img
        src="/assets/aistudio/_______2_2x_1934034d.png"
        alt=""
        class="pointer-events-none absolute bottom-0 right-[30px] top-0 hidden h-full w-[68px] select-none object-fill opacity-85 xl:block"
      />
      <button
        type="button"
        data-testid="expand-right-drawer"
        aria-label="展开右侧概况面板"
        title="点击展开项目概况"
        class="group pointer-events-auto relative flex h-[230px] w-[46px] cursor-pointer flex-col items-center justify-between overflow-hidden py-4 focus:outline-none focus:ring-1 focus:ring-[#4AFCE0]"
        @click="$emit('update:open', true)"
      >
        <img
          src="/assets/aistudio/_____2x_1__77cde2c0.png"
          alt=""
          class="pointer-events-none absolute inset-0 h-full w-full object-fill opacity-95 transition-opacity group-hover:opacity-100"
        />
        <span class="relative z-10 flex flex-1 items-center justify-center pl-[6px] text-[12.5px] font-semibold tracking-[0.22em] text-[#E8FFFA] transition-colors [writing-mode:vertical-rl] group-hover:text-[#78FFE3]">
          项目概况
        </span>
        <span class="relative z-10 flex shrink-0 items-center justify-center pl-[6px]">
          <img
            src="/assets/aistudio/___2x_1__137bf6d6.png"
            alt=""
            class="h-4 w-4 object-contain transition-transform group-hover:scale-110"
          />
        </span>
      </button>
    </template>
  </aside>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import {
  CheckCircle2,
  ChevronsRight,
  Database,
  PhoneCall,
  Route,
  Search,
  Video,
} from 'lucide-vue-next';
import {
  capProgressPercent,
  filterFeaturesBySearch,
  formatYuan,
  getTodayIso,
  groupWorkersByCrew,
  STATUS_META,
} from '../expoLogic.js';

const props = defineProps({
  open: { type: Boolean, default: true },
  activeTab: { type: String, default: 'block' },
  tabLoading: { type: Boolean, default: false },
  project: { type: Object, default: null },
  area: { type: Object, default: null },
  block: { type: Object, default: null },
  emptyReason: { type: String, default: '' },
  selectedFeatureKey: { type: String, default: null },
  showIngest: { type: Boolean, default: false },
  isIngested: { type: Boolean, default: false },
  ingesting: { type: Boolean, default: false },
  ingestError: { type: String, default: '' },
  recorderConnected: { type: Boolean, default: true },
  onlineMap: { type: Object, default: () => ({}) },
});

defineEmits([
  'update:open',
  'update:activeTab',
  'locate-feature',
  'ingest-block',
  'open-live-video',
  'open-video-call',
  'query-device-track',
]);

const tabs = [
  { key: 'project', label: '项目' },
  { key: 'area', label: '项目区' },
  { key: 'block', label: '标段' },
  { key: 'personnel', label: '人员' },
];

const searchKeyword = ref('');
const expandedTrackPersonId = ref(null);
const trackQueryDate = ref(getTodayIso());

watch(
  () => props.block?.id,
  () => {
    searchKeyword.value = '';
    expandedTrackPersonId.value = null;
    trackQueryDate.value = getTodayIso();
  }
);

const projActual = computed(() => capProgressPercent(props.project?.actualProgress));
const projPlanned = computed(() => capProgressPercent(props.project?.plannedProgress));
const areaActual = computed(() => capProgressPercent(props.area?.actualProgress));
const areaPlanned = computed(() => capProgressPercent(props.area?.plannedProgress));
const blockActual = computed(() => capProgressPercent(props.block?.actualProgress));
const blockPlanned = computed(() => capProgressPercent(props.block?.plannedProgress));

function getRingValueClass(rawValue) {
  const len = rawValue == null ? 2 : String(rawValue).length;
  if (len >= 4) return 'text-[9px] tracking-[-0.04em] 2xl:text-[10.5px]';
  if (len === 3) return 'text-[10px] tracking-[-0.03em] 2xl:text-[11.5px]';
  return 'text-[11.5px] 2xl:text-[12.5px]';
}

const filteredFeatures = computed(() =>
  filterFeaturesBySearch(props.block?.features || [], searchKeyword.value)
);

const managers = computed(() => props.block?.managers || []);
const workers = computed(() => props.block?.workers || []);
const crewGroups = computed(() => groupWorkersByCrew(workers.value));

function isPersonOnline(person) {
  if (!props.recorderConnected || !person?.deviceId) return false;
  if (Object.prototype.hasOwnProperty.call(props.onlineMap, person.id)) {
    return Boolean(props.onlineMap[person.id]);
  }
  return Boolean(person.online);
}

function toggleTrackPicker(personId) {
  expandedTrackPersonId.value = expandedTrackPersonId.value === personId ? null : personId;
}
</script>
