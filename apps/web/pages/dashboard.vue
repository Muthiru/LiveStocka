<template>
  <PageContainer size="wide">
    <HealthRecordModal
      v-model="showAddModal"
      :record="selectedRecord"
      :cows="cows"
      :preselected-cow-id="preselectedCowId"
      @save="handleSave"
    />

    <div class="w-full">
      <PageHeader title="Dashboard" subtitle="Overview of your cattle management">
        <template #actions>
          <UButton class="w-full sm:w-auto" color="primary" icon="i-lucide-plus" @click="showAddModal = true">
            Quick Report
          </UButton>
        </template>
      </PageHeader>

      <section v-if="!loading && cowsCount === 0" class="relative mb-6 overflow-hidden rounded-3xl border border-[#e5e0d4] bg-[#f6f4ed] p-6 text-slate-900 shadow-sm sm:p-8 lg:p-10">
        <div class="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#ded8c7]/45 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-[#e9e3d6]/70 blur-3xl" />
        <div class="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center lg:gap-12">
          <div class="max-w-2xl">
            <p class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#74785e]">
              <span class="h-1.5 w-1.5 rounded-full bg-[#8a8d70]" /> Herd setup
            </p>
            <h2 class="mt-4 text-3xl font-bold tracking-tight text-[#24251f] sm:text-4xl">Build your first cow profile.</h2>
            <p class="mt-3 max-w-xl text-sm leading-6 text-[#67675e] sm:text-base sm:leading-7">Add an animal once, then keep her health history, breeding activity, and milk records together as your herd grows.</p>
            <NuxtLink to="/add-cow" class="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#626b4e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#525b40] focus:outline-none focus:ring-2 focus:ring-[#626b4e] focus:ring-offset-2 focus:ring-offset-[#f6f4ed]">
              <Icon name="lucide:plus" class="h-4 w-4" /> Add your first cow
              <Icon name="lucide:arrow-right" class="ml-1 h-4 w-4" />
            </NuxtLink>
          </div>

          <div class="hidden w-full max-w-sm shrink-0 rounded-2xl border border-[#e7e2d7] bg-white/75 p-5 shadow-sm backdrop-blur-sm md:block lg:max-w-xs">
            <div class="mb-5 border-b border-[#ece8df] pb-4">
              <div>
                <p class="text-sm font-semibold text-[#292a23]">One profile, all her records</p>
                <p class="mt-1 text-xs text-[#77766d]">A simple place to begin</p>
              </div>
            </div>
            <ol class="space-y-3" aria-label="What you can track">
              <li class="flex items-center gap-3 text-sm text-[#393a32]">
                <span class="flex h-7 w-7 items-center justify-center rounded-full bg-[#e7eadc] text-xs font-bold text-[#626b4e]">1</span>
                Cow details
              </li>
              <li class="flex items-center gap-3 text-sm text-[#68685e]">
                <span class="flex h-7 w-7 items-center justify-center rounded-full border border-[#dedacf] text-xs font-semibold text-[#77766d]">2</span>
                Health and treatments
              </li>
              <li class="flex items-center gap-3 text-sm text-[#68685e]">
                <span class="flex h-7 w-7 items-center justify-center rounded-full border border-[#dedacf] text-xs font-semibold text-[#77766d]">3</span>
                Breeding and milk
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Herd summary">
        <article v-for="stat in dashboardStats" :key="stat.label" class="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div class="flex items-center gap-4 p-5">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" :class="stat.iconBackground">
              <IconsCowHeadIcon v-if="stat.isCow" class="h-6 w-6" :class="stat.iconColor" />
              <Icon v-else :name="stat.icon" class="h-6 w-6" :class="stat.iconColor" />
            </span>
            <div class="min-w-0">
              <p class="text-sm font-medium text-slate-500">{{ stat.label }}</p>
              <p class="mt-1 text-2xl font-bold tracking-tight text-slate-950">{{ stat.value }}<span v-if="stat.unit" class="ml-1 text-base font-semibold text-slate-500">{{ stat.unit }}</span></p>
            </div>
          </div>
          <NuxtLink :to="stat.to" class="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-sm font-medium text-slate-600 transition group-hover:bg-emerald-50 group-hover:text-emerald-800">
            <span>{{ stat.detail }}</span>
            <Icon name="lucide:arrow-right" class="h-4 w-4 transition group-hover:translate-x-0.5" />
          </NuxtLink>
        </article>
      </section>

      <!-- Quick Actions -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
        <div class="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 class="text-base font-semibold text-slate-900">Quick actions</h3>
              <p class="mt-1 text-sm text-slate-500">Jump into the work you do most.</p>
            </div>
            <Icon name="lucide:move-right" class="h-5 w-5 text-slate-400" />
          </div>
          <div class="p-4 sm:p-5">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NuxtLink
                to="/add-cow"
                class="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/60 hover:text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
              >
                <Icon name="lucide:square-plus" class="h-5 w-5 text-emerald-700" />
                Add Cow
              </NuxtLink>
              <NuxtLink
                to="/cows"
                class="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/60 hover:text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
              >
                <Icon name="lucide:clipboard-list" class="h-5 w-5 text-slate-500" />
                Search Cows
              </NuxtLink>
              <NuxtLink
                to="/milk-production"
                class="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-sky-200 hover:bg-sky-50/60 hover:text-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:ring-offset-2"
              >
                <Icon name="lucide:milk" class="h-5 w-5 text-sky-700" />
                Milk Production
              </NuxtLink>
              <NuxtLink
                to="/health-records"
                class="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50/60 hover:text-rose-900 focus:outline-none focus:ring-2 focus:ring-rose-600 focus:ring-offset-2"
              >
                <Icon name="lucide:heart-pulse" class="h-5 w-5 text-rose-700" />
                Health Records
              </NuxtLink>
              <NuxtLink
                to="/breeding"
                class="group flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/60 hover:text-violet-900 focus:outline-none focus:ring-2 focus:ring-violet-600 focus:ring-offset-2"
              >
                <Icon name="lucide:repeat-2" class="h-5 w-5 text-violet-700" />
                Breeding
              </NuxtLink>
            </div>
          </div>
        </div>

        <!-- Today's Herd Production Summary -->
        <div class="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 class="text-base font-semibold text-slate-900">Today’s milk production</h3>
              <p class="mt-1 text-sm text-slate-500">Your herd’s daily totals at a glance.</p>
            </div>
            <span class="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">Today</span>
          </div>
          <div class="p-4 sm:p-5">
            <LoadingState v-if="loadingProduction" :boxed="false" text="Loading production data..." size="sm" :use-icon="false" />
            <div v-else-if="todayProduction.totalCows === 0" class="flex min-h-52 flex-col items-center justify-center rounded-xl bg-slate-50/80 px-5 py-8 text-center">
              <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <Icon name="lucide:milk" class="h-6 w-6" />
              </span>
              <h4 class="mt-4 text-sm font-semibold text-slate-900">No milk recorded today</h4>
              <p class="mt-1 max-w-xs text-sm leading-5 text-slate-500">When you add a milking record, your daily totals will appear here.</p>
              <UButton to="/milk-production" color="primary" variant="soft" icon="i-lucide-plus" class="mt-4">
                Record milk
              </UButton>
            </div>
            <div v-else class="space-y-3">
              <!-- Summary Stats -->
              <div class="grid grid-cols-2 gap-3">
                <div class="bg-green-50 rounded p-2 text-center">
                  <p class="text-lg font-bold text-green-700">{{ todayProduction.totalYield }}L</p>
                  <p class="text-xs text-green-600">Total Yield</p>
                </div>
                <div class="bg-blue-50 rounded p-2 text-center">
                  <p class="text-lg font-bold text-blue-700">{{ todayProduction.totalCows }} / {{ activeCowsCount }}</p>
                  <p class="text-xs text-blue-600">Cows Milked</p>
                </div>
              </div>
              
              <!-- Session Breakdown -->
              <div class="border-t border-gray-100 pt-2">
                <p class="text-xs font-medium text-gray-500 uppercase mb-2">By Session</p>
                <div class="grid grid-cols-1 gap-2 text-center sm:grid-cols-3">
                  <div class="bg-amber-50 rounded p-2">
                    <p class="text-sm font-semibold text-amber-700">{{ todayProduction.morning }}L</p>
                    <p class="text-xs text-amber-600">Morning</p>
                  </div>
                  <div class="bg-yellow-50 rounded p-2">
                    <p class="text-sm font-semibold text-yellow-700">{{ todayProduction.midday }}L</p>
                    <p class="text-xs text-yellow-600">Midday</p>
                  </div>
                  <div class="bg-orange-50 rounded p-2">
                    <p class="text-sm font-semibold text-orange-700">{{ todayProduction.evening }}L</p>
                    <p class="text-xs text-orange-600">Evening</p>
                  </div>
                </div>
              </div>
              
              <!-- Average -->
              <div class="border-t border-gray-100 pt-2 flex items-center justify-between">
                <span class="text-xs text-gray-600">Avg per cow:</span>
                <span class="text-sm font-semibold text-gray-900">{{ todayProduction.avgPerCow }}L</span>
              </div>
              
              <NuxtLink
                to="/milk-production"
                class="block w-full text-center px-3 py-2 border border-gray-300 rounded-md text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                View Full Details →
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Upcoming Events -->
      <div class="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 class="text-base font-semibold text-slate-900">Upcoming events & alerts</h3>
            <p class="mt-1 text-sm text-slate-500">Important dates for your herd.</p>
          </div>
          <NuxtLink to="/health-records" class="text-sm font-medium text-emerald-800 hover:text-emerald-900">Health records <Icon name="lucide:arrow-up-right" class="inline h-4 w-4" /></NuxtLink>
        </div>
        <div class="p-4 sm:p-5">
          <div v-if="upcomingEvents.length === 0" class="flex min-h-36 flex-col items-center justify-center rounded-xl bg-slate-50/80 px-5 py-7 text-center">
            <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Icon name="lucide:calendar-check-2" class="h-5 w-5" />
            </span>
            <p class="mt-3 text-sm font-semibold text-slate-900">You’re all caught up</p>
            <p class="mt-1 text-sm text-slate-500">Upcoming care reminders will appear here.</p>
          </div>
          <ul v-else class="divide-y divide-gray-200">
            <li v-for="event in upcomingEvents" :key="event.id">
              <NuxtLink 
                :to="getAlertNavigationUrl(event)" 
                class="py-2 px-2 sm:px-3 flex items-center gap-2 hover:bg-gray-50 transition-colors duration-150 cursor-pointer group rounded text-sm"
              >
                <div class="flex-shrink-0">
                  <div :class="getEventIconClass(event.type)" class="h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg class="h-4 w-4" :class="getEventIconColor(event.type)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-xs sm:text-sm font-medium text-gray-900 group-hover:text-green-600 transition-colors truncate">{{ event.title }}</p>
                  <p class="text-xs text-gray-500 truncate">{{ event.description }}</p>
                </div>
                <div class="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                  <span class="text-xs text-gray-500 whitespace-nowrap hidden sm:inline">{{ formatDate(event.date) }}</span>
                  <button
                    class="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 flex-shrink-0"
                    title="Mark as completed"
                    @click.prevent="markEventComplete(event)"
                  >
                    <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                </div>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<script setup>
