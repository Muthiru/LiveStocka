<template>
  <section class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
    <header class="flex items-center gap-3 border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
      <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]"><Icon name="lucide:clock-3" class="h-4 w-4" /></span>
      <div><h3 class="text-sm font-semibold text-slate-900">AI timing after standing heat</h3><p class="mt-0.5 text-xs text-slate-500">Suggested conventional AI window: 12–18 hours after standing heat begins</p></div>
    </header>

    <div v-if="loading" class="space-y-3 p-4 sm:p-5" aria-label="Loading active breeding windows">
      <div v-for="item in 2" :key="item" class="h-24 animate-pulse rounded-xl bg-[#f4f5f0]" />
    </div>
    <div v-else-if="error" role="alert" class="m-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 sm:m-5">{{ error }}</div>
    <div v-else-if="windows.length === 0" class="flex flex-col items-center px-5 py-8 text-center">
      <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:calendar-check" class="h-5 w-5" /></span>
      <p class="mt-3 text-sm font-semibold text-slate-800">No active windows</p>
      <p class="mt-1 max-w-xs text-xs leading-5 text-slate-500">Record when standing heat first begins to see the suggested AI timing window.</p>
    </div>
    <ul v-else class="space-y-3 p-4 sm:p-5">
      <li v-for="w in windows" :key="w.heat_event_id" class="rounded-xl border border-[#e6e8e0] bg-white p-3.5 sm:p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div><div class="text-sm font-semibold text-slate-900">{{ w.cow_name || w.cow_id }}</div><div class="mt-1 text-xs text-slate-500">Heat detected {{ formatDateTime(w.event_time) }}</div></div>
          <span :class="w.status === 'upcoming' ? 'bg-sky-50 text-sky-700' : w.status === 'open' ? 'bg-[#e9eee2] text-[#4f5b44]' : 'bg-[#f4f0e5] text-[#77643b]'" class="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">{{ w.status === 'upcoming' ? 'Upcoming' : w.status === 'open' ? 'AI window open' : 'Window closing' }}</span>
        </div>
        <div class="mt-3 rounded-lg bg-[#fafaf7] p-3 text-xs text-slate-600">
          <div class="flex justify-between gap-2"><span>Suggested window starts</span><span class="font-semibold text-slate-700">{{ formatDate(w.window_start) }}</span></div>
          <div class="mt-1 flex justify-between gap-2"><span>Suggested window ends</span><span class="font-semibold text-slate-700">{{ formatDate(w.window_end) }}</span></div>
        </div>
        <div class="mt-3">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-[#eceee7]"><div class="h-full rounded-full bg-[#788268] transition-all" :style="{ width: progressFor(w) + '%' }" /></div>
          <div class="mt-1 text-[11px] text-slate-500">{{ w.status === 'upcoming' ? 'Suggested window has not started' : `${progressFor(w)}% of the suggested window elapsed` }}</div>
        </div>
        <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <NuxtLink :to="`/cow/${w.cow_id}`" class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#dfe2d8] bg-white px-3 py-2 text-xs font-semibold text-[#4f5b44] transition hover:bg-[#f7f8f3]"><Icon name="lucide:eye" class="h-4 w-4" /> View cow</NuxtLink>
          <button type="button" class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#626b4e] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#525b40] disabled:cursor-not-allowed disabled:opacity-50" :disabled="loadingMap[w.heat_event_id]" @click="markAsBred(w)"><Icon name="lucide:check" class="h-4 w-4" />{{ loadingMap[w.heat_event_id] ? 'Saving…' : 'Mark as bred' }}</button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useBreedingEvents, type ActiveBreedingWindow } from '~/composables/useBreedingEvents'
import { getErrorMessage } from '~/utils/errorHandler'

const loadingMap = ref<Record<string, boolean>>({})

const formatDate = (s: string | null | undefined) => s ? new Date(s).toLocaleDateString() : '—'
const formatDateTime = (s: string | null | undefined) => s ? new Date(s).toLocaleString() : '—'

const { createBreedingEvent } = useBreedingEvents()

const markAsBred = async (w: ActiveBreedingWindow) => {
  loadingMap.value[w.heat_event_id] = true
  try {
    await createBreedingEvent({
      cow_id: w.cow_id,
      heat_event_id: w.heat_event_id,
      method: 'ai',
      sire_id: null,
      semen_batch: null,
      technician: null,
      bcs: null,
      cost: null,
      notes: 'Marked as bred from active breeding windows'
    })
  } catch (err) {
    console.error('Failed to mark as bred:', err)
  } finally {
    loadingMap.value[w.heat_event_id] = false
    await refreshNuxtData('active-windows').catch((error: unknown) => {
      console.error('Failed to refresh active breeding windows:', error)
    })
  }
}

const { fetchActiveBreedingWindows } = useBreedingEvents()
const { data: windowsData, pending: windowsPending, error: fetchErr } = useAsyncData('active-windows', fetchActiveBreedingWindows, { server: false })

const windows = computed(() => windowsData.value || [])
const loading = computed(() => windowsPending.value)
const error = computed(() => fetchErr.value?.message || null)

const progressFor = (w: ActiveBreedingWindow) => {
  try {
    const start = new Date(w.window_start).getTime()
    const end = new Date(w.window_end).getTime()
    const now = Date.now()
    if (!start || !end || end <= start) return 0
    const pct = ((now - start) / (end - start)) * 100
    return Math.min(100, Math.max(0, Math.round(pct)))
  } catch (error: unknown) {
    console.warn('progressFor error:', getErrorMessage(error))
    return 0
  }
}
</script>
