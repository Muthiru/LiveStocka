<template>
  <PageContainer size="wide">
    <HealthRecordModal v-model="showModal" :record="editing" :cows="cows" :preselected-cow-id="cow?.id" @save="refresh" />
    <ConfirmModal
      v-model="showDeleteModal"
      title="Delete record?"
      :description="deleteTarget ? `This will permanently delete “${deleteTarget.title || 'this record'}”.` : 'This will permanently delete this record.'"
      confirm-text="Delete"
      confirm-color="error"
      :loading="deleting"
      @confirm="confirmDelete"
    />

    <PageHeader :subtitle="`Tag: ${cow?.tag_id || 'N/A'}`" :back-to="cowRouteParam ? `/cow/${cowRouteParam}` : '/health-records'" back-label="Back to cow">
      <template #title>
        <div class="flex flex-wrap items-center gap-3">
          <span>{{ cow?.name || 'Cow' }}</span>
          <span
            v-if="cow?.genetic_line === 'Pedigree'"
            class="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
          >
            <Icon name="lucide:award" class="mr-1 h-3 w-3" />
            Pedigree
          </span>
        </div>
      </template>
      <template #actions>
        <div class="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-2 lg:grid-cols-4">
          <UButton variant="outline" color="neutral" icon="i-lucide-download" @click="exportCSV">
            Export CSV
          </UButton>
          <UButton v-if="cow" :to="`/edit-cow/${cow.id}`" variant="outline" color="neutral" icon="i-lucide-pencil">
            Edit cow
          </UButton>
          <UButton v-if="cow" :to="`/family-tree?root=${cow.id}`" variant="soft" color="primary" icon="i-lucide-network">
            Lineage
          </UButton>
          <UButton to="/health-records" variant="ghost" color="neutral" icon="i-lucide-arrow-left" class="hidden sm:inline-flex">
            Back
          </UButton>
        </div>
      </template>
    </PageHeader>

    <div class="mx-auto w-[calc(100%-1.5rem)] space-y-5 md:w-full md:space-y-6">
    <CowProfileTabs :active-tab="activeTab" @select="selectProfileTab" />

        <div v-if="activeTab === 'health'" class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white shadow-sm">
          <div class="flex flex-col gap-4 border-b border-[#ecece5] bg-[#fafaf7] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]"><Icon name="lucide:heart-pulse" class="h-5 w-5" /></span>
              <div>
                <h3 class="text-base font-semibold text-slate-900">Health history</h3>
                <p class="mt-1 text-sm text-slate-500">Treatments, checkups, and care notes for {{ cow?.name || 'this cow' }}.</p>
              </div>
            </div>
            <UButton
              type="button"
              color="neutral"
              variant="solid"
              icon="i-lucide-plus"
              class="w-full bg-[#626b4e] text-white hover:bg-[#525b40] sm:w-auto"
              @click.prevent.stop="openAdd"
            >
              Add record
            </UButton>
          </div>

          <div class="grid grid-cols-1 gap-3 border-b border-[#ecece5] bg-white p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
            <div class="relative sm:col-span-2">
              <Icon name="lucide:search" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <label for="health-record-search" class="sr-only">Search health records</label>
              <input id="health-record-search" v-model="search" type="search" placeholder="Search title or description" class="w-full rounded-xl border border-[#dfe2d8] bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#929b83] focus:ring-2 focus:ring-[#929b83]/20">
            </div>
            <div class="relative">
              <label for="health-record-type" class="sr-only">Filter by record type</label>
              <select id="health-record-type" v-model="typeFilter" class="w-full appearance-none rounded-xl border border-[#dfe2d8] bg-white px-3 py-2.5 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#929b83] focus:ring-2 focus:ring-[#929b83]/20">
                <option value="">All types</option>
                <option value="vaccination">Vaccination</option>
                <option value="medication">Medication</option>
                <option value="disease">Disease</option>
                <option value="treatment">Treatment</option>
                <option value="checkup">Checkup</option>
                <option value="injury">Injury</option>
              </select>
              <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
            <div class="relative">
              <label for="health-record-period" class="sr-only">Filter by date range</label>
              <select id="health-record-period" v-model="period" class="w-full appearance-none rounded-xl border border-[#dfe2d8] bg-white px-3 py-2.5 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#929b83] focus:ring-2 focus:ring-[#929b83]/20">
                <option value="1">Today</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="365">Last 365 days</option>
                <option value="all">All time</option>
              </select>
              <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div v-if="activeTab === 'health'" class="overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white p-4 shadow-sm sm:p-5">
          <LoadingState v-if="loading" text="Loading records..." />
          <EmptyState
            v-else-if="filtered.length === 0"
            icon="lucide:heart-pulse"
            title="No health records"
            description="Add the first health record for this cow."
          />
            <div v-else>
            <div class="grid grid-cols-1 gap-3 lg:grid-cols-2 sm:gap-4">
              <div v-for="rec in paginated" :key="rec.id" class="rounded-2xl border border-[#e8e9e1] bg-white p-4 shadow-sm transition hover:border-[#d4d8ca] sm:p-5">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span :class="getTypeColor(rec.record_type)" class="px-2 py-1 rounded-full text-xs font-medium">
                        {{ formatRecordType(rec.record_type) }}
                      </span>
                      <div class="text-xs text-slate-500">
                        {{ formatDateOnly(rec.record_date, rec.record_time) }} · {{ formatTimeOnly(rec.record_date, rec.record_time) }}
                      </div>
                    </div>
                    <div class="mt-2 truncate text-base font-semibold text-slate-900">{{ rec.title }}</div>
                    <div v-if="rec.description" class="mt-1 text-sm text-slate-600 line-clamp-2">{{ rec.description }}</div>
                  </div>

                  <div class="flex items-center gap-1">
                    <UButton
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-pencil"
                      title="Edit"
                      aria-label="Edit record"
                      @click="onEdit(rec)"
                    />
                    <UButton
                      size="xs"
                      color="error"
                      variant="ghost"
                      icon="i-lucide-trash-2"
                      title="Delete"
                      aria-label="Delete record"
                      @click="onDelete(rec)"
                    />
                  </div>
                </div>

                <div class="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  <div v-if="rec.vet_name" class="flex items-center gap-2">
                    <Icon name="lucide:stethoscope" class="h-4 w-4 text-slate-400" />
                    <span class="truncate">{{ rec.vet_name }}</span>
                  </div>
                  <div v-if="rec.cost !== null && rec.cost !== undefined && String(rec.cost).trim() !== ''" class="flex items-center gap-2">
                    <Icon name="lucide:coins" class="h-4 w-4 text-slate-400" />
                    <span>{{ formatCost(rec.cost) }}</span>
                  </div>
                  <div v-if="rec.vaccine_name" class="sm:col-span-2 text-slate-600">Vaccine: <span class="text-slate-800">{{ rec.vaccine_name }}</span></div>
                  <div v-if="rec.medication_name" class="sm:col-span-2 text-slate-600">Medication: <span class="text-slate-800">{{ rec.medication_name }}</span></div>
                  <div v-if="rec.disease_name" class="sm:col-span-2 text-slate-600">Disease: <span class="text-slate-800">{{ rec.disease_name }}</span></div>
                  <div v-if="rec.treatment_plan" class="sm:col-span-2 text-slate-600">Treatment: <span class="text-slate-800">{{ rec.treatment_plan }}</span></div>
                  <div v-if="rec.notes" class="sm:col-span-2 text-slate-600">Notes: <span class="text-slate-800">{{ rec.notes }}</span></div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="!loading && filtered.length" class="flex flex-col gap-3 border-t border-[#ecece5] bg-[#fafaf7] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
            <div class="text-sm text-slate-600">
              <template v-if="filtered.length === 0">Showing <span class="font-medium">0</span> records</template>
              <template v-else>Showing <span class="font-medium">{{ displayStart }}</span> to <span class="font-medium">{{ displayEnd }}</span> of <span class="font-medium">{{ filtered.length }}</span> records</template>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div v-if="totalPages > 1" class="flex items-center gap-2">
                <button type="button" :disabled="page === 1" class="rounded-lg border border-[#dfe2d8] bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-[#f2f4ed] disabled:opacity-50" @click="page--">Previous</button>
              </div>

              <div v-if="totalPages <= 7 && totalPages > 1" class="flex items-center gap-1">
                <button
                  v-for="n in totalPages"
                  :key="n"
                  :class="[
                    'rounded-lg border px-3 py-1.5 text-sm font-semibold transition',
                    n === page ? 'border-[#626b4e] bg-[#626b4e] text-white' : 'border-[#dfe2d8] bg-white text-slate-700 hover:bg-[#f2f4ed]'
                  ]"
                  @click="page = n"
                >
                  {{ n }}
                </button>
              </div>

              <div v-if="totalPages > 1" class="flex items-center gap-2">
                <button type="button" :disabled="page === totalPages" class="rounded-lg border border-[#dfe2d8] bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-[#f2f4ed] disabled:opacity-50" @click="page++">Next</button>
              </div>

              <div v-if="totalPages > 1" class="text-sm text-slate-500 sm:ml-2">Page <span class="font-semibold text-slate-700">{{ page }}</span> of <span class="font-semibold text-slate-700">{{ totalPages }}</span></div>
            </div>
          </div>
        </div>

        <!-- Reproduction Tab -->
        <div v-else-if="activeTab === 'reproduction'" class="space-y-6">
           <BreedingHistoryTable :cow-id="cowId" />
        </div>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { nextTick } from 'vue'