import { formatRelativeStatus } from '~/utils/formatDate'

const { cows, fetchCows } = useCows()
const { getAlertNavigationUrl } = useAlertNavigation()
const { getOverdueVaccinations, fetchUpcomingEvents, updateHealthRecord } = useHealthRecords()
const { fetchMilkProduction } = useMilkProduction()
const toast = useAppToast()

const cowsCount = ref(0)
const activeCowsCount = ref(0)
const healthAlertsCount = ref(0)
const totalMilkProduction = ref(0)
const upcomingEvents = ref([])
const loading = ref(true)
const loadingProduction = ref(true)

// Add Health Record modal state (Quick Report)
const showAddModal = ref(false)
const selectedRecord = ref(null)
const preselectedCowId = ref(null)

// Today's production data
const todayProduction = ref({
  totalYield: 0,
  totalCows: 0,
  morning: 0,
  midday: 0,
  evening: 0,
  avgPerCow: 0
})

const dashboardStats = computed(() => [
  {
    label: 'Total cows',
    value: loading.value ? '—' : cowsCount.value,
    isCow: true,
    iconBackground: 'bg-emerald-50',
    iconColor: 'text-emerald-700',
    detail: 'View herd',
    to: '/cows'
  },
  {
    label: 'Active cows',
    value: loading.value ? '—' : activeCowsCount.value,
    icon: 'lucide:circle-check',
    iconBackground: 'bg-sky-50',
    iconColor: 'text-sky-700',
    detail: 'See active cows',
    to: '/cows'
  },
  {
    label: 'Health alerts',
    value: loading.value ? '—' : healthAlertsCount.value,
    icon: 'lucide:heart-pulse',
    iconBackground: 'bg-rose-50',
    iconColor: 'text-rose-700',
    detail: healthAlertsCount.value ? 'Review alerts' : 'All clear',
    to: '/health-records'
  },
  {
    label: 'Milk today',
    value: loadingProduction.value ? '—' : totalMilkProduction.value,
    unit: loadingProduction.value ? '' : 'L',
    icon: 'lucide:milk',
    iconBackground: 'bg-violet-50',
    iconColor: 'text-violet-700',
    detail: 'View production',
    to: '/milk-production'
  }
])

