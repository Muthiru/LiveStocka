<template>
  <PageContainer size="wide">
    <PageHeader title="Breeding" subtitle="Track heat, plan breeding, and follow each attempt" />

    <div class="mx-auto max-w-7xl space-y-5 px-3 pt-3 sm:space-y-6 sm:px-5 sm:pt-5">
      <section class="relative overflow-hidden rounded-2xl border border-[#dfe4d5] bg-gradient-to-br from-[#f6f7f0] via-white to-[#f3f4ed] p-5 shadow-sm sm:p-6">
        <div class="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-[#e9eee2]/70 blur-2xl" />
        <div class="relative flex items-start gap-4">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e9eee2] text-[#59664b] ring-1 ring-inset ring-[#d7dfcc]"><Icon name="lucide:calendar-heart" class="h-6 w-6" /></span>
          <div class="min-w-0">
            <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#788268]">Breeding planner</p>
            <h2 class="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">Good timing starts with clear records</h2>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.9fr)] lg:gap-6">
        <main class="min-w-0 space-y-5 sm:space-y-6">
          <section class="space-y-3 rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
            <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <label for="cow_select" class="block text-sm font-semibold text-slate-800">Choose a cow</label>
                <p class="mt-1 text-xs text-slate-500">Both heat and breeding forms use this selection.</p>
              </div>
              <span v-if="selectedCow" class="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e9eee2] px-3 py-1 text-xs font-semibold text-[#4f5b44]"><span class="h-1.5 w-1.5 rounded-full bg-[#788268]" />{{ selectedCow.name || selectedCow.tag_id }}</span>
            </div>
            <LoadingState v-if="initialCowsLoading || cowsLoading" :boxed="false" text="Loading cows..." size="sm" />
            <EmptyState
              v-else-if="breedingCows.length === 0"
              :boxed="false"
              icon="lucide:database"
              title="No cows available"
              description="Add an active cow to start recording breeding events."
            >
              <template #actions><UButton to="/add-cow" color="primary" icon="i-lucide-plus">Add cow</UButton></template>
            </EmptyState>
            <select
              v-else
              id="cow_select"
              v-model="selectedCowId"
              class="block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15"
            >
              <option value="" disabled>Choose a cow...</option>
              <option v-for="c in breedingCows" :key="c.id" :value="c.id">{{ c.name || c.tag_id }}{{ c.tag_id && c.name ? ` · Tag ${c.tag_id}` : '' }}</option>
            </select>
          </section>

          <HeatForm :cow-id="selectedCowId" />
          <BreedingForm id="breeding-form" :cow-id="selectedCowId" />
          <BreedingHistoryTable :cow-id="selectedCowId" />
        </main>

        <aside class="min-w-0 space-y-5 lg:sticky lg:top-4 lg:space-y-6 lg:self-start">
          <ActiveBreedingWindows />

          <section class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <header class="flex items-center gap-3 border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
              <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:calendar-clock" class="h-4 w-4" /></span>
              <div><h3 class="text-sm font-semibold text-slate-900">Upcoming events</h3><p class="mt-0.5 text-xs text-slate-500">Follow-ups for your herd</p></div>
            </header>
            <div class="space-y-3 p-4 sm:p-5">
              <div v-if="followUpsPending" class="py-5 text-center text-sm text-slate-500">Loading follow-ups…</div>
              <div v-else-if="followUpsError" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                Couldn’t load upcoming events. <button type="button" class="font-semibold underline" @click="() => refreshFollowUps()">Try again</button>
              </div>
              <div v-else-if="pregnancyChecks.length === 0 && expectedHeats.length === 0" class="flex flex-col items-center rounded-xl border border-dashed border-[#dfe2d8] bg-[#fafaf7] px-4 py-6 text-center">
                <Icon name="lucide:calendar-check" class="h-5 w-5 text-[#89917b]" />
                <p class="mt-2 text-sm font-medium text-slate-700">You’re up to date</p><p class="mt-1 text-xs text-slate-500">Upcoming follow-ups will appear here.</p>
              </div>
              <template v-if="!followUpsPending && !followUpsError && pregnancyChecks.length > 0">
                <div v-for="pc in pregnancyChecks" :key="pc.id" class="rounded-xl border border-[#e8e9e1] bg-white p-3.5">
                  <div class="flex items-start gap-3"><Icon name="lucide:heart-pulse" class="mt-0.5 h-4 w-4 text-[#697455]" /><div><div class="text-sm font-semibold text-slate-900">Pregnancy check due</div><div class="mt-0.5 text-xs text-slate-500">{{ pc.cow_name || pc.cow_id }}</div><div class="mt-2 text-xs font-medium text-[#59664b]">Due: {{ pc.due_in || 'now' }}</div></div></div>
                </div>
              </template>
              <template v-if="!followUpsPending && !followUpsError && expectedHeats.length > 0">
                <div v-for="eh in expectedHeats" :key="eh.id" class="rounded-xl border border-[#e8e9e1] bg-white p-3.5">
                  <div class="flex items-start gap-3"><Icon name="lucide:sun" class="mt-0.5 h-4 w-4 text-[#89754a]" /><div><div class="text-sm font-semibold text-slate-900">Expected heat</div><div class="mt-0.5 text-xs text-slate-500">{{ eh.cow_name || eh.cow_id }}</div><div class="mt-2 text-xs font-semibold text-rose-700">{{ formatExpectedHeatCountdown(eh.expected_at) }}</div></div></div>
                </div>
              </template>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useCows } from '~/composables/useCows'

definePageMeta({ layout: 'default' })

const { cows, fetchCows, loading: cowsLoading } = useCows()
const selectedCowId = ref<string | null>(null)
const initialCowsLoading = ref(true)

// Filter out bulls, deceased, and sold cows from the breeding list
const breedingCows = computed(() => {
  return cows.value.filter(c => {
    const s = (c.status || '').toLowerCase()
    return s !== 'bull' && s !== 'deceased' && s !== 'sold'
  })
})
const selectedCow = computed(() => breedingCows.value.find(cow => cow.id === selectedCowId.value) || null)

const { fetchBreedingFollowUps } = useBreedingEvents()
const { data: followUps, pending: followUpsPending, error: followUpsError, refresh: refreshFollowUps } = await useAsyncData('breeding-follow-ups', fetchBreedingFollowUps, { server: false })
const pregnancyChecks = computed(() => followUps.value?.pregnancyChecks || [])
const expectedHeats = computed(() => followUps.value?.expectedHeats || [])
const countdownNow = ref(Date.now())
let countdownTimer: ReturnType<typeof setInterval> | undefined

const formatExpectedHeatCountdown = (expectedAt: string): string => {
  const remaining = new Date(expectedAt).getTime() - countdownNow.value
  if (!Number.isFinite(remaining)) return 'Expected time unavailable'
  const totalSeconds = Math.max(0, Math.ceil(remaining / 1_000))
  const hours = Math.floor(totalSeconds / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60
  const countdown = [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':')
  return totalSeconds === 0 ? `Expected now (${countdown})` : `Expected in ${countdown}`
}

onMounted(async () => {
  countdownTimer = window.setInterval(() => {
    countdownNow.value = Date.now()
  }, 1_000)
  try {
    await fetchCows()
    if (breedingCows.value.length > 0) {
      selectedCowId.value = breedingCows.value[0].id
    }
  } finally {
    initialCowsLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (countdownTimer) window.clearInterval(countdownTimer)
})
</script>
