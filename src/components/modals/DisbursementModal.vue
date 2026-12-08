<script setup>
import { computed, ref, watch } from 'vue';
import { FileUp, X } from 'lucide-vue-next';

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  sections: { type: Array, required: true },
  onSubmit: { type: Function, required: true },
});

const emit = defineEmits(['close']);

const CATEGORIES = [
  '进度款申请表',
  '监理工程量审核单',
  '财务拨付凭证',
  '竣工结算初审单',
];

const selectedSectionKey = ref('');
const amount = ref('');
const materialCategory = ref('进度款申请表');
const materialName = ref('');
const operator = ref('建设单位财务专办');
const remark = ref('');
const errorMsg = ref('');
const successMsg = ref('');
const fileInputRef = ref(null);

watch(
  () => [props.isOpen, props.sections],
  () => {
    if (props.isOpen && props.sections.length > 0 && !selectedSectionKey.value) {
      selectedSectionKey.value = `${props.sections[0].projectId}::${props.sections[0].sectionId}`;
    }
  },
  { immediate: true }
);

const activeSection = computed(
  () =>
    props.sections.find((s) => `${s.projectId}::${s.sectionId}` === selectedSectionKey.value) ??
    props.sections[0]
);

function handleFileChange(e) {
  const file = e.target.files?.[0];
  if (file) {
    materialName.value = file.name;
    errorMsg.value = '';
  }
}

function handleSectionChange(val) {
  selectedSectionKey.value = val;
  errorMsg.value = '';
  successMsg.value = '';
}

function handleFormSubmit() {
  errorMsg.value = '';
  successMsg.value = '';
  if (!activeSection.value) {
    errorMsg.value = '当前筛选年份下暂无施工中标段';
    return;
  }
  const parsedAmount = Number(amount.value);
  const result = props.onSubmit({
    projectId: activeSection.value.projectId,
    sectionId: activeSection.value.sectionId,
    amount: parsedAmount,
    materialName: materialName.value,
    materialCategory: materialCategory.value,
    operator: operator.value,
    remark: remark.value,
  });
  if (!result.ok) {
    errorMsg.value = result.error ?? '提交失败，请检查输入';
    return;
  }
  successMsg.value = `已成功向「${activeSection.value.sectionName}」拨付 ${parsedAmount} 万元（累计第 ${
    activeSection.value.disbursementCount + 1
  } 次拨付）`;
  amount.value = '';
  materialName.value = '';
  remark.value = '';
}
</script>