import type { HealthRecord, Cow } from '~/types'
import { formatDateOnly, formatTimeOnly } from '~/utils/formatDate'
const route = useRoute()
const { healthRecords, fetchHealthRecords, deleteHealthRecord } = useHealthRecords()
const { cows, fetchCows } = useCows()

const safeDecode = (value: string): string => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const cowKey = computed(() => String(Array.isArray(route.params.id) ? route.params.id[0] : route.params.id))
const decodedKey = computed(() => safeDecode(cowKey.value))
const cow = computed(() => cows.value.find(c => c.id === decodedKey.value || c.name === decodedKey.value) as Cow | undefined)
const cowId = computed(() => cow.value?.id || decodedKey.value)
const cowRouteParam = computed(() => (cow.value?.name ? encodeURIComponent(cow.value.name) : cowKey.value))

const search = ref('')
const typeFilter = ref('')
const period = ref('30')

const activeTab = ref('health')
const page = ref(1)
const perPage = ref(10)

const showModal = ref(false)
const editing = ref<HealthRecord | null>(null)
const loading = ref(true)
const showDeleteModal = ref(false)
const deleteTarget = ref<HealthRecord | null>(null)
const deleting = ref(false)

watch(showDeleteModal, (open) => {
  if (!open && !deleting.value) deleteTarget.value = null
})

