import type { Ref } from 'vue'
import type { Cow } from '~/types'
import { getErrorMessage } from '~/utils/errorHandler'

interface BreedingCompatibility {
  compatible: boolean
  riskLevel: 'high' | 'low'
  reason: string
}

interface GeneticProfile {
  cow: Partial<Cow>
  sire: Partial<Cow> | null
  dam: Partial<Cow> | null
  offspringCount: number
}

interface BreedingRecommendation extends Partial<Cow> {
  score: number
  reasons: string[]
}

export const useGeneticsService = () => {
  const loading: Ref<boolean> = ref(false)
  const error: Ref<string | null> = ref(null)
  const { getAuthToken } = useClerkAuth()
  const { error: showError } = useAppToast()

  const checkBreedingCompatibility = async (cowId: string, partnerId: string): Promise<BreedingCompatibility | null> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: BreedingCompatibility }>(`/api/genetics/compatibility?cowId=${cowId}&partnerId=${partnerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        return response.data
      } else {
        throw new Error('Failed to check breeding compatibility')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error checking breeding compatibility:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const getGeneticProfile = async (cowId: string): Promise<GeneticProfile | null> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: GeneticProfile }>(`/api/genetics/profile?cowId=${cowId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        return response.data
      } else {
        throw new Error('Failed to get genetic profile')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error getting genetic profile:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  const getBreedingRecommendations = async (cowId: string): Promise<BreedingRecommendation[]> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: BreedingRecommendation[] }>(`/api/genetics/recommendations?cowId=${cowId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.success) {
        return response.data
      } else {
        throw new Error('Failed to get breeding recommendations')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error getting breeding recommendations:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    error,
    checkBreedingCompatibility,
    getGeneticProfile,
    getBreedingRecommendations
  }
}