// Expose format helper to template
const formatDate = formatRelativeStatus

const getEventIconClass = (type) => {
  const classes = {
    vaccination: 'bg-yellow-100',
    calving: 'bg-green-100',
    checkup: 'bg-blue-100',
    medication: 'bg-red-100',
    overdue: 'bg-red-100',
    due_today: 'bg-orange-100',
    due_tomorrow: 'bg-yellow-100'
  }
  return classes[type] || 'bg-gray-100'
}

const getEventIconColor = (type) => {
  const colors = {
    vaccination: 'text-yellow-600',
    calving: 'text-green-600',
    checkup: 'text-blue-600',
    medication: 'text-red-600',
    overdue: 'text-red-600',
    due_today: 'text-orange-600',
    due_tomorrow: 'text-yellow-600'
  }
  return colors[type] || 'text-gray-600'
}

// Mark an event as complete
async function markEventComplete(event) {
  // Extract the actual record ID (remove the suffix like '-due-overdue', '-checkup-today', etc.)
  const recordId = event.id.replace(/-due-.*$/, '').replace(/-checkup-.*$/, '')
  
  // Clear the due date to remove from alerts
  const updateData = {
    next_due_date: null
  }
  
  const success = await updateHealthRecord(recordId, updateData)
  
  if (success) {
    // Remove from local state immediately
    upcomingEvents.value = upcomingEvents.value.filter(e => e.id !== event.id)
    
    // Update health alerts count
    healthAlertsCount.value = upcomingEvents.value.filter(e => e.type === 'overdue' || e.type === 'due_today').length
    
    toast.success(`"${event.title}" marked as complete!`)
  }
}

