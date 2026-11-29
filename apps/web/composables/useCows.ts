import type { Ref } from 'vue'
import type { Cow, CowFormData } from '~/types'
import { getCowStatusColor } from '~/utils/statusHelpers'

interface FetchCowsParams {
  limit?: number | null
  status?: string | null
  orderBy?: string
  includeExternal?: boolean
}

export interface LinkCowParentInput {
  role: 'sire' | 'dam'
  parent_id?: string
  is_external?: boolean
  name?: string
  external_reference?: string | null
  breed?: string | null
}

const cowStatuses = [
  { value: 'active', label: 'Active' },
  { value: 'dry', label: 'Dry' },
  { value: 'bull', label: 'Bull' },
  { value: 'sold', label: 'Sold' },
  { value: 'deceased', label: 'Deceased' }
]

export const useCows = () => {
  const cows: Ref<Cow[]> = ref([])
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  const { getAuthToken } = useClerkAuth()
  const { success, error: showError } = useAppToast()

  const fetchCows = async (params: FetchCowsParams = {}): Promise<Cow[]> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: Cow[] }>('/api/cows', {
        headers: { Authorization: `Bearer ${token}` },
        query: params.includeExternal ? { includeExternal: 'true' } : undefined
      })

      if (response.success) {
        cows.value = response.data
        return response.data
      } else {
        throw new Error('Failed to fetch cows')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error fetching cows:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  const fetchCowsPaginated = async ({
    page = 1,
    pageSize = 10,
    search = '',
    status = '',
    breed = ''
  }: {
    page?: number
    pageSize?: number
    search?: string
    status?: string
    breed?: string
  } = {}): Promise<{ data: Cow[]; count: number }> => {
    const token = await getAuthToken()
    if (!token) {
      throw new Error('Authentication required')
    }

    const response = await $fetch<{ success: boolean; data: Cow[]; count: number }>('/api/cows', {
      headers: { Authorization: `Bearer ${token}` },
      query: { page, pageSize, search, status, breed }
    })

    if (!response.success) {
      throw new Error('Failed to fetch cows')
    }

    cows.value = response.data
    return { data: response.data, count: response.count }
  }

  const getCow = async (id: string): Promise<Cow | null> => {
    try {
      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: Cow }>(`/api/cows/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        return response.data
      } else {
        throw new Error('Failed to fetch cow')
      }
    } catch (err) {
      console.error('Error fetching cow:', err)
      return null
    }
  }

  const createCow = async (cowData: CowFormData): Promise<Cow | null> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: Cow }>('/api/cows/create', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: cowData
      })

      if (response.success) {
        success('Cow created successfully')
        await fetchCows()
        return response.data
      } else {
        throw new Error('Failed to create cow')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error creating cow:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const updateCow = async (id: string, updates: Partial<CowFormData>): Promise<Cow | null> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')

    const response = await $fetch<{ success: boolean; data: Cow }>(`/api/cows/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: updates
    })

    if (!response.success) throw new Error('Failed to update cow')
    return response.data
  }

  const linkCowParent = async (cowId: string, input: LinkCowParentInput): Promise<void> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const response = await $fetch<{ success: boolean }>(`/api/cows/${encodeURIComponent(cowId)}/parents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: input
    })
    if (!response.success) throw new Error('Unable to link this parent')
  }

  const deleteCow = async (id: string): Promise<boolean> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')

    const response = await $fetch<{ success: boolean }>(`/api/cows/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    })

    if (!response.success) throw new Error('Failed to delete cow')
    await fetchCows()
    return true
  }

  const getCowById = async (id: string): Promise<Cow | null> => {
    return getCow(id)
  }

  const isMilkable = (status: string): boolean => {
    return ['active', 'dry'].includes(status)
  }

  return {
    cows,
    loading,
    error,
    fetchCows,
    fetchCowsPaginated,
    cowStatuses,
    getStatusClass: getCowStatusColor,
    getCow,
    getCowById,
    createCow,
    updateCow,
    linkCowParent,
    deleteCow,
    isMilkable
  }
}
