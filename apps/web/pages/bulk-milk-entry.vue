<template>
  <div class="mx-auto w-[calc(100%-1.5rem)] max-w-7xl space-y-6 py-4 sm:w-full sm:py-6">
    <header class="overflow-hidden rounded-3xl border border-stone-200 bg-gradient-to-br from-[#f4f2e9] via-white to-[#edf1e8] p-5 shadow-sm sm:p-7">
      <NuxtLink to="/milk-production" class="mb-4 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#626b4e] transition hover:bg-white">
        <Icon name="lucide:arrow-left" class="h-4 w-4" />
        Milk production
      </NuxtLink>
      <p class="text-xs font-bold uppercase tracking-[0.22em] text-[#6b705c]">Herd workflow</p>
      <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Herd milk entry</h1>
      <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">Enter session yields for several cows, then save the herd together.</p>
    </header>

    <!-- Session Selection -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="border-b border-slate-100 px-4 py-4 sm:px-6">
        <h2 class="text-lg font-bold text-slate-900">Entry setup</h2>
        <p class="mt-1 text-sm text-slate-500">Choose a date and the sessions you are recording.</p>
      </div>
      <div class="space-y-5 p-4 sm:p-6">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label for="entry_date" class="mb-2 block text-sm font-semibold text-slate-700">Production date</label>
            <input
              id="entry_date"
              v-model="entryDate"
              type="date"
              :max="todayDate"
              :disabled="entries.length > 0"
              class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#788260] focus:ring-4 focus:ring-[#626b4e]/10 disabled:bg-stone-50"
            >
            <p v-if="entries.length > 0" class="mt-1 text-xs text-slate-500">Clear the entry list before changing the date.</p>
          </div>

          <div>
            <label for="session_type" class="mb-2 block text-sm font-semibold text-slate-700">Sessions to enter</label>
            <select
              id="session_type"
              v-model="sessionType"
              class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#788260] focus:ring-4 focus:ring-[#626b4e]/10"
            >
              <option value="morning">Morning Only</option>
              <option value="midday">Midday Only</option>
              <option value="evening">Evening Only</option>
              <option value="morning_evening">Morning + Evening</option>
              <option value="all">All Sessions (3x Daily)</option>
            </select>
          </div>
        </div>

        <!-- Time Settings -->
        <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div v-if="showMorning">
            <label for="morning_time" class="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Morning time <span class="normal-case font-normal">(auto at save)</span></label>
            <input
              id="morning_time"
              v-model="morningTime"
              type="time"
              class="w-full rounded-xl border border-slate-200 bg-stone-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10"
            >
          </div>
          <div v-if="showMidday">
            <label for="midday_time" class="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Midday time <span class="normal-case font-normal">(auto at save)</span></label>
            <input
              id="midday_time"
              v-model="middayTime"
              type="time"
              class="w-full rounded-xl border border-slate-200 bg-stone-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10"
            >
          </div>
          <div v-if="showEvening">
            <label for="evening_time" class="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Evening time <span class="normal-case font-normal">(auto at save)</span></label>
            <input
              id="evening_time"
              v-model="eveningTime"
              type="time"
              class="w-full rounded-xl border border-slate-200 bg-stone-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10"
            >
          </div>
        </div>
      
      <!-- Cow Selection -->
      <div class="border-t border-slate-100 pt-5">
        <label for="cow_select" class="mb-2 block text-sm font-semibold text-slate-700">Add cows to this entry</label>
        <LoadingState v-if="loadingCows" :boxed="false" size="sm" text="Loading cows…" />
        <div class="flex flex-col gap-2 sm:flex-row">
          <select
            id="cow_select"
            v-model="selectedCowId"
            class="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#788260] focus:ring-4 focus:ring-[#626b4e]/10"
            :disabled="loadingCows"
          >
            <option value="">{{ loadingCows ? 'Loading cows...' : 'Choose a cow to add' }}</option>
            <option 
              v-for="cow in availableCows" 
              :key="cow.id" 
              :value="cow.id"
            >
              {{ cow.name }}{{ cow.tag_id ? ` (${cow.tag_id})` : '' }}
            </option>
          </select>
          <button
            :disabled="!selectedCowId || loading || loadingDateRecords"
            class="rounded-xl bg-[#626b4e] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#50583f] disabled:cursor-not-allowed disabled:bg-slate-300"
            @click="addCowToEntry"
          >
            Add Cow
          </button>
        </div>
        <button
          type="button"
          :disabled="availableCows.length === 0 || loading || loadingCows || loadingDateRecords"
          class="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#cbd2bd] bg-[#f4f5f0] px-4 py-2.5 text-sm font-semibold text-[#4f583e] transition hover:bg-[#e9ecdf] disabled:cursor-not-allowed disabled:opacity-50"
          @click="addAllAvailableCows"
        >
          <Icon name="lucide:users-round" class="h-4 w-4" />
          Add all available cows <span class="rounded-full bg-white px-2 py-0.5 text-xs">{{ availableCows.length }}</span>
        </button>
        <p class="mt-2 text-xs leading-5 text-slate-500">
          Add every available cow at once, or choose a smaller group from the list. Existing records for the selected date are loaded for editing.
        </p>
      </div>
      </div>
    </section>
    <!-- Entry Table -->
    <div v-if="entries.length > 0" class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
        <h3 class="text-lg font-bold text-slate-900">
          Production entries
          <span class="ml-2 rounded-full bg-[#f0f1e9] px-2.5 py-1 text-xs font-semibold text-[#626b4e]">{{ entries.length }} cows · {{ grandTotal.toFixed(2) }} L</span>
        </h3>
        <div class="flex items-center gap-2">
          <button type="button" :disabled="isSavingAll || savingCowIds.length > 0" class="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 disabled:opacity-50" @click="clearEntryList">Clear list</button>
          <button
            :disabled="isSavingAll || entries.length === 0"
            class="inline-flex items-center rounded-xl bg-[#626b4e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#50583f] disabled:cursor-not-allowed disabled:bg-slate-300"
            @click="saveAllEntries"
          >
            <Icon name="lucide:save" class="mr-2 h-4 w-4" />
            {{ isSavingAll ? 'Saving…' : 'Save all' }}
          </button>
        </div>
      </div>

      <div class="space-y-3 p-3 lg:hidden">
        <article v-for="entry in entries" :key="entry.cow_id" class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div class="min-w-0">
              <h4 class="truncate font-semibold text-slate-900">{{ entry.cow_name }}</h4>
              <p v-if="entry.cow_tag_id" class="text-xs text-slate-500">Tag {{ entry.cow_tag_id }}</p>
              <p v-if="entry.id" class="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#626b4e]">Existing record · will update</p>
            </div>
            <p class="shrink-0 text-sm font-bold text-[#48513b]">{{ calculateTotal(entry) }} L</p>
          </div>
          <div class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
            <label v-if="showMorning" class="text-xs font-semibold text-slate-600">
              Morning (L)
              <input v-model="entry.morning_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#788260] focus:outline-none focus:ring-2 focus:ring-[#626b4e]/15">
            </label>
            <label v-if="showMidday" class="text-xs font-semibold text-slate-600">
              Midday (L)
              <input v-model="entry.midday_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#788260] focus:outline-none focus:ring-2 focus:ring-[#626b4e]/15">
            </label>
            <label v-if="showEvening" class="text-xs font-semibold text-slate-600">
              Evening (L)
              <input v-model="entry.evening_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#788260] focus:outline-none focus:ring-2 focus:ring-[#626b4e]/15">
            </label>
            <label class="text-xs font-semibold text-slate-600 sm:col-span-3">
              Notes
              <input v-model="entry.notes" type="text" placeholder="Add a note for this cow" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#788260] focus:outline-none focus:ring-2 focus:ring-[#626b4e]/15">
            </label>
          </div>
          <div class="flex justify-end gap-2 border-t border-slate-100 bg-stone-50/70 p-3">
            <button type="button" :disabled="savingCowIds.includes(entry.cow_id)" class="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-white disabled:opacity-50" @click="removeEntry(entry.cow_id)">Remove</button>
            <button type="button" :disabled="savingCowIds.includes(entry.cow_id)" class="rounded-lg bg-[#626b4e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#50583f] disabled:opacity-50" @click="saveSingleEntry(entry)">{{ savingCowIds.includes(entry.cow_id) ? 'Saving…' : 'Save cow' }}</button>
          </div>
        </article>
      </div>

      <div class="hidden max-h-[70vh] overflow-auto lg:block">
        <table class="w-full min-w-[760px]">
          <thead class="sticky top-0 z-10 border-b border-stone-200 bg-[#f6f5ef]">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Cow</th>
              <th v-if="showMorning" class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                Morning (L)
              </th>
              <th v-if="showMidday" class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                Midday (L)
              </th>
              <th v-if="showEvening" class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                Evening (L)
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Total (L)</th>
              <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Notes</th>
              <th class="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 bg-white">
            <tr v-for="entry in entries" :key="entry.cow_id" class="transition-colors hover:bg-[#fafaf7]">
              <td class="px-4 py-3 whitespace-nowrap">
                <div class="text-sm font-semibold text-slate-900">{{ entry.cow_name }}</div>
                <div v-if="entry.cow_tag_id" class="text-xs text-slate-500">{{ entry.cow_tag_id }}</div>
                <div v-if="entry.id" class="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#626b4e]">Existing record</div>
              </td>
              <td v-if="showMorning" class="px-4 py-3">
                <label class="sr-only" :for="`morning-yield-${entry.cow_id}`">{{ entry.cow_name }} morning milk yield in litres</label>
                <input
                  :id="`morning-yield-${entry.cow_id}`"
                  v-model="entry.morning_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  class="w-24 rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#788260] focus:bg-white focus:ring-2 focus:ring-[#626b4e]/15"
                >
              </td>
              <td v-if="showMidday" class="px-4 py-3">
                <label class="sr-only" :for="`midday-yield-${entry.cow_id}`">{{ entry.cow_name }} midday milk yield in litres</label>
                <input
                  :id="`midday-yield-${entry.cow_id}`"
                  v-model="entry.midday_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  class="w-24 rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#788260] focus:bg-white focus:ring-2 focus:ring-[#626b4e]/15"
                >
              </td>
              <td v-if="showEvening" class="px-4 py-3">
                <label class="sr-only" :for="`evening-yield-${entry.cow_id}`">{{ entry.cow_name }} evening milk yield in litres</label>
                <input
                  :id="`evening-yield-${entry.cow_id}`"
                  v-model="entry.evening_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  class="w-24 rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-[#788260] focus:bg-white focus:ring-2 focus:ring-[#626b4e]/15"
                >
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-sm font-bold text-slate-900">
                {{ calculateTotal(entry) }}
              </td>
                <td class="px-4 py-3">
                  <label class="sr-only" :for="`notes-${entry.cow_id}`">{{ entry.cow_name }} notes</label>
                  <input
                    :id="`notes-${entry.cow_id}`"
                    v-model="entry.notes"
                    type="text"
                    placeholder="Optional notes"
                    class="w-full min-w-32 rounded-lg border border-slate-200 bg-stone-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#788260] focus:bg-white focus:ring-2 focus:ring-[#626b4e]/15"
                  >
                </td>
                <td class="px-4 py-3">
                  <div class="flex gap-2">
                    <button
                      :disabled="savingCowIds.includes(entry.cow_id)"
                      class="rounded-lg bg-[#626b4e] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#50583f] disabled:cursor-not-allowed disabled:bg-slate-300"
                      @click="saveSingleEntry(entry)"
                    >
                      {{ savingCowIds.includes(entry.cow_id) ? 'Saving...' : 'Save' }}
                    </button>
                    <button
                      :disabled="savingCowIds.includes(entry.cow_id)"
                      class="rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      @click="removeEntry(entry.cow_id)"
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
            <tfoot class="sticky bottom-0 border-t border-stone-200 bg-[#f6f5ef]">
              <tr>
                <td class="px-4 py-3 text-sm font-bold text-slate-900">Herd total</td>
                <td v-if="showMorning" class="px-4 py-3 text-sm font-bold text-slate-900">
                  {{ totalMorning.toFixed(2) }} L
                </td>
                <td v-if="showMidday" class="px-4 py-3 text-sm font-bold text-slate-900">
                  {{ totalMidday.toFixed(2) }} L
                </td>
                <td v-if="showEvening" class="px-4 py-3 text-sm font-bold text-slate-900">
                  {{ totalEvening.toFixed(2) }} L
                </td>
                <td class="px-4 py-3 text-sm font-bold text-slate-900">
                  {{ grandTotal.toFixed(2) }} L
                </td>
                <td class="px-4 py-3" colspan="2"/>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

    <!-- Empty State -->
    <div v-else class="rounded-2xl border border-dashed border-[#cbd2bd] bg-[#f8f8f4] px-5 py-12 text-center">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e7eadc] text-[#626b4e]"><Icon name="lucide:users-round" class="h-7 w-7" /></span>
      <h3 class="mt-4 text-lg font-bold text-slate-900">Ready for your herd</h3>
      <p class="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">Add all available cows for a full milking, or choose a few cows to start a smaller batch.</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

definePageMeta({
  middleware: 'auth'
})


const toast = useAppToast()
const { fetchCows, isMilkable } = useCows()
const { fetchProduction, bulkAddProduction } = useMilkProduction()

// State
const localDateString = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const localTimeString = () => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}
const currentHour = new Date().getHours()
let defaultSession = 'evening'
if (currentHour >= 4 && currentHour < 11) defaultSession = 'morning'
else if (currentHour >= 11 && currentHour < 16) defaultSession = 'midday'
const entryDate = ref(localDateString())
const sessionType = ref(defaultSession)
const morningTime = ref('')
const middayTime = ref('')
const eveningTime = ref('')
const entries = ref([])
const allCows = ref([])
const dateRecords = ref([])
const selectedCowId = ref('')
const loading = ref(false)
const loadingCows = ref(true)
const loadingDateRecords = ref(false)
const savingCowIds = ref([])
const isSavingAll = ref(false)