// Fetch health alerts for upcoming checkups and vaccinations
async function fetchHealthAlerts() {
  const events = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  
  // 1. Fetch Overdue (Calls 'healthRecordService/overdue_checkups')
  const overdueRecords = await getOverdueVaccinations()
  
  overdueRecords.forEach(record => {
     // Overdue items
     const cowName = record.cows?.name || 'Unknown'
     const cowTag = record.cows?.tag_id || ''
     
     events.push({
        id: `${record.id}-due-overdue`,
        type: 'overdue',
        cow_id: record.cow_id,
        recordType: record.record_type,
        title: `OVERDUE: ${record.title}`,
        description: `${cowName} (${cowTag}) - ${record.record_type}`,
        date: record.next_due_date, // Service returns 'next_due_date'
        priority: 1
     })
  })

  // 2. Fetch Upcoming (Calls 'healthRecordService/upcoming_events')
  // Returns next 30 days. We filter for Today and Tomorrow.
  const upcomingRecords = await fetchUpcomingEvents()
  
  upcomingRecords.forEach(record => {
      if (!record.next_due_date) return
      
      const dueDate = new Date(record.next_due_date)
      dueDate.setHours(0, 0, 0, 0)
      
      const cowName = record.cows?.name || 'Unknown'
      const cowTag = record.cows?.tag_id || ''
      
      if (dueDate.getTime() === today.getTime()) {
         // Due Today
         events.push({
            id: `${record.id}-due-today`,
            type: 'due_today',
            cow_id: record.cow_id,
            recordType: record.record_type,
            title: `Due Today: ${record.title}`,
            description: `${cowName} (${cowTag}) - ${record.record_type}`,
            date: record.next_due_date,
            priority: 2
         })
      } else if (dueDate.getTime() === tomorrow.getTime()) {
         // Due Tomorrow
         events.push({
            id: `${record.id}-due-tomorrow`,
            type: 'due_tomorrow',
            cow_id: record.cow_id,
            recordType: record.record_type,
            title: `Due Tomorrow: ${record.title}`,
            description: `${cowName} (${cowTag}) - Prepare for ${record.record_type}`,
            date: record.next_due_date,
            priority: 3
         })
      }
  })

  // Sort by priority (overdue first, then today, then tomorrow)
  events.sort((a, b) => a.priority - b.priority)
  
  return events
}

