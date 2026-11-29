import type { Ref } from 'vue'
import type { HealthRecord, HealthRecordFormData, HealthRecordWithCow } from '~/types'

type HealthRecordEvent = HealthRecord & {
  cow_name?: string
  cow_tag_id?: string | null
  next_due_date?: string | null
  cows?: HealthRecordWithCow['cows']
}

export const useHealthRecords = () => {
  const healthRecords: Ref<HealthRecordEvent[]> = ref([])
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  let hasFetchedRecords = false
  const { getAuthToken } = useClerkAuth()
  const { success, error: showError } = useAppToast()

  const fetchHealthRecords = async (cowId?: string): Promise<HealthRecord[]> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const url = cowId ? `/api/health-records?cow_id=${cowId}` : '/api/health-records'
      const response = await $fetch<{ success: boolean; data: HealthRecord[] }>(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        healthRecords.value = response.data
        hasFetchedRecords = !cowId
        return response.data
      } else {
        throw new Error('Failed to fetch health records')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      hasFetchedRecords = false
      showError(error.value)
      console.error('Error fetching health records:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  const createHealthRecord = async (recordData: HealthRecordFormData): Promise<HealthRecord | null> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: HealthRecord }>('/api/health-records/create', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: recordData
      })

      if (response.success) {
        success('Health record created successfully')
        healthRecords.value = [response.data, ...healthRecords.value.filter(record => record.id !== response.data.id)]
        return response.data
      } else {
        throw new Error('Failed to create health record')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error creating health record:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const updateHealthRecord = async (id: string, updates: Partial<HealthRecordFormData> & { next_checkup_date?: string | null }): Promise<HealthRecord | null> => {
    try {
      loading.value = true
      error.value = null
      const token = await getAuthToken()
      if (!token) throw new Error('Authentication required')

      const response = await $fetch<{ success: boolean; data: HealthRecord }>(`/api/health-records/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: updates
      })
      healthRecords.value = healthRecords.value.map(record => record.id === id
        ? { ...record, ...response.data, cow_name: record.cow_name, cow_tag_id: record.cow_tag_id }
        : record)
      success('Health record updated successfully')
      return response.data
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error updating health record:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const deleteHealthRecord = async (id: string): Promise<boolean> => {
    try {
      const token = await getAuthToken()
      if (!token) throw new Error('Authentication required')
      await $fetch(`/api/health-records/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      healthRecords.value = healthRecords.value.filter(record => record.id !== id)
      success('Health record deleted successfully')
      return true
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error deleting health record:', err)
      return false
    }
  }

  const loadHealthRecordsIfNeeded = async () => {
    if (!hasFetchedRecords) await fetchHealthRecords()
  }

  const withCowDetails = (record: HealthRecord): HealthRecordEvent => {
    const row = record as HealthRecord & { cow_name?: string; cow_tag_id?: string | null }
    return {
      ...record,
      next_due_date: record.next_checkup_date || null,
      cows: { id: record.cow_id, name: row.cow_name || 'Unknown', tag_id: row.cow_tag_id || '' }
    }
  }

  const getOverdueVaccinations = async (): Promise<HealthRecordEvent[]> => {
    await loadHealthRecordsIfNeeded()
    const date = new Date()
    const today = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    return healthRecords.value.filter(record =>
      record.next_checkup_date && record.next_checkup_date.slice(0, 10) < today
    ).map(withCowDetails)
  }

  const getUpcomingEvents = async (): Promise<HealthRecordEvent[]> => {
    await loadHealthRecordsIfNeeded()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const horizon = new Date(today)
    horizon.setDate(horizon.getDate() + 30)
    return healthRecords.value.filter((record) => {
      if (!record.next_checkup_date) return false
      const date = new Date(`${record.next_checkup_date.slice(0, 10)}T00:00:00`)
      return date >= today && date <= horizon
    }).map(withCowDetails)
  }

  const getOverdueCheckups = async (): Promise<HealthRecordEvent[]> => {
    return getOverdueVaccinations()
  }

  return {
    healthRecords,
    loading,
    error,
    fetchHealthRecords,
    addHealthRecord: createHealthRecord,
    createHealthRecord,
    updateHealthRecord,
    deleteHealthRecord,
    getUpcomingEvents,
    getOverdueCheckups,
    getOverdueVaccinations
  }
}