const load = async () => {
  loading.value = true
  try {
    await Promise.all([fetchCows(), fetchHealthRecords()])
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await load()
  
  // Handle deep linking from alerts
  const query = route.query
  if (query.tab) {
    // Map query tab names to actual tab values
    const tabMap = {
      'health': 'health',
      'milk': 'milk',
      'breeding': 'reproduction',
      'reproduction': 'reproduction',
      'overview': 'overview'
    }
    const targetTab = tabMap[String(query.tab)] || 'health'
    
    // Redirect to main cow profile for overview and milk tabs
    if (targetTab === 'overview' || targetTab === 'milk') {
      return navigateTo(`/cow/${cowRouteParam.value}?tab=${targetTab}`)
    }
    
    activeTab.value = targetTab
  }
  
  // Auto-open add form if action=add
  if (query.action === 'add' && activeTab.value === 'health') {
    // Small delay to ensure the page is fully loaded
    await new Promise(resolve => setTimeout(resolve, 300))
    await openAdd()
  }
})

const filtered = computed(() => {
  let r = healthRecords.value.filter(h => h.cow_id === cowId.value)
  if (search.value) {
    const q = search.value.toLowerCase()
    r = r.filter(x => (x.title || '').toLowerCase().includes(q) || (x.description || '').toLowerCase().includes(q))
  }
  if (typeFilter.value) r = r.filter(x => x.record_type === typeFilter.value)
  // period filtering can be implemented later; default UI shows last 30 days
  return r.sort((a,b) => new Date(b.record_date).getTime() - new Date(a.record_date).getTime())
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / perPage.value)))
const start = computed(() => (page.value - 1) * perPage.value)
const end = computed(() => start.value + perPage.value)
const paginated = computed(() => filtered.value.slice(start.value, end.value))