// Fetch today's herd production summary
async function fetchTodayProductionData() {
  loadingProduction.value = true
  try {
    const today = new Date().toISOString().split('T')[0]
    
    // Fetch records for today
    const milkRecords = await fetchMilkProduction()
    const milkData = milkRecords.filter(record => record.production_date === today)
    
    if (milkData && milkData.length > 0) {
      const morning = milkData.reduce((sum, r) => sum + Number.parseFloat(r.morning_yield || 0), 0)
      const midday = milkData.reduce((sum, r) => sum + Number.parseFloat(r.midday_yield || 0), 0)
      const evening = milkData.reduce((sum, r) => sum + Number.parseFloat(r.evening_yield || 0), 0)
      const total = milkData.reduce((sum, r) => sum + Number.parseFloat(r.total_yield || 0), 0)
      const cowCount = milkData.length
      
      todayProduction.value = {
        totalYield: total.toFixed(1),
        totalCows: cowCount,
        morning: morning.toFixed(1),
        midday: midday.toFixed(1),
        evening: evening.toFixed(1),
        avgPerCow: cowCount > 0 ? (total / cowCount).toFixed(1) : '0'
      }
    } else {
       // Reset if no data
       todayProduction.value = {
        totalYield: 0,
        totalCows: 0,
        morning: 0,
        midday: 0,
        evening: 0,
        avgPerCow: 0
      }
    }
  } catch (e) {
    console.error('Error fetching production:', e)
  } finally {
    loadingProduction.value = false
  }
}

const loadDashboardData = async () => {
  loading.value = true
  
  try {
     // Fetch cows first. Its authenticated API request also syncs the Clerk
     // profile and ensures the user's farm exists before dependent requests.
     const herd = await fetchCows()
     cowsCount.value = herd.length
     activeCowsCount.value = herd.filter(cow => cow.status === 'active').length

     // Fetch independent dashboard data after the profile/farm bootstrap.
     const [events] = await Promise.all([
        fetchHealthAlerts(),
        fetchTodayProductionData()
     ])
     upcomingEvents.value = events
     healthAlertsCount.value = upcomingEvents.value.filter(e => e.type === 'overdue' || e.type === 'due_today').length
     
     // Set total for stat card
     totalMilkProduction.value = todayProduction.value.totalYield
     
  } catch (e) {
     console.error('Error loading dashboard:', e)
  } finally {
     loading.value = false
  }
}

onMounted(async () => {
  await loadDashboardData()
})

// handler for modal save (top-level so template can call it)
const handleSave = async () => {
  showAddModal.value = false
  selectedRecord.value = null
  preselectedCowId.value = null
  try { await fetchTodayProductionData() } catch (e) { console.error('Failed to refresh production after save:', e); }
}
</script>
