<template>
  <PageContainer size="wide">
    <PageHeader title="Reports & analytics" subtitle="A clear picture of herd health, milk production, and reproduction." />

    <div class="space-y-5 pb-8 sm:space-y-6">
      <section class="rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#788268]">Explore your herd</p>
            <h2 class="mt-1 text-base font-semibold text-slate-900">Choose a period and animal</h2>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:min-w-[650px]">
            <label class="text-xs font-semibold text-slate-600">
              From
              <input v-model="fromDate" type="date" class="mt-1.5 block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15">
            </label>
            <label class="text-xs font-semibold text-slate-600">
              To
              <input v-model="toDate" type="date" class="mt-1.5 block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15">
            </label>
            <label class="text-xs font-semibold text-slate-600">
              Animal
              <select v-model="selectedCowId" class="mt-1.5 block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15">
                <option value="">Whole herd</option>
                <option v-for="cow in cows" :key="cow.id" :value="cow.id">{{ cow.name }}{{ cow.tag_id ? ` · ${cow.tag_id}` : '' }}</option>
              </select>
            </label>
          </div>
        </div>
        <div class="mt-4 flex flex-col gap-3 border-t border-[#ecece5] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-xs leading-5 text-slate-500">Analytics update from saved records. Days without a milk entry are shown as missing data, not zero production.</p>
          <div class="flex shrink-0 gap-2">
            <UButton color="neutral" variant="outline" icon="i-lucide-refresh-cw" :loading="loading" :disabled="!dateRangeValid" @click="loadAnalytics">Refresh</UButton>
            <UButton color="primary" icon="i-lucide-download" :disabled="!analytics || loading" @click="exportCsv">Export CSV</UButton>
          </div>
        </div>
        <p v-if="dateError" class="mt-3 text-sm font-medium text-rose-700" role="alert">{{ dateError }}</p>
      </section>

      <div v-if="loading && !analytics" class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="item in 4" :key="item" class="h-28 animate-pulse rounded-2xl border border-[#e8e9e1] bg-white" />
      </div>
      <div v-else-if="errorMessage && !analytics" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800" role="alert">
        <p class="font-semibold">Reports couldn’t load.</p>
        <p class="mt-1">{{ errorMessage }}</p>
        <UButton class="mt-3" color="error" variant="outline" @click="loadAnalytics">Try again</UButton>
      </div>
      <template v-else-if="analytics">
        <output v-if="errorMessage" class="block rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Showing the last loaded report. Refresh failed: {{ errorMessage }}</output>

        <section class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Herd report summary">
          <article v-for="metric in summaryMetrics" :key="metric.label" class="rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ metric.label }}</p>
                <p class="mt-2 text-2xl font-bold tracking-tight text-slate-900">{{ metric.value }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ metric.detail }}</p>
              </div>
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f2ea] text-[#667255]"><Icon :name="metric.icon" class="h-5 w-5" /></span>
            </div>
          </article>
        </section>

        <section class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <article class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <header class="border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#788268]">Production</p>
              <h2 class="mt-1 text-base font-semibold text-slate-900">Milk yield over time</h2>
              <p class="mt-1 text-xs text-slate-500">Daily total across the selected herd and period.</p>
            </header>
            <div class="p-4 sm:p-5">
              <div v-if="milkPoints.length" class="relative">
                <div class="mb-2 flex justify-between text-[11px] text-slate-400"><span>{{ formatLitres(milkMaximum) }} L</span><span>0 L</span></div>
                <svg viewBox="0 0 720 220" class="h-52 w-full overflow-visible" role="img" :aria-label="`Milk production trend with ${milkPoints.length} recorded days`">
                  <line v-for="line in 4" :key="line" x1="34" :y1="line * 48" x2="710" :y2="line * 48" stroke="#e8e9e1" stroke-dasharray="4 6" />
                  <polyline :points="milkPolyline" fill="none" stroke="#697455" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
                  <circle v-for="point in milkPoints" :key="point.date" :cx="point.x" :cy="point.y" r="4" fill="#fff" stroke="#697455" stroke-width="3">
                    <title>{{ point.date }}: {{ formatLitres(point.total) }} L</title>
                  </circle>
                </svg>
                <div class="mt-1 flex justify-between text-[11px] text-slate-500"><span>{{ milkPoints[0]?.dateLabel }}</span><span v-if="milkPoints.length > 2">{{ milkPoints[Math.floor(milkPoints.length / 2)]?.dateLabel }}</span><span>{{ milkPoints[milkPoints.length - 1]?.dateLabel }}</span></div>
              </div>
              <EmptyState v-else :boxed="false" icon="lucide:milk" title="No milk records in this period" description="Recorded milking sessions will appear here." />
              <div v-if="analytics.milkTrend.length" class="mt-5 grid grid-cols-3 gap-2 border-t border-[#ecece5] pt-4 text-center">
                <div><p class="text-sm font-semibold text-slate-900">{{ formatLitres(averageLitresPerRecordedCow) }} L</p><p class="mt-1 text-[11px] text-slate-500">Per cow with records</p></div>
                <div><p class="text-sm font-semibold text-slate-900">{{ formatLitres(sessionTotals.morning) }} L</p><p class="mt-1 text-[11px] text-slate-500">Morning</p></div>
                <div><p class="text-sm font-semibold text-slate-900">{{ formatLitres(sessionTotals.midday + sessionTotals.evening) }} L</p><p class="mt-1 text-[11px] text-slate-500">Midday + evening</p></div>
              </div>
            </div>
          </article>

          <article class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <header class="border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#788268]">Reproduction</p>
              <h2 class="mt-1 text-base font-semibold text-slate-900">Heat and breeding activity</h2>
              <p class="mt-1 text-xs text-slate-500">Recorded events by day. A breeding attempt is not counted as a pregnancy.</p>
            </header>
            <div class="p-4 sm:p-5">
              <div v-if="reproductionPoints.length" class="space-y-3">
                <div class="flex items-center gap-4 text-xs text-slate-500"><span class="inline-flex items-center gap-1.5"><i class="h-2.5 w-2.5 rounded-full bg-[#b5a477]" />Heat events</span><span class="inline-flex items-center gap-1.5"><i class="h-2.5 w-2.5 rounded-full bg-[#697455]" />Attempts</span></div>
                <div class="max-h-52 space-y-2 overflow-y-auto pr-1">
                  <div v-for="point in reproductionPoints" :key="point.date" class="grid grid-cols-[72px_minmax(0,1fr)_76px] items-center gap-3">
                    <span class="text-xs text-slate-500">{{ point.dateLabel }}</span>
                    <div class="space-y-1">
                      <div class="h-2 overflow-hidden rounded-full bg-[#f3f2ec]"><div class="h-full rounded-full bg-[#b5a477]" :style="{ width: `${barWidth(point.heats, reproductionMaximum)}%` }" /></div>
                      <div class="h-2 overflow-hidden rounded-full bg-[#f0f2ea]"><div class="h-full rounded-full bg-[#697455]" :style="{ width: `${barWidth(point.attempts, reproductionMaximum)}%` }" /></div>
                    </div>
                    <div class="space-y-1 text-[10px] leading-3 text-slate-500" :aria-label="`${point.heats} heat events and ${point.attempts} breeding attempts`">
                      <div>{{ point.heats }} heat events</div>
                      <div>{{ point.attempts }} breeding attempts</div>
                    </div>
                  </div>
                </div>
              </div>
              <EmptyState v-else :boxed="false" icon="lucide:git-branch" title="No reproduction records in this period" description="Recorded heat events and breeding attempts will appear here." />
              <div class="mt-5 grid grid-cols-2 gap-3 border-t border-[#ecece5] pt-4">
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Attempts by method</h3>
                  <div v-if="analytics.breedingMethods.length" class="mt-2 space-y-2">
                    <div v-for="item in analytics.breedingMethods" :key="item.method" class="flex items-center justify-between gap-2 text-sm"><span class="capitalize text-slate-600">{{ methodLabel(item.method) }}</span><span class="font-semibold text-slate-900">{{ item.count }}</span></div>
                  </div>
                  <p v-else class="mt-2 text-xs text-slate-400">No attempts recorded</p>
                </div>
                <div>
                  <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Pregnancy checks</h3>
                  <div v-if="analytics.pregnancyOutcomes.length" class="mt-2 space-y-2">
                    <div v-for="item in analytics.pregnancyOutcomes" :key="item.result" class="flex items-center justify-between gap-2 text-sm"><span class="capitalize text-slate-600">{{ item.result }}</span><span class="font-semibold text-slate-900">{{ item.count }}</span></div>
                  </div>
                  <p v-else class="mt-2 text-xs text-slate-400">No checks recorded</p>
                </div>
              </div>
            </div>
          </article>
        </section>

        <section class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <article class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <header class="border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#788268]">Herd health</p>
              <h2 class="mt-1 text-base font-semibold text-slate-900">Health records</h2>
              <p class="mt-1 text-xs text-slate-500">Records created within the selected period.</p>
            </header>
            <div class="p-4 sm:p-5">
              <div v-if="analytics.healthTypes.length" class="space-y-3">
                <div v-for="item in analytics.healthTypes" :key="item.record_type" class="grid grid-cols-[minmax(90px,120px)_1fr_32px] items-center gap-3">
                  <span class="truncate text-sm capitalize text-slate-600">{{ item.record_type }}</span>
                  <div class="h-2.5 overflow-hidden rounded-full bg-[#f0f2ea]"><div class="h-full rounded-full bg-[#7e896b]" :style="{ width: `${barWidth(item.count, healthMaximum)}%` }" /></div>
                  <span class="text-right text-sm font-semibold text-slate-900">{{ item.count }}</span>
                </div>
              </div>
              <EmptyState v-else :boxed="false" icon="lucide:heart-pulse" title="No health records in this period" description="Health records will be summarized here." />
            </div>
          </article>

          <article class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <header class="border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:px-5">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#788268]">Follow-up</p>
              <h2 class="mt-1 text-base font-semibold text-slate-900">Upcoming and overdue checks</h2>
              <p class="mt-1 text-xs text-slate-500">Due today, overdue, or due within the next 30 days.</p>
            </header>
            <div v-if="analytics.healthFollowUps.length" class="divide-y divide-[#f0f0eb]">
              <NuxtLink v-for="item in analytics.healthFollowUps" :key="item.id" :to="`/cow-records/${item.cow_id}`" class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#fafaf7] sm:px-5">
                <div class="min-w-0"><p class="truncate text-sm font-semibold text-slate-800">{{ item.cow_name }} <span v-if="item.cow_tag_id" class="font-normal text-slate-500">· {{ item.cow_tag_id }}</span></p><p class="mt-0.5 truncate text-xs text-slate-500">{{ item.title || item.record_type }}</p></div>
                <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold" :class="isOverdue(item.due_date) ? 'bg-rose-50 text-rose-700' : 'bg-[#f0f2ea] text-[#59664b]'">{{ isOverdue(item.due_date) ? 'Overdue' : formatDate(item.due_date) }}</span>
              </NuxtLink>
            </div>
            <div v-else class="p-5"><EmptyState :boxed="false" icon="lucide:calendar-check" title="No checkups due soon" description="Upcoming or overdue checkups will appear here." /></div>
          </article>
        </section>
      </template>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import type { Cow } from '~/types'
import { useReports, type ReportsAnalytics } from '~/composables/useReports'

definePageMeta({ layout: 'default' })

interface ChartPoint {
  date: string
  dateLabel: string
  total?: number
  heats?: number
  attempts?: number
  x?: number
  y?: number
}

const { fetchCows } = useCows()
const { fetchAnalytics } = useReports()
const cows = ref<Cow[]>([])
const selectedCowId = ref('')
const analytics = ref<ReportsAnalytics | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const todayLocal = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const shiftDate = (value: string, days: number) => {
  const date = new Date(`${value}T12:00:00`)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const toDate = ref(todayLocal())
const fromDate = ref(shiftDate(toDate.value, -29))

const dateRangeValid = computed(() => /^\d{4}-\d{2}-\d{2}$/.test(fromDate.value)
  && /^\d{4}-\d{2}-\d{2}$/.test(toDate.value)
  && fromDate.value <= toDate.value)
const dateError = computed(() => {
  if (!fromDate.value || !toDate.value) return 'Choose both a start and end date.'
  if (fromDate.value > toDate.value) return 'The start date must be before the end date.'
  return ''
})

const loadAnalytics = async () => {
  if (!dateRangeValid.value) return
  loading.value = true
  errorMessage.value = ''
  try {
    analytics.value = await fetchAnalytics({ from: fromDate.value, to: toDate.value, cowId: selectedCowId.value || null })
  } catch (error: unknown) {
    errorMessage.value = getErrorMessage(error)
  } finally {
    loading.value = false
  }
}

const handleWindowFocus = () => {
  if (document.visibilityState === 'visible') void loadAnalytics()
}

onMounted(async () => {
  try {
    cows.value = await fetchCows()
  } catch (error: unknown) {
    errorMessage.value = getErrorMessage(error)
  }
  await loadAnalytics()
  window.addEventListener('focus', handleWindowFocus)
})

onBeforeUnmount(() => window.removeEventListener('focus', handleWindowFocus))

watch([fromDate, toDate, selectedCowId], () => {
  if (dateRangeValid.value && analytics.value) void loadAnalytics()
})

const summaryMetrics = computed(() => {
  if (!analytics.value) return []
  const report = analytics.value
  const rangeDays = Math.floor((new Date(`${toDate.value}T00:00:00`).getTime() - new Date(`${fromDate.value}T00:00:00`).getTime()) / 86_400_000) + 1
  return [
    { label: 'Herd size', value: report.overview.herd_size, detail: `${report.overview.active_cows} active`, icon: 'lucide:users-round' },
    { label: 'Milk recorded', value: `${formatLitres(report.overview.milk_total)} L`, detail: `${report.overview.cows_with_milk_records} cows with entries`, icon: 'lucide:milk' },
    { label: 'Breeding attempts', value: report.overview.breeding_attempts, detail: `Across ${rangeDays} ${rangeDays === 1 ? 'day' : 'days'}`, icon: 'lucide:git-branch' },
    { label: 'Overdue checkups', value: report.overview.overdue_checks, detail: 'Need follow-up', icon: 'lucide:heart-pulse' }
  ]
})

const milkMaximum = computed(() => Math.max(1, ...((analytics.value?.milkTrend || []).map(item => Number(item.total)))))
const milkPoints = computed((): (ChartPoint & { x: number; y: number; total: number })[] => {
  const records = analytics.value?.milkTrend || []
  const max = milkMaximum.value
  return records.map((item, index) => ({
    date: item.date,
    dateLabel: formatShortDate(item.date),
    total: Number(item.total),
    x: records.length === 1 ? 372 : 36 + (index * 672) / (records.length - 1),
    y: 194 - (Number(item.total) / max) * 174
  }))
})
const milkPolyline = computed(() => milkPoints.value.map(point => `${point.x},${point.y}`).join(' '))
const averageLitresPerRecordedCow = computed(() => {
  const report = analytics.value
  if (!report?.overview.cows_with_milk_records) return 0
  return Number(report.overview.milk_total) / Number(report.overview.cows_with_milk_records)
})
const sessionTotals = computed(() => (analytics.value?.milkTrend || []).reduce((totals, item) => ({
  morning: totals.morning + Number(item.morning),
  midday: totals.midday + Number(item.midday),
  evening: totals.evening + Number(item.evening)
}), { morning: 0, midday: 0, evening: 0 }))

const reproductionPoints = computed(() => (analytics.value?.reproductionTrend || []).map(item => ({
  date: item.date,
  dateLabel: formatShortDate(item.date),
  heats: Number(item.heats),
  attempts: Number(item.attempts)
})))
const reproductionMaximum = computed(() => Math.max(1, ...reproductionPoints.value.flatMap(item => [item.heats || 0, item.attempts || 0])))
const healthMaximum = computed(() => Math.max(1, ...((analytics.value?.healthTypes || []).map(item => Number(item.count)))))

const formatLitres = (value: number | string) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const formatShortDate = (value: string) => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`))
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
const isOverdue = (value: string) => value < todayLocal()
const barWidth = (value: number, maximum: number) => Math.max(value > 0 ? 4 : 0, (value / maximum) * 100)
const methodLabel = (value: string) => {
  if (value === 'ai') return 'Artificial insemination'
  if (value === 'natural') return 'Natural'
  return value
}

type CsvValue = string | number | boolean | null | undefined
const escapeCsv = (value: CsvValue) => `"${(value == null ? '' : String(value)).replaceAll('"', '""')}"`
const exportCsv = () => {
  if (!analytics.value) return
  const rows: CsvValue[][] = [
    ['LiveStocka herd analytics', `${fromDate.value} to ${toDate.value}`],
    ['Metric', 'Value'],
    ['Herd size', analytics.value.overview.herd_size],
    ['Active cows', analytics.value.overview.active_cows],
    ['Milk recorded (L)', analytics.value.overview.milk_total],
    ['Cows with milk records', analytics.value.overview.cows_with_milk_records],
    ['Breeding attempts', analytics.value.overview.breeding_attempts],
    ['Overdue checkups', analytics.value.overview.overdue_checks],
    [],
    ['Daily milk production'],
    ['Date', 'Total (L)', 'Morning (L)', 'Midday (L)', 'Evening (L)', 'Cows recorded'],
    ...analytics.value.milkTrend.map(item => [item.date, item.total, item.morning, item.midday, item.evening, item.cows_recorded]),
    [],
    ['Reproduction activity'],
    ['Date', 'Heat events', 'Breeding attempts'],
    ...analytics.value.reproductionTrend.map(item => [item.date, item.heats, item.attempts]),
    [],
    ['Health records by type'],
    ['Type', 'Count'],
    ...analytics.value.healthTypes.map(item => [item.record_type, item.count]),
    [],
    ['Checkups due'],
    ['Cow', 'Tag', 'Record', 'Due date'],
    ...analytics.value.healthFollowUps.map(item => [item.cow_name, item.cow_tag_id, item.title || item.record_type, item.due_date])
  ]
  const csv = rows.map(row => row.map(escapeCsv).join(',')).join('\r\n')
  const blobUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = `livestocka-report-${fromDate.value}-to-${toDate.value}.csv`
  link.click()
  URL.revokeObjectURL(blobUrl)
}
</script>
