<template>
  <section class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
    <header class="flex items-center gap-3 border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
      <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]"><Icon name="lucide:git-branch" class="h-5 w-5" /></span>
      <div>
        <h3 class="text-base font-semibold text-slate-900">Breeding history</h3>
        <p class="mt-0.5 text-sm text-slate-500">Attempts and outcomes recorded for this cow.</p>
      </div>
    </header>

    <div v-if="loading" class="space-y-3 p-4 sm:p-5" aria-label="Loading breeding history">
      <div v-for="item in 2" :key="item" class="h-16 animate-pulse rounded-xl bg-[#f4f5f0]" />
    </div>
    <div v-else-if="errorMessage" role="alert" class="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:m-5">{{ errorMessage }}</div>

    <div v-else-if="rows.length === 0" class="flex flex-col items-center px-5 py-10 text-center">
      <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:git-branch" class="h-6 w-6" /></span>
      <h4 class="mt-3 text-sm font-semibold text-slate-900">No breeding attempts yet</h4>
    </div>

    <div v-else>
      <div class="space-y-3 p-4 sm:hidden">
        <article v-for="row in sortedRows" :key="row.id" class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-slate-900">{{ formatAttemptDate(row.attempt_time) }}</p>
              <p class="mt-1 text-xs text-slate-500">Bull · {{ row.sire_name || row.sire_breed || row.sire_id || 'Not recorded' }}</p>
            </div>
            <span :class="resultClass(row.result)" class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">{{ row.result || 'Open' }}</span>
          </div>
          <p class="mt-3 border-t border-[#e8e9e1] pt-3 text-xs text-slate-500">Method <span class="ml-1 font-semibold text-slate-700">{{ row.method || 'Not recorded' }}</span></p>
        </article>
      </div>

      <div class="hidden overflow-x-auto sm:block">
        <table class="min-w-full divide-y divide-[#e8e9e1]">
          <thead class="bg-[#f7f7f2]">
            <tr>
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Date</th>
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Sire</th>
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Method</th>
              <th class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Outcome</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#f0f0eb]">
            <tr v-for="row in sortedRows" :key="row.id" class="transition hover:bg-[#fafaf7]">
              <td class="whitespace-nowrap px-5 py-3 text-sm font-medium text-slate-700">{{ formatAttemptDate(row.attempt_time) }}</td>
              <td class="px-5 py-3 text-sm text-slate-700">{{ row.sire_name || row.sire_breed || row.sire_id || 'Not recorded' }}</td>
              <td class="px-5 py-3 text-sm text-slate-600">{{ row.method || 'Not recorded' }}</td>
              <td class="px-5 py-3"><span :class="resultClass(row.result)" class="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">{{ row.result || 'Open' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useBreedingEvents } from '~/composables/useBreedingEvents'
import { getErrorMessage } from '~/utils/errorHandler'

const props = defineProps<{ cowId?: string | null }>()
const { fetchBreedingEvents, breedingHistoryRefreshKey } = useBreedingEvents()

interface BreedingRow {
  id: string
  attempt_time: string
  sire_id?: string | null
  sire_name?: string | null
  sire_breed?: string | null
  result?: string | null
  notes?: string | null
  cow_id?: string | null
  method?: string | null
}

const rows = ref<BreedingRow[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const errorMessage = computed(() => error.value)

const fetchHistory = async () => {
  if (!props.cowId) {
    rows.value = []
    loading.value = false
    error.value = null
    return
  }

  loading.value = true
  error.value = null
  try {
    const events = await fetchBreedingEvents(props.cowId)
    rows.value = events.map(e => ({
      id: e.id,
      attempt_time: e.attempt_time || e.created_at,
      method: e.method,
      sire_id: e.sire_id,
      sire_name: e.sire_name,
      sire_breed: e.sire_breed,
      result: e.result,
      notes: e.notes,
      cow_id: e.cow_id
    }))
  } catch (error_: unknown) {
    error.value = getErrorMessage(error_)
    rows.value = []
  } finally {
    loading.value = false
  }
}

watch(() => [props.cowId, breedingHistoryRefreshKey.value], async () => {
  await fetchHistory()
}, { immediate: true })

const sortedRows = computed(() => {
  return [...rows.value].sort((a, b) => new Date(b.attempt_time).getTime() - new Date(a.attempt_time).getTime())
})

const formatAttemptDate = (value: string) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

const resultClass = (result?: string | null) => {
  if (result === 'confirmed') return 'bg-[#e9eee2] text-[#4f5b44]'
  if (result === 'pending') return 'bg-[#f4f0e5] text-[#7b6840]'
  return 'bg-slate-100 text-slate-600'
}
</script>
