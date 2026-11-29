<template>
  <form class="space-y-5 rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:space-y-6 sm:p-5" @submit.prevent="onSubmit">
    <div class="flex items-center justify-between gap-3 border-b border-[#ecece5] pb-4">
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]">
          <Icon name="lucide:git-branch" class="h-5 w-5" />
        </div>
        <div><h4 class="text-base font-semibold text-slate-900">Record breeding</h4><p class="mt-0.5 text-xs text-slate-500">Link a heat event to the breeding attempt.</p></div>
      </div>
      <div v-if="!props.cowId" class="hidden text-right text-xs text-slate-500 sm:block">Choose a cow above to continue</div>
    </div>

    <div v-if="!props.cowId || heatsPending" class="space-y-2">
      <div class="h-10 rounded-lg bg-slate-100 animate-pulse" />
      <div class="h-10 rounded-lg bg-slate-100 animate-pulse" />
      <div class="h-16 rounded-lg bg-slate-100 animate-pulse" />
      <div class="flex items-center">
        <div class="h-10 w-32 rounded-lg bg-slate-200 animate-pulse" />
      </div>
    </div>

    <div v-else>
      <div class="space-y-4">
        <div class="rounded-xl border border-[#e5e7df] bg-[#fafaf7] p-4 sm:p-5">
          <div class="mb-3 flex items-center justify-between gap-3">
            <div>
              <h5 class="text-sm font-semibold text-slate-900">Breeding details</h5>
              <p class="text-xs text-slate-500">Pick the heat event and breeding method first.</p>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <label for="heat_event_id" class="mb-1.5 block text-sm font-medium text-slate-700">Heat Event *</label>
              <div class="relative">
                <select id="heat_event_id" v-model="heat_event_id" class="block w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
                  <option value="" disabled>Select from recent heat events...</option>
                  <option v-for="h in heats" :key="h.id" :value="h.id">{{ h.cow_name || h.cow_id }} — {{ new Date(h.event_time).toLocaleString() }}</option>
                </select>
                <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label for="method" class="mb-1.5 block text-sm font-medium text-slate-700">Breeding Method *</label>
                <div class="relative">
                  <select id="method" v-model="method" class="block w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
                    <option value="ai">Artificial Insemination</option>
                    <option value="natural">Natural</option>
                  </select>
                  <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
              <div>
                <label for="sire_breed" class="mb-1.5 block text-sm font-medium text-slate-700">Bull Breed *</label>
                <div class="relative">
                  <select id="sire_breed" v-model="sire_breed" class="block w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
                    <option value="" disabled>Select bull breed...</option>
                    <option v-for="breed in cowBreeds" :key="breed" :value="breed">{{ breed }}</option>
                  </select>
                  <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-[#e5e7df] bg-white p-4 sm:p-5">
          <div class="mb-3 flex items-center justify-between gap-3">
            <div>
              <h5 class="text-sm font-semibold text-slate-900">Additional details</h5>
              <p class="text-xs text-slate-500">Optional tracking fields for semen, staff, and cost.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label for="semen_batch" class="mb-1.5 block text-sm font-medium text-slate-700">Semen Batch Number</label>
              <input id="semen_batch" v-model="semen_batch" placeholder="e.g., SEM-2024-001" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
            </div>
            <div>
              <label for="technician" class="mb-1.5 block text-sm font-medium text-slate-700">Technician Name</label>
              <input id="technician" v-model="technician" placeholder="Name of person performing AI" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
            </div>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label for="bcs" class="mb-1.5 block text-sm font-medium text-slate-700">Body Condition Score (1-5)</label>
              <input id="bcs" v-model="bcs" placeholder="e.g., 3.5" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
            </div>
            <div>
              <label for="cost" class="mb-1.5 block text-sm font-medium text-slate-700">Cost</label>
              <input id="cost" v-model.number="cost" type="number" step="0.01" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15">
            </div>
          </div>
        </div>

        <div>
          <label for="notes" class="mb-1.5 block text-sm font-medium text-slate-700">Notes</label>
          <textarea id="notes" v-model="notes" rows="3" placeholder="Optional observations or instructions" class="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15" />
        </div>

        <div class="flex flex-col gap-3 border-t border-[#ecece5] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" :disabled="loading" class="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#626b4e] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#525b40] focus:outline-none focus:ring-4 focus:ring-[#727d62]/20 disabled:cursor-not-allowed disabled:bg-[#a8ad9c] disabled:opacity-50">
            <Icon name="lucide:check" class="mr-2 h-4 w-4" />
            <span v-if="!loading">Record Breeding</span>
            <span v-else>Saving...</span>
          </button>
          <div v-if="error" class="text-sm text-red-600">{{ error }}</div>
        </div>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAsyncOperation } from '~/composables/useAsyncOperation'
import { useBreedingEvents } from '~/composables/useBreedingEvents'
import { cowBreeds } from '~/utils/cowBreeds'

const props = defineProps<{ cowId?: string | null }>()

const heat_event_id = ref<string | null>(null)
const sire_id = ref<string | null>(null)
const sire_breed = ref('')
const notes = ref('')
const method = ref('ai')
const semen_batch = ref('')
const technician = ref('')
const bcs = ref('')
const cost = ref<number | null>(null)

interface HeatOption { id: string; cow_id: string; cow_name?: string; event_time: string }
const { fetchHeatEvents, createBreedingEvent } = useBreedingEvents()

const heatsKey = computed(() => `heats-${props.cowId || 'none'}`)
const { data: heatsData, pending: heatsPending } = await useAsyncData<HeatOption[]>(heatsKey, async () => {
  if (!props.cowId) return [] as HeatOption[]
  const events = await fetchHeatEvents(props.cowId)
  return events.map(e => ({
    id: e.id,
    cow_id: e.cow_id,
    cow_name: e.cow_name,
    event_time: e.event_time
  })) as HeatOption[]
}, { server: false })

watch(() => props.cowId, () => {
  heat_event_id.value = null
})

const op = useAsyncOperation(async () => {
  if (!props.cowId) throw new Error('Cow ID is required')
  const result = await createBreedingEvent({
    cow_id: props.cowId,
    heat_event_id: heat_event_id.value,
    sire_id: sire_id.value,
    sire_breed: sire_breed.value || null,
    method: method.value,
    semen_batch: semen_batch.value || null,
    technician: technician.value || null,
    bcs: bcs.value ? Number.parseFloat(bcs.value) : null,
    cost: cost.value,
    notes: notes.value
  })
  return result
})

const heats = heatsData

const loading = op.loading
const error = op.error

const onSubmit = async () => {
  const result = await op.execute()
  if (result) {
    await Promise.all([
      refreshNuxtData('breeding-follow-ups'),
      refreshNuxtData('active-windows')
    ]).catch((error: unknown) => {
      console.error('Failed to refresh breeding follow-ups:', error)
    })
  }
}
</script>