<template>
  <div
    v-if="isOpen"
    role="dialog"
    aria-modal="true"
    aria-labelledby="disbursement-modal-title"
    class="fixed inset-0 z-50 flex items-center justify-center bg-[#010807]/80 backdrop-blur-sm p-4"
  >
    <div class="w-full max-w-2xl sci-card rounded-[6px] overflow-hidden">
      <header class="flex items-start justify-between gap-3 px-4 py-2.5 border-b border-[#1A6256]/70 bg-[#041B19]/90">
        <div class="flex-1 min-w-0">
          <div class="sci-header-bar h-[26px] pl-6 pr-3 flex items-center">
            <h2
              id="disbursement-modal-title"
              class="text-[13px] font-bold text-[#F0FFFC] tracking-wide truncate"
            >
              施工中标段拨付材料上传与资金拨付
            </h2>
          </div>
          <p class="text-[11px] text-[#9BD5CA] mt-1 pl-1">
            建设单位在施工状态标段中上传佐证材料并填写拨付金额，支持同一标段多次拨付
          </p>
        </div>
        <button
          type="button"
          aria-label="关闭拨付录入窗口"
          class="p-1.5 text-[#78C7B8] hover:text-[#F0FFFC] rounded hover:bg-[#0B3731] border border-transparent hover:border-[#2AA590]/60 transition-colors cursor-pointer shrink-0"
          @click="emit('close')"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <div class="p-5 max-h-[82vh] overflow-y-auto panel-scroll">
        <div
          v-if="sections.length === 0"
          class="py-10 text-center text-sm text-[#7EB3A9]"
        >
          当前区域筛选下暂无处于「施工中」状态的标段。
        </div>
        <form v-else class="flex flex-col gap-4" @submit.prevent="handleFormSubmit">
          <div>
            <label
              for="disbursement-section-select"
              class="block text-xs font-medium text-[#A9DFD4] mb-1"
            >
              选择施工中标段
            </label>
            <select
              id="disbursement-section-select"
              :value="`${activeSection.projectId}::${activeSection.sectionId}`"
              class="w-full px-3 py-2 text-xs bg-[#031614] text-[#E6FAF5] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              @change="handleSectionChange($event.target.value)"
            >
              <option
                v-for="s in sections"
                :key="`${s.projectId}::${s.sectionId}`"
                :value="`${s.projectId}::${s.sectionId}`"
                class="bg-[#041A18] text-[#E6FAF5]"
              >
                {{ s.projectName }} — {{ s.sectionName }}（剩余可拨 {{ s.remainingDisbursable }} 万元）
              </option>
            </select>
          </div>

          <div class="grid grid-cols-4 gap-2 p-3 rounded-[4px] bg-[#041A18]/90 border border-[#195E53]/80 text-xs">
            <div>
              <div class="text-[10px] text-[#7FB9AE]">中标金额</div>
              <div class="font-num text-[15px] text-white mt-0.5">
                {{ activeSection.bidAmount }} <span class="font-sans text-[10px] text-[#8ACBC0]">万元</span>
              </div>
            </div>
            <div>
              <div class="text-[10px] text-[#7FB9AE]">累计已拨付</div>
              <div class="font-num text-[15px] text-[#FFD166] mt-0.5">
                {{ activeSection.disbursedAmount }} <span class="font-sans text-[10px] text-[#8ACBC0]">万元</span>
              </div>
            </div>
            <div>
              <div class="text-[10px] text-[#7FB9AE]">剩余可拨付</div>
              <div class="font-num text-[15px] text-[#45FAD7] mt-0.5">
                {{ activeSection.remainingDisbursable }} <span class="font-sans text-[10px] text-[#8ACBC0]">万元</span>
              </div>
            </div>
            <div>
              <div class="text-[10px] text-[#7FB9AE]">历史拨付次数</div>
              <div class="font-num text-[15px] text-[#66E5FF] mt-0.5">
                {{ activeSection.disbursementCount }} <span class="font-sans text-[10px] text-[#8ACBC0]">次</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                for="disbursement-amount-input"
                class="block text-xs font-medium text-[#A9DFD4] mb-1"
              >
                本次拨付金额（万元）
              </label>
              <input
                id="disbursement-amount-input"
                v-model="amount"
                type="number"
                step="0.01"
                min="0.01"
                :placeholder="`最大可填 ${activeSection.remainingDisbursable}`"
                class="w-full px-3 py-2 text-xs font-mono-num bg-[#031614] text-[#E6FAF5] placeholder:text-[#5B8F85] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              />
            </div>
            <div>
              <label
                for="disbursement-category-select"
                class="block text-xs font-medium text-[#A9DFD4] mb-1"
              >
                拨付材料类型
              </label>
              <select
                id="disbursement-category-select"
                v-model="materialCategory"
                class="w-full px-3 py-2 text-xs bg-[#031614] text-[#E6FAF5] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              >
                <option v-for="c in CATEGORIES" :key="c" :value="c" class="bg-[#041A18] text-[#E6FAF5]">
                  {{ c }}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label
              for="disbursement-material-name"
              class="block text-xs font-medium text-[#A9DFD4] mb-1"
            >
              上传拨付材料（必填）
            </label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input
                id="disbursement-material-name"
                v-model="materialName"
                type="text"
                placeholder="请点击右侧选择文件上传，或填写材料编号文件名"
                class="flex-1 px-3 py-2 text-xs bg-[#031614] text-[#E6FAF5] placeholder:text-[#5B8F85] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              />
              <button
                type="button"
                class="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium sci-action-btn rounded-[3px] cursor-pointer whitespace-nowrap shrink-0"
                @click="fileInputRef?.click()"
              >
                <FileUp class="w-3.5 h-3.5" aria-hidden="true" />
                <span>选择文件</span>
              </button>
              <input
                ref="fileInputRef"
                type="file"
                class="hidden"
                @change="handleFileChange"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                for="disbursement-operator-input"
                class="block text-xs font-medium text-[#A9DFD4] mb-1"
              >
                建设单位经办人
              </label>
              <input
                id="disbursement-operator-input"
                v-model="operator"
                type="text"
                class="w-full px-3 py-2 text-xs bg-[#031614] text-[#E6FAF5] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              />
            </div>
            <div>
              <label
                for="disbursement-remark-input"
                class="block text-xs font-medium text-[#A9DFD4] mb-1"
              >
                拨付说明（选填）
              </label>
              <input
                id="disbursement-remark-input"
                v-model="remark"
                type="text"
                placeholder="如：三期工程量进度款"
                class="w-full px-3 py-2 text-xs bg-[#031614] text-[#E6FAF5] placeholder:text-[#5B8F85] border border-[#1E6E61] rounded-[3px] focus:outline-none focus:border-[#42FAD7]"
              />
            </div>
          </div>

          <div
            v-if="errorMsg"
            role="alert"
            class="px-3 py-2 text-xs text-rose-200 bg-rose-950/65 border border-rose-500/55 rounded-[3px]"
          >
            {{ errorMsg }}
          </div>

          <div
            v-if="successMsg"
            role="status"
            class="px-3 py-2 text-xs text-[#79FFE3] bg-[#07332C]/85 border border-[#38F7D2]/55 rounded-[3px]"
          >
            {{ successMsg }}
          </div>

          <div class="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              class="px-4 py-1.5 text-xs font-medium text-[#9BD5CA] bg-[#041B19] hover:bg-[#082E2A] border border-[#1B5C52] rounded-[3px] transition-colors cursor-pointer"
              @click="emit('close')"
            >
              关闭
            </button>
            <button
              type="submit"
              class="px-4 py-1.5 text-xs font-semibold text-[#021412] bg-gradient-to-r from-[#2EE6B8] to-[#52FFE1] hover:brightness-110 rounded-[3px] shadow-[0_0_12px_rgba(66,250,215,0.3)] transition-all cursor-pointer"
            >
              确认提交拨付
            </button>
          </div>

          <div class="pt-3 border-t border-[#164C44]/75">
            <div class="text-xs font-medium text-[#A9DFD4] mb-2">
              本标段历史拨付台账（共 {{ activeSection.disbursements.length }} 笔）
            </div>
            <div class="flex flex-col gap-1.5 max-h-36 overflow-y-auto panel-scroll pr-1.5">
              <div
                v-for="d in activeSection.disbursements"
                :key="d.id"
                class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[3px] bg-[#041A18]/85 border border-[#175148]/75 text-[11px]"
              >
                <div class="min-w-0">
                  <div class="text-[#E6FAF5] truncate">
                    {{ d.materialCategory }} · {{ d.materialName }}
                  </div>
                  <div class="text-[10px] text-[#76ABA1]">
                    {{ d.disbursedAt }} · 经办：{{ d.operator }}
                  </div>
                </div>
                <span class="font-num text-[13px] text-[#FFD166] shrink-0">
                  +{{ d.amount }} <span class="font-sans text-[10px]">万元</span>
                </span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
