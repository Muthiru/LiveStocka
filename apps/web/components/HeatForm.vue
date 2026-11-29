<template>
  <form class="space-y-5 rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:space-y-6 sm:p-5" @submit.prevent="onSubmit">
    <div class="flex items-center justify-between gap-3 border-b border-[#ecece5] pb-4">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]">
            <Icon name="lucide:activity" class="h-5 w-5" />
          </div>
          <div><h4 class="text-base font-semibold text-slate-900">Record heat</h4></div>
        </div>
      <div v-if="!cowIdProvided" class="hidden text-right text-xs text-slate-500 sm:block">Choose a cow above to continue</div>
    </div>

    <div v-if="!cowIdProvided" class="space-y-2">
      <div class="h-10 rounded-lg bg-slate-100 animate-pulse" />
      <div class="h-10 rounded-lg bg-slate-100 animate-pulse" />
      <div class="h-16 rounded-lg bg-slate-100 animate-pulse" />
      <div class="flex items-center">
        <div class="h-10 w-28 rounded-lg bg-slate-200 animate-pulse" />
      </div>
    </div>

    <div v-else>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label for="event_time" class="mb-1.5 block text-sm font-medium text-slate-700">Standing heat first observed at *</label>
          <input id="event_time" v-model="event_time" type="datetime-local" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
        </div>

        <div>
          <label for="intensity" class="mb-1.5 block text-sm font-medium text-slate-700">Heat Intensity</label>
          <div class="relative">
            <select id="intensity" v-model="intensity" class="block w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="strong">Strong</option>
            </select>
            <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-[#e5e7df] bg-[#fafaf7] p-3.5 sm:p-4">
        <div class="mb-1 text-sm font-semibold text-slate-800">Heat signs observed</div>
        <p class="mb-3 text-xs text-slate-500">Choose every sign you noticed.</p>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label v-for="s in signsList" :key="s" class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-[#e3e5dc] bg-white px-3 py-2.5 text-sm text-slate-700 transition hover:border-[#cbd2bd] hover:bg-[#f7f8f3] has-[:checked]:border-[#bdc7ad] has-[:checked]:bg-[#f2f5ec]">
            <input v-model="signs" type="checkbox" :value="s" class="h-4 w-4 rounded border-slate-300 text-[#626b4e] focus:ring-[#727d62]">
            <span>{{ s }}</span>
          </label>
        </div>
      </div>

      <div>
        <label for="detected_by" class="mb-1.5 block text-sm font-medium text-slate-700">Detected By</label>
        <input id="detected_by" v-model="detected_by" type="text" placeholder="Observer name or tag" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
      </div>

      <div>
        <label for="notes" class="mb-1.5 block text-sm font-medium text-slate-700">Notes</label>
        <textarea id="notes" v-model="notes" rows="3" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15" />
      </div>

        <div class="flex flex-col gap-3 border-t border-[#ecece5] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <button type="submit" :disabled="loading || !cowIdProvided" class="record-submit inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-4 focus:ring-[#727d62]/20 disabled:cursor-not-allowed disabled:opacity-50">
            <Icon name="lucide:check" class="mr-2 h-4 w-4" />
            <span v-if="!loading">Record Heat</span>
            <span v-else>Saving...</span>
          </button>
        </div>
        <div v-if="error" class="text-sm text-red-600">{{ error }}</div>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAsyncOperation } from '~/composables/useAsyncOperation'

const props = defineProps<{ cowId?: string | null }>()

const defaultEventTime = (() => {
  const d = new Date()
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
})()
const event_time = ref<string>(defaultEventTime)
const detected_by = ref('')
const notes = ref('')
const intensity = ref('moderate')
const signs = ref<string[]>([])
const signsList = ['Mounting behavior', 'Mucus discharge', 'Restlessness', 'Decreased appetite', 'Vocalization', 'Swollen vulva']

const { createHeatEvent } = useBreedingEvents()

const op = useAsyncOperation(async () => {
  if (!props.cowId) throw new Error('Cow ID is required')
  const result = await createHeatEvent({
    cow_id: props.cowId,
    signs: signs.value,
    event_time: event_time.value,
    intensity: intensity.value,
    detected_by: detected_by.value,
    notes: notes.value
  })
  return result
})

const loading = op.loading
const error = op.error
const cowIdProvided = computed(() => !!props.cowId)

const onSubmit = async () => {
  const data = await op.execute()
  if (data) {
    // Trigger refresh of breeding windows and heat dropdowns
    await Promise.allSettled([
      refreshNuxtData('active-windows'),
      refreshNuxtData('breeding-follow-ups')
    ])
    // Also refresh the specific cow's heats in any BreedingForm
    if (props.cowId) {
      await refreshNuxtData(`heats-${props.cowId}`)
    }
  }
}

</script>

<style scoped>
form input:not([type='checkbox']),
form select,
form textarea {
  border-color: #dfe2d8;
  border-radius: 0.75rem;
  padding: 0.7rem 0.85rem;
}

form input:not([type='checkbox']):focus,
form select:focus,
form textarea:focus {
  border-color: #858e73;
  box-shadow: 0 0 0 3px rgb(114 125 98 / 16%);
}

form textarea {
  min-height: 5rem;
  resize: vertical;
}

.record-submit {
  background-color: #626b4e !important;
  color: #fff !important;
}

.record-submit:hover:not(:disabled) {
  background-color: #525b40 !important;
}

.record-submit:disabled {
  background-color: #a8ad9c !important;
}
</style>