// Session visibility computed properties
const showMorning = computed(() => ['morning', 'morning_evening', 'all'].includes(sessionType.value))
const showMidday = computed(() => ['midday', 'all'].includes(sessionType.value))
const showEvening = computed(() => ['evening', 'morning_evening', 'all'].includes(sessionType.value))

// Computed
const todayDate = computed(() => localDateString())

// Filter cows that can produce milk (exclude bulls, calves, dry cows)
const availableCows = computed(() => {
  const addedCowIds = new Set(entries.value.map(e => e.cow_id))
  return allCows.value.filter(cow => 
    isMilkable(cow.status) && !addedCowIds.has(cow.id)
  )
})

const totalMorning = computed(() => {
  return entries.value.reduce((sum, entry) => {
    const val = Number.parseFloat(entry.morning_yield) || 0
    return sum + val
  }, 0)
})

const totalMidday = computed(() => {
  return entries.value.reduce((sum, entry) => {
    const val = Number.parseFloat(entry.midday_yield) || 0
    return sum + val
  }, 0)
})

const totalEvening = computed(() => {
  return entries.value.reduce((sum, entry) => {
    const val = Number.parseFloat(entry.evening_yield) || 0
    return sum + val
  }, 0)
})

const grandTotal = computed(() => {
  return entries.value.reduce((sum, entry) => {
    const morning = Number.parseFloat(entry.morning_yield) || 0
    const midday = Number.parseFloat(entry.midday_yield) || 0
    const evening = Number.parseFloat(entry.evening_yield) || 0
    return sum + morning + midday + evening
  }, 0)
})

