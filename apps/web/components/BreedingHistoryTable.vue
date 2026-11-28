<template>
  <div class="p-4 bg-white rounded shadow">
    <h3 class="text-lg font-medium mb-2">Breeding History</h3>

    <div v-if="loading" class="py-8 flex justify-center">Loading...</div>
    <div v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</div>

    <div v-if="!loading && !error">
      <div v-if="rows.length === 0" class="p-6 text-sm text-gray-600 border rounded bg-gray-50">No breeding history for the selected cow. Use the <a href="#breeding-form" class="text-indigo-600 hover:underline">Record Breeding</a> form above to add an entry.</div>

      <table v-else class="min-w-full divide-y divide-gray-200 mt-2">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500">Date</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500">Cow</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500">Sire</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500">Method</th>
            <th class="px-4 py-2 text-left text-xs font-medium text-gray-500">Result</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="r in sortedRows" :key="r.id">
                <td class="px-4 py-2 text-sm text-gray-700">{{ new Date(r.attempt_time).toLocaleDateString() }}</td>
                <td class="px-4 py-2 text-sm text-gray-700">{{ r.cow_id || '-' }}</td>
                <td class="px-4 py-2 text-sm text-gray-700">{{ r.sire_name || r.sire_id || '-' }}</td>
                <td class="px-4 py-2 text-sm text-gray-700">{{ r.method || '-' }}</td>
                <td class="px-4 py-2 text-sm text-gray-700">
                  <span v-if="r.result === 'pending'" class="px-2 py-1 text-xs font-semibold rounded bg-yellow-100 text-yellow-800">PENDING</span>
                  <span v-else-if="r.result === 'confirmed'" class="px-2 py-1 text-xs font-semibold rounded bg-green-100 text-green-800">CONFIRMED</span>
                  <span v-else class="px-2 py-1 text-xs font-semibold rounded bg-gray-100 text-gray-700">{{ (r.result || 'OPEN').toUpperCase() }}</span>
                </td>
              </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useBreedingEvents } from '~/composables/useBreedingEvents'

const props = defineProps<{ cowId?: string | null }>()
const { fetchBreedingEvents } = useBreedingEvents()

interface BreedingRow {
  id: string
  attempt_time: string
  sire_id?: string | null
  sire_name?: string | null
  result?: string | null
  notes?: string | null
  cow_id?: string | null
  method?: string | null
}

const rows = ref<BreedingRow[]>([])
const loading = ref(false)
const error = ref<unknown | null>(null)

const errorMessage = computed(() => {
  if (error.value === null) return null
  if (typeof error.value === 'string') return error.value
  if (error.value instanceof Error) return error.value.message
  return String(error.value)
})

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
      attempt_time: e.event_time,
      method: e.method,
      sire_id: e.sire_id,
      sire_name: e.sire_name,
      result: e.result,
      notes: e.notes,
      cow_id: e.cow_id
    }))
  } catch (error_: unknown) {
    if (error_ instanceof Error) error.value = error_.message
    else error.value = String(error_)
    rows.value = []
  } finally {
    loading.value = false
  }
}

watch(() => props.cowId, () => {
  fetchHistory()
}, { immediate: true })

const sortedRows = computed(() => {
  return [...rows.value].sort((a, b) => new Date(b.attempt_time).getTime() - new Date(a.attempt_time).getTime())
})
</script>