const displayStart = computed(() => filtered.value.length === 0 ? 0 : start.value + 1)
const displayEnd = computed(() => filtered.value.length === 0 ? 0 : Math.min(end.value, filtered.value.length))

const goToCow = (tab = 'overview') => {
  try {
    const idKey = route.params.id
    if (idKey) sessionStorage.setItem(`cow:${idKey}:lastTab`, tab)
  } catch (e) {
    console.warn('goToCow: sessionStorage set failed', e)
  }
  return navigateTo(`/cow/${cowRouteParam.value}?tab=${tab}`)
}

const selectProfileTab = (tab: string) => {
  if (tab === 'overview' || tab === 'milk') return goToCow(tab)
  activeTab.value = tab === 'breeding' ? 'reproduction' : tab
}

const formatCost = (c) => {
  if (c === null || c === undefined || String(c).trim() === '') return '-'
  return String(c)
}

const exportCSV = () => {
  const rows = filtered.value.map(r => ({
    Type: formatRecordType(r.record_type),
    Title: r.title || '',
    DateTime: `${formatDateOnly(r.record_date, r.record_time)} ${formatTimeOnly(r.record_date, r.record_time)}`,
    Details: [r.vaccine_name, r.medication_name, r.disease_name, r.treatment_plan].filter(Boolean).join(' | '),
    Vet: r.vet_name || '',
    Cost: (r.cost !== undefined && r.cost !== null) ? String(r.cost) : '',
    Notes: r.notes || ''
  }))

  const csvEscape = (v) => '"' + String(v).replaceAll('"', '""') + '"'
  const headers = ['Type','Title','DateTime','Details','Vet','Cost','Notes']
  const csv = [headers.map(csvEscape).join(',')]
  rows.forEach(row => {
    csv.push(headers.map(h => csvEscape(row[h] ?? '')).join(','))
  })

  const blob = new Blob([csv.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeName = (cow?.value?.name || cowId.value).replaceAll(/[^a-z0-9-_]/gi, '_')
  a.href = url
  a.setAttribute('download', `cow-${safeName}-records.csv`)
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const formatRecordType = (t) => t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Unknown'
const getTypeColor = (type) => {
  if (type === 'disease' || type === 'injury') return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
  if (type === 'medication') return 'bg-[#f4f0e5] text-[#77643b] ring-1 ring-inset ring-[#e8dfc6]'
  if (type === 'vaccination' || type === 'treatment' || type === 'checkup') return 'bg-[#e9eee2] text-[#4f5b44] ring-1 ring-inset ring-[#d7dfcc]'
  return 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
}

const openAdd = async () => {
  editing.value = null
  await nextTick()
  showModal.value = true
}

const onEdit = async (rec) => {
  editing.value = { ...rec }
  await nextTick()
  showModal.value = true
}

const onDelete = (rec) => {
  deleteTarget.value = rec
  showDeleteModal.value = true
}

const confirmDelete = async () => {
  if (!deleteTarget.value?.id || deleting.value) return
  deleting.value = true
  try {
    await deleteHealthRecord(deleteTarget.value.id)
    await fetchHealthRecords()
    showDeleteModal.value = false
    deleteTarget.value = null
  } catch (e) {
    console.error('Delete record error:', e)
  } finally {
    deleting.value = false
  }
}

const refresh = async () => {
  showModal.value = false
  editing.value = null
  await fetchHealthRecords()
}
</script>

<style scoped>
.root,
.root > *:not(span[class*="rounded-full"]) {
  color: #111827 !important;
}

.root th {
  text-transform: uppercase !important;
  font-weight: 700 !important;
}
</style>
