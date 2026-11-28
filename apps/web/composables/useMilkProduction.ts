import type { Ref } from 'vue'
import type { MilkProduction, MilkProductionFormData, MilkStats } from '~/types'

type BulkMilkProductionInput = MilkProductionFormData & { id?: string }
type BulkMilkProductionResult = {
  success: number
  failed: number
  results: { cow_id: string; id?: string }[]
  errors: { cow_id: string; error: string }[]
}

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

  const fetchProduction = async (productionDate?: string): Promise<MilkProduction[]> => {
    const records = await fetchMilkProduction()
    return productionDate
      ? records.filter(record => String(record.production_date).slice(0, 10) === productionDate)
      : records
  }

  const bulkAddProduction = async (productionData: BulkMilkProductionInput[]): Promise<BulkMilkProductionResult> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')

    const results: BulkMilkProductionResult['results'] = []
    const errors: BulkMilkProductionResult['errors'] = []
    const batchSize = 5

    for (let index = 0; index < productionData.length; index += batchSize) {
      const batch = productionData.slice(index, index + batchSize)
      await Promise.all(batch.map(async (record) => {
        const { id, ...body } = record
        try {
          const response = await $fetch<{ success: boolean; data: MilkProduction }>(
            id ? `/api/milk-production/${id}` : '/api/milk-production/create',
            {
              method: id ? 'PATCH' : 'POST',
              headers: { Authorization: `Bearer ${token}` },
              body
            }
          )
          if (!response.success) throw new Error('The record was not saved')
          results.push({ cow_id: record.cow_id, id: response.data.id })
        } catch (err) {
          errors.push({ cow_id: record.cow_id, error: getErrorMessage(err) })
        }
      }))
    }

    return { success: results.length, failed: errors.length, results, errors }
  }

  return {
    milkProduction,
    loading,
    error,
    fetchMilkProduction,
    fetchProduction,
    createMilkProduction,
    getProductionStats,
    bulkCreateProduction: bulkAddProduction,
    bulkAddProduction
  }
}