// Methods
function calculateTotal(entry) {
  const morning = Number.parseFloat(entry.morning_yield) || 0
  const midday = Number.parseFloat(entry.midday_yield) || 0
  const evening = Number.parseFloat(entry.evening_yield) || 0
  return (morning + midday + evening).toFixed(2)
}

async function loadAllCows() {
  try {
    loadingCows.value = true
    const cows = await fetchCows()
    allCows.value = cows || []
  } catch (err) {
    console.error('Error loading cows:', err)
    toast.error('Failed to load cows')
  } finally {
    loadingCows.value = false
  }
}

async function loadDateRecords() {
  loadingDateRecords.value = true
  try {
    const records = await fetchProduction(entryDate.value)
    dateRecords.value = records || []
  } catch (err) {
    console.error('Error loading date records:', err)
  } finally {
    loadingDateRecords.value = false
  }
}

function createEntryForCow(cow) {
  const existingRecord = dateRecords.value.find(record => record.cow_id === cow.id)
  return {
    id: existingRecord?.id,
    cow_id: cow.id,
    cow_name: cow.name,
    cow_tag_id: cow.tag_id,
    morning_yield: existingRecord?.morning_yield ?? '',
    morning_time: existingRecord?.morning_time ?? '',
    midday_yield: existingRecord?.midday_yield ?? '',
    midday_time: existingRecord?.midday_time ?? '',
    evening_yield: existingRecord?.evening_yield ?? '',
    evening_time: existingRecord?.evening_time ?? '',
    notes: existingRecord?.notes ?? ''
  }
}

