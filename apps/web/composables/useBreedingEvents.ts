import { getErrorMessage } from '~/utils/errorHandler'
import { useClerkAuth } from './useClerkAuth'
import { useAppToast } from './useAppToast'

/**
 * Breeding events composable for LiveStocka
 * Handles breeding event operations via Vercel API routes
 */

export interface BreedingEvent {
  id: string
  cow_id: string
  sire_id: string
  attempt_time: string
  notes?: string
  result: string
  created_at: string
  cow_name?: string
  sire_name?: string
}

export const useBreedingEvents = () => {
  const { getAuthToken } = useClerkAuth()
  const { success, error: showError } = useAppToast()

  const breedingEvents = ref<BreedingEvent[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Fetch all breeding events for the current user's farm
   */
  const fetchBreedingEvents = async () => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: BreedingEvent[] }>('/api/breeding', {
        headers: { 
          Authorization: `Bearer ${token}` 
        }
      })

      breedingEvents.value = response.data || []
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error fetching breeding events:', err)
    } finally {
      loading.value = false
    }
  }

  /**
   * Create a new breeding event
   * @param eventData - Breeding event data
   */
  const createBreedingEvent = async (eventData: {
    cow_id: string
    sire_id: string
    attempt_time: string
    notes?: string
  }) => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: BreedingEvent }>('/api/breeding/create', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: eventData
      })

      if (response.success) {
        success('Breeding event created successfully')
        // Refresh the list to get the new event
        await fetchBreedingEvents()
        return response.data
      } else {
        throw new Error('Failed to create breeding event')
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error creating breeding event:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Add a breeding event to the local state (optimistic update)
   * @param event - Breeding event to add
   */
  const addBreedingEvent = (event: BreedingEvent) => {
    breedingEvents.value.unshift(event)
  }

  return {
    breedingEvents,
    loading,
    error,
    fetchBreedingEvents,
    createBreedingEvent,
    addBreedingEvent
  }
}
