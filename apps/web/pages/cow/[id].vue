<template>
  <PageContainer size="wide">
    <LoadingState v-if="loading" text="Loading cow details..." />

    <div v-else-if="cow">
      <PageHeader :title="cow.name" subtitle="Herd profile and individual records">
        <template #title>
          <div class="flex flex-wrap items-center gap-3">
            <span>{{ cow.name }}</span>
            <span
              v-if="cow.genetic_line === 'Pedigree'"
              class="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
            >
              <Icon name="lucide:award" class="mr-1 h-3 w-3" />
              Pedigree
            </span>
          </div>
        </template>

        <template #actions>
          <div class="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-4">
            <UButton variant="ghost" color="neutral" icon="i-lucide-arrow-left" class="hidden justify-start sm:inline-flex" @click="goBack">
              Back
            </UButton>
            <UButton :to="`/family-tree?root=${cow.id}`" variant="soft" color="primary" icon="i-lucide-git-branch">
              Lineage
            </UButton>
            <UButton variant="solid" color="primary" icon="i-lucide-download" @click="exportProfile">
              Export
            </UButton>
            <UButton variant="outline" color="neutral" icon="i-lucide-pencil" @click="handleEdit">
              Edit
            </UButton>
          </div>
        </template>
      </PageHeader>

      <div class="mx-auto w-[calc(100%-1.5rem)] space-y-5 md:w-full md:space-y-6">
        <CowProfileTabs :active-tab="activeTab" @select="selectProfileTab" />

        <!-- Overview Tab -->
        <section v-if="activeTab === 'overview'" class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
          <header class="flex flex-col gap-4 border-b border-[#ecece5] bg-[#fafaf7] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
            <div class="flex items-start gap-3">
              <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e9eee2] text-[#59664b]">
                <Icon name="lucide:scan-search" class="h-5 w-5" />
              </span>
              <div>
                <p class="text-xs font-bold uppercase tracking-[0.16em] text-[#77816a]">Animal profile</p>
                <h2 class="mt-1 text-lg font-semibold tracking-tight text-slate-900">Cow details</h2>
                <p class="mt-1 text-sm text-slate-500">Identification, traits, and family information in one place.</p>
              </div>
            </div>
            <UButton color="primary" variant="outline" icon="i-lucide-pencil" class="w-full border-[#d5dacd] bg-white text-[#4f5b44] hover:bg-[#f2f4ed] sm:w-auto" @click="handleEdit">
              Edit profile
            </UButton>
          </header>

          <div class="space-y-6 p-4 sm:p-6">
            <section aria-labelledby="cow-identification-heading">
              <div class="mb-3 flex items-center gap-2">
                <Icon name="lucide:badge-check" class="h-4 w-4 text-[#788268]" />
                <h3 id="cow-identification-heading" class="text-sm font-semibold text-slate-800">Identification</h3>
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <dl class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4">
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Ear tag / ID</dt>
                  <dd class="mt-1.5 break-words text-base font-semibold text-slate-900">{{ cow.tag_id || 'Not recorded' }}</dd>
                </dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4">
                  <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Herd status</dt>
                  <dd class="mt-2">
                    <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize" :class="getStatusClass(cow.status)">
                      <span class="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                      {{ cow.status || 'active' }}
                    </span>
                  </dd>
                </dl>
              </div>
            </section>

            <section aria-labelledby="cow-traits-heading">
              <div class="mb-3 flex items-center gap-2">
                <Icon name="lucide:leaf" class="h-4 w-4 text-[#788268]" />
                <h3 id="cow-traits-heading" class="text-sm font-semibold text-slate-800">Animal details</h3>
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Breed</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.breed || 'Not recorded' }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Birth date</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.birth_date ? formatDate(cow.birth_date) : 'Not recorded' }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Age</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ formatAge(cow.birth_date) }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Genetic line</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.genetic_line || 'Not recorded' }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Color</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.color || 'Not recorded' }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-white p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Weight</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.weight ? `${cow.weight} kg` : 'Not recorded' }}</dd></dl>
              </div>
            </section>

            <section aria-labelledby="cow-lineage-heading">
              <div class="mb-3 flex items-center gap-2">
                <Icon name="lucide:git-branch" class="h-4 w-4 text-[#788268]" />
                <h3 id="cow-lineage-heading" class="text-sm font-semibold text-slate-800">Family</h3>
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <dl class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Sire · father</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.sire || 'Not recorded' }}</dd></dl>
                <dl class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4"><dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Dam · mother</dt><dd class="mt-1.5 text-sm font-semibold text-slate-900">{{ cow.dam || 'Not recorded' }}</dd></dl>
              </div>
            </section>

            <section v-if="cow.notes" class="rounded-xl border border-[#e8e9e1] bg-[#f7f7f2] p-4 sm:p-5">
              <div class="flex items-center gap-2"><Icon name="lucide:notebook-pen" class="h-4 w-4 text-[#788268]" /><h3 class="text-sm font-semibold text-slate-800">Notes</h3></div>
              <p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{{ cow.notes }}</p>
            </section>
          </div>
        </section>

        <!-- Health records now live on /cow-records/:id (Health tab navigates there) -->

        <!-- Breeding Tab -->
        <div v-if="activeTab === 'reproduction'" class="space-y-4 sm:space-y-6">
          <BreedingHistoryTable :cow-id="cow.id" />
          
          <!-- Optional: Add a quick record breeding button or form if needed, 
               but the history table is the priority here -->
          <div class="flex flex-col gap-4 rounded-2xl border border-[#e3e5dc] bg-[#fafaf7] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]"><Icon name="lucide:git-branch" class="h-5 w-5" /></span>
              <div>
                <h4 class="text-sm font-semibold text-slate-900">Record a breeding attempt</h4>
                <p class="mt-1 text-sm text-slate-500">Continue to breeding records for this cow.</p>
              </div>
            </div>
            <UButton to="/breeding" color="primary" icon="i-lucide-arrow-up-right" class="w-full sm:w-auto">Open breeding</UButton>
          </div>
        </div>

        <!-- Milk Production Tab -->
        <div v-if="activeTab === 'milk'" class="space-y-5">
          <div class="flex flex-col gap-3 rounded-2xl border border-[#e3e5dc] bg-[#fafaf7] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]"><Icon name="lucide:milk" class="h-5 w-5" /></span>
              <div>
                <h2 class="text-base font-semibold text-slate-900">Milk production</h2>
                <p class="mt-1 text-sm text-slate-500">Recent yield and milking records for {{ cow.name }}.</p>
              </div>
            </div>
            <UButton to="/milk-production" color="primary" icon="i-lucide-plus" class="w-full sm:w-auto">Record milk</UButton>
          </div>
          <!-- Stats Cards -->
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <div class="rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Last 7 Days</p>
                  <p class="text-2xl font-bold text-gray-900">{{ milkStats.last7Days }} L</p>
                </div>
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:calendar-days" class="h-5 w-5" /></span>
              </div>
            </div>

            <div class="rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Last 30 Days</p>
                  <p class="text-2xl font-bold text-gray-900">{{ milkStats.last30Days }} L</p>
                </div>
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:calendar" class="h-5 w-5" /></span>
              </div>
            </div>

            <div class="rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm text-gray-600">Daily Average</p>
                  <p class="text-2xl font-bold text-gray-900">{{ milkStats.average }} L</p>
                </div>
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:trending-up" class="h-5 w-5" /></span>
              </div>
            </div>
          </div>

          <!-- Production History -->
          <div class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
            <div class="border-b border-[#ecece5] px-4 py-4 sm:px-5">
              <h3 class="text-base font-semibold text-slate-900">Production history</h3>
              <p class="mt-1 text-sm text-slate-500">Session yields recorded for this cow.</p>
            </div>
            <div class="p-4 sm:p-5">
              <LoadingState v-if="loadingMilk" :boxed="false" text="Loading production records..." size="sm" />
              <EmptyState v-else-if="milkRecords.length === 0" :boxed="false" icon="lucide:milk" title="No milk records yet" description="Milking sessions you record for this cow will appear here.">
                <template #actions><UButton to="/milk-production" color="primary" icon="i-lucide-plus">Record first session</UButton></template>
              </EmptyState>
              <div v-else>
                <div class="space-y-3 md:hidden">
                  <article v-for="record in milkRecords" :key="record.id" class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-4">
                    <div class="flex items-center justify-between gap-3">
                      <p class="text-sm font-semibold text-slate-800">{{ formatDate(record.production_date) }}</p>
                      <span class="rounded-full bg-[#e9eee2] px-2.5 py-1 text-xs font-bold text-[#4f5b44]">{{ record.total_yield || 0 }} L total</span>
                    </div>
                    <div class="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div v-for="session in milkSessions(record)" :key="session.label" class="rounded-lg bg-white px-2 py-2">
                        <p class="text-xs font-semibold text-slate-800">{{ session.value }} L</p>
                        <p class="mt-0.5 text-[11px] text-slate-500">{{ session.label }}</p>
                      </div>
                    </div>
                  </article>
                </div>
                <div class="hidden overflow-x-auto md:block">
                  <table class="min-w-full divide-y divide-[#e8e9e1]">
                    <thead class="bg-[#f7f7f2]">
                      <tr>
                        <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Date</th>
                        <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          <div class="flex items-center gap-1">
                            <Icon name="lucide:sunrise" class="h-4 w-4" />
                            Morning
                          </div>
                        </th>
                        <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          <div class="flex items-center gap-1">
                            <Icon name="lucide:sun" class="h-4 w-4" />
                            Midday
                          </div>
                        </th>
                        <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          <div class="flex items-center gap-1">
                            <Icon name="lucide:sunset" class="h-4 w-4" />
                            Evening
                          </div>
                        </th>
                        <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Total</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[#f0f0eb] bg-white">
                      <tr v-for="record in milkRecords" :key="record.id" class="transition hover:bg-[#fafaf7]">
                        <td class="whitespace-nowrap px-4 py-3 text-sm font-semibold text-slate-900">
                          {{ formatDate(record.production_date) }}
                        </td>
                        <td class="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {{ record.morning_yield || 0 }} L
                        </td>
                        <td class="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {{ record.midday_yield || 0 }} L
                        </td>
                        <td class="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {{ record.evening_yield || 0 }} L
                        </td>
                        <td class="whitespace-nowrap px-4 py-3 text-sm font-bold text-[#4f5b44]">
                          {{ record.total_yield }} L
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <EmptyState
      v-else
      icon="lucide:search-x"
      title="Cow not found"
      description="We couldn't find this cow. It may have been deleted or you may not have access."
    >
      <template #actions>
        <UButton to="/cows" variant="outline" color="neutral" icon="i-lucide-arrow-left" class="hidden sm:inline-flex">
          Back to cows
        </UButton>
      </template>
    </EmptyState>
  </PageContainer>
</template>

<script setup lang="ts">
import { getAgeParts } from '~/utils/formatDate'

const { getCowById, getStatusClass } = useCows()
const { fetchMilkProduction } = useMilkProduction()
const route = useRoute()
const router = useRouter()
const cow = ref(null)

// Restore last active tab if user navigated back from reports page
const restoreTab = () => {
  try {
    const key = `cow:${route.params.id}:lastTab`
    const last = sessionStorage.getItem(key)
    if (last) {
      activeTab.value = last
      sessionStorage.removeItem(key)
    }
  } catch (e) {
    console.warn('restoreTab: sessionStorage access failed', e)
  }
}

// Age parts are computed by `getAgeParts` from utils/formatDate

// Format age as human-friendly string using computed parts
const formatAge = (birth) => {
  try {
    const p = getAgeParts(birth)
    if (!p) return 'N/A'

    if (p.years >= 1) {
      const remMonths = Math.floor((p.days % 365) / 30)
      return remMonths > 0 ? `${p.years}y ${remMonths}m` : `${p.years}y`
    }

    if (p.months >= 1) {
      const remDays = p.days % 30
      return remDays > 0 ? `${p.months}m ${remDays}d` : `${p.months}m`
    }

    if (p.days >= 1) {
      const remHours = p.hours % 24
      return remHours > 0 ? `${p.days}d ${remHours}h` : `${p.days}d`
    }

    if (p.hours >= 1) {
      const remMinutes = p.minutes % 60
      return remMinutes > 0 ? `${p.hours}h ${remMinutes}m` : `${p.hours}h`
    }

    if (p.minutes >= 1) return `${p.minutes}m`
    return `${p.seconds}s`
  } catch (e) {
    console.error('formatAge error', e)
    return 'N/A'
  }
}

const milkRecords = ref([])
const loading = ref(true)
const loadingMilk = ref(false)
const activeTab = ref('overview')

const milkStats = ref({
  last7Days: '0.0',
  last30Days: '0.0',
  average: '0.0'
})

function exportProfile() {
  if (!cow.value) return
  const fields: Array<[string, string | number | null | undefined]> = [
    ['Name', cow.value.name],
    ['Tag ID', cow.value.tag_id],
    ['Breed', cow.value.breed],
    ['Status', cow.value.status],
    ['Birth date', cow.value.birth_date],
    ['Color', cow.value.color],
    ['Weight', cow.value.weight],
    ['Sire', cow.value.sire],
    ['Dam', cow.value.dam],
    ['Notes', cow.value.notes]
  ]
  const escapeCsv = (value: string | number | null | undefined) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = fields.map(([label, value]) => `${escapeCsv(label)},${escapeCsv(value)}`).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `cow-${cow.value.tag_id || cow.value.name.replaceAll(/[^a-z0-9-_]/gi, '_')}-profile.csv`
  link.click()
  URL.revokeObjectURL(url)
}

const handleEdit = async () => {
  await navigateTo(`/edit-cow/${route.params.id}`)
}

const goBack = () => {
  router.back()
}

const selectProfileTab = (tab) => {
  if (tab === 'health') return goToRecords('health')
  activeTab.value = tab
}

async function loadMilkProduction() {
  if (!cow.value?.id) return
  loadingMilk.value = true
  try {
    const records = await fetchMilkProduction(cow.value.id)
    milkRecords.value = records

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const sevenDaysAgo = new Date(today)
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29)
    const isInRange = (record, start) => {
      const recordDate = new Date(`${String(record.production_date).slice(0, 10)}T00:00:00`)
      return recordDate >= start && recordDate <= today
    }
    const sumYield = (entries) => entries.reduce((sum, record) => sum + Number(record.total_yield || 0), 0)
    const last7Records = records.filter(record => isInRange(record, sevenDaysAgo))
    const last30Records = records.filter(record => isInRange(record, thirtyDaysAgo))
    const last30Total = sumYield(last30Records)

    milkStats.value = {
      last7Days: sumYield(last7Records).toFixed(1),
      last30Days: last30Total.toFixed(1),
      average: (last30Records.length ? last30Total / last30Records.length : 0).toFixed(1)
    }
  } finally {
    loadingMilk.value = false
  }
}

