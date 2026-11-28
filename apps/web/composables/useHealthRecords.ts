import type { Ref } from 'vue'
import type { HealthRecord, HealthRecordFormData } from '~/types'

export const useHealthRecords = () => {
  const healthRecords: Ref<HealthRecord[]> = ref([])
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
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
        return response.data
      } else {
        throw new Error('Failed to fetch health records')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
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
        await fetchHealthRecords(recordData.cow_id)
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

  const updateHealthRecord = async (_id: string, _updates: Partial<HealthRecordFormData>): Promise<HealthRecord | null> => {
    // TODO: Implement update API route
    console.warn('Update health record not yet implemented')
    return null
  }

  const deleteHealthRecord = async (_id: string): Promise<boolean> => {
    // TODO: Implement delete API route
    console.warn('Delete health record not yet implemented')
    return false
  }

  const getUpcomingEvents = async (): Promise<unknown[]> => {
    // TODO: Implement upcoming events API route
    return []
  }

  const getOverdueCheckups = async (): Promise<unknown[]> => {
    // TODO: Implement overdue checkups API route
    return []
  }

  return {
    healthRecords,
    loading,
    error,
    fetchHealthRecords,
    createHealthRecord,
    updateHealthRecord,
    deleteHealthRecord,
    getUpcomingEvents,
    getOverdueCheckups
  }
}
