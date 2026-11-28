import type { Ref } from 'vue'
import type { MilkProduction, MilkProductionFormData, MilkStats } from '~/types'

export const useMilkProduction = () => {
  const milkProduction: Ref<MilkProduction[]> = ref([])
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  const { getAuthToken } = useClerkAuth()
  const { success, error: showError } = useAppToast()

  const fetchMilkProduction = async (cowId?: string): Promise<MilkProduction[]> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const url = cowId ? `/api/milk-production?cow_id=${cowId}` : '/api/milk-production'
      const response = await $fetch<{ success: boolean; data: MilkProduction[] }>(url, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        milkProduction.value = response.data
        return response.data
      } else {
        throw new Error('Failed to fetch milk production records')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error fetching milk production:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  const createMilkProduction = async (productionData: MilkProductionFormData): Promise<MilkProduction | null> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: MilkProduction }>('/api/milk-production/create', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: productionData
      })

      if (response.success) {
        success('Milk production record created successfully')
        await fetchMilkProduction(productionData.cow_id)
        return response.data
      } else {
        throw new Error('Failed to create milk production record')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error creating milk production:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const getProductionStats = async (): Promise<MilkStats | null> => {
    // TODO: Implement stats API route
    return null
  }

  const bulkCreateProduction = async (_productionData: MilkProductionFormData[]): Promise<MilkProduction[]> => {
    // TODO: Implement bulk create API route
    return []
  }

  return {
    milkProduction,
    loading,
    error,
    fetchMilkProduction,
    createMilkProduction,
    getProductionStats,
    bulkCreateProduction
  }
}