async function addCowToEntry() {
  if (!selectedCowId.value) return

  const cow = allCows.value.find(c => c.id === selectedCowId.value)
  if (!cow) return

  // Check if entry already exists
  if (entries.value.some(e => e.cow_id === cow.id)) {
    toast.warning(`${cow.name} is already in the list`)
    return
  }

  entries.value.push(createEntryForCow(cow))

  selectedCowId.value = '' // Reset selection
}

function addAllAvailableCows() {
  const cowsToAdd = [...availableCows.value]
  if (cowsToAdd.length === 0) return
  entries.value.push(...cowsToAdd.map(createEntryForCow))
}

function removeEntry(cowId) {
  entries.value = entries.value.filter(e => e.cow_id !== cowId)
}

function clearEntryList() {
  if (!entries.value.length) return
  if (!window.confirm('Clear all rows from this entry list? Saved cow records will not be changed.')) return
  entries.value = []
}

function prepareRecord(entry) {
  const morning = Number.parseFloat(entry.morning_yield) || 0
  const midday = Number.parseFloat(entry.midday_yield) || 0
  const evening = Number.parseFloat(entry.evening_yield) || 0

  const sessionTime = (amount, visible, existingTime, configuredTime) => {
    if (amount <= 0) return null
    if (visible && configuredTime) return configuredTime
    if (existingTime) return existingTime
    return visible ? localTimeString() : null
  }

  return {
    id: entry.id,
    cow_id: entry.cow_id,
    production_date: entryDate.value,
    morning_yield: morning,
    morning_time: sessionTime(morning, showMorning.value, entry.morning_time, morningTime.value),
    midday_yield: midday,
    midday_time: sessionTime(midday, showMidday.value, entry.midday_time, middayTime.value),
    evening_yield: evening,
    evening_time: sessionTime(evening, showEvening.value, entry.evening_time, eveningTime.value),
    notes: entry.notes || null
  }
}