const milkSessions = record => [
  { label: 'Morning', value: Number(record.morning_yield || 0).toFixed(1) },
  { label: 'Midday', value: Number(record.midday_yield || 0).toFixed(1) },
  { label: 'Evening', value: Number(record.evening_yield || 0).toFixed(1) }
]

onMounted(async () => {
  // Fetch cow details
  cow.value = await getCowById(route.params.id)
  // Try immediate restore on mount
  restoreTab()
  const requestedTab = String(route.query.tab || '')
  if (['overview', 'reproduction', 'milk'].includes(requestedTab)) activeTab.value = requestedTab

  // Also restore when the user navigates back via browser (popstate/pageshow)
  if (typeof globalThis !== 'undefined' && globalThis.window) {
    globalThis.window.addEventListener('popstate', restoreTab)
    globalThis.window.addEventListener('pageshow', restoreTab)
  }

  // Health records live on /cow-records/:id (see goToRecords('health'))
  
  // Load milk production data
  await loadMilkProduction()
  
  loading.value = false
})

// Save current tab and navigate to records page
const goToRecords = (tab = 'health') => {
  try {
    const idKey = route.params.id || (cow?.value?.id)
    if (idKey) sessionStorage.setItem(`cow:${idKey}:lastTab`, tab)
  } catch (e) {
    console.warn('goToRecords: sessionStorage set failed', e)
  }
  const key = (cow.value?.name ? encodeURIComponent(cow.value.name) : String(route.params.id))
  return navigateTo(`/cow-records/${key}`)
}

onBeforeUnmount(() => {
  if (typeof globalThis !== 'undefined' && globalThis.window) {
    globalThis.window.removeEventListener('popstate', restoreTab)
    globalThis.window.removeEventListener('pageshow', restoreTab)
  }
})
</script>