async function saveSingleEntry(entry) {
  try {
    savingCowIds.value.push(entry.cow_id)

    const morning = Number.parseFloat(entry.morning_yield) || 0
    const midday = Number.parseFloat(entry.midday_yield) || 0
    const evening = Number.parseFloat(entry.evening_yield) || 0

    if (morning === 0 && midday === 0 && evening === 0) {
      toast.warning(`Please enter at least one yield value for ${entry.cow_name}`)
      return
    }

    const record = prepareRecord(entry)
    const result = await bulkAddProduction([record])

    if (result && result.failed > 0) {
       throw new Error(result.errors[0]?.error || 'Failed to save')
    }

    toast.success(`✓ ${entry.cow_name}: ${calculateTotal(entry)}L saved`)
    
    // Remove the entry from the list after successful save (and refresh buffer)
    entries.value = entries.value.filter(e => e.cow_id !== entry.cow_id)
    await loadDateRecords() // Refresh background data
    
  } catch (err) {
    console.error('Error saving entry:', err)
    toast.error(`Failed to save ${entry.cow_name}: ${err.message}`)
  } finally {
    savingCowIds.value = savingCowIds.value.filter(id => id !== entry.cow_id)
  }
}

async function saveAllEntries() {
  if (entries.value.length === 0) return
  
  isSavingAll.value = true
  try {
    const validRecords = []
    
    // Validate all first
    for (const entry of entries.value) {
        const morning = Number.parseFloat(entry.morning_yield) || 0
        const midday = Number.parseFloat(entry.midday_yield) || 0
        const evening = Number.parseFloat(entry.evening_yield) || 0
        
        if (morning > 0 || midday > 0 || evening > 0) {
            validRecords.push(prepareRecord(entry))
        }
    }
    
    if (validRecords.length === 0) {
        toast.warning('No valid entries with data to save')
        return
    }
    
    const result = await bulkAddProduction(validRecords)
    
    if (result) {
        const successCount = result.success || 0
        const failedCount = result.failed || 0
        
        if (successCount > 0) {
            toast.success(`Successfully saved ${successCount} records`)
            
             // Construct set of successful IDs to remove
            const successfulCowIds = new Set(result.results.map(r => r.cow_id))
            entries.value = entries.value.filter(e => !successfulCowIds.has(e.cow_id))
            
            await loadDateRecords()
        }
        
        if (failedCount > 0) {
             toast.error(`Failed to save ${failedCount} records. Check errors.`)
             console.error('Bulk save errors:', result.errors)
        }
    }
    
  } catch (err) {
    console.error('Error in bulk save:', err)
    toast.error('Failed to save entries')
  } finally {
    isSavingAll.value = false
  }
}

// Watch date to refresh records
watch(entryDate, () => {
    void loadDateRecords()
    // Optional: clear entries if date changes? Or keep them?
    // User might want to carry over list to another date? 
    // Usually bulk entry is for TODAY. Let's keep them but warn if data exists?
    // For now, let's reload date records so new additions get correct pre-fill
}, { immediate: true })

// Load cows on mount
onMounted(async () => {
  await loadAllCows()
})
</script>
