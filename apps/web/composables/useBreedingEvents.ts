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
  sire_id: string | null
  sire_breed?: string | null
  heat_event_id?: string | null
  attempt_time: string
  method?: string | null
  semen_batch?: string | null
  technician?: string | null
  bcs?: number | null
  cost?: number | null
  notes?: string
  result: string
  created_at: string
  cow_name?: string
  sire_name?: string
}

export interface HeatEvent {
  id: string
  cow_id: string
  cow_name?: string
  event_time: string
}

export interface CreateBreedingAttempt {
  cow_id: string
  heat_event_id?: string | null
  sire_id?: string | null
  sire_breed?: string | null
  attempt_time?: string
  method?: string
  semen_batch?: string | null
  technician?: string | null
  bcs?: number | null
  cost?: number | null
  notes?: string | null
}

export interface ActiveBreedingWindow {
  heat_event_id: string
  cow_id: string
  cow_name: string
  status: 'upcoming' | 'open' | 'closing'
  window_start: string
  window_end: string
  event_time: string
}

export interface BreedingFollowUps {
  pregnancyChecks: { id: string; cow_id: string; cow_name: string; due_in: string }[]
  expectedHeats: { id: string; cow_id: string; cow_name: string; expected_at: string }[]
}

export const useBreedingEvents = () => {
  const { getAuthToken } = useClerkAuth()
  const { success, error: showError } = useAppToast()
  const breedingHistoryRefreshKey = useState('breeding-history-refresh', () => 0)

  const breedingEvents = ref<BreedingEvent[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * Fetch all breeding events for the current user's farm
   */
  const fetchBreedingEvents = async (cowId?: string): Promise<BreedingEvent[]> => {
    try {
      loading.value = true
      error.value = null

      const token = await getAuthToken()
      if (!token) {
        throw new Error('Authentication required')
      }

      const response = await $fetch<{ success: boolean; data: BreedingEvent[] }>('/api/breeding', {
        headers: { Authorization: `Bearer ${token}` },
        query: cowId ? { cowId } : undefined
      })

      breedingEvents.value = response.data || []
      return breedingEvents.value
    } catch (err) {
      error.value = getErrorMessage(err)
      showError(error.value)
      console.error('Error fetching breeding events:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Create a new breeding event
   * @param eventData - Breeding event data
   */
  const createBreedingEvent = async (eventData: CreateBreedingAttempt) => {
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
        // Refresh visible history after the attempt is persisted. A refresh
        // failure must not make the successful create look like a failed save.
        breedingHistoryRefreshKey.value += 1
        try {
          await fetchBreedingEvents()
        } catch {
          // fetchBreedingEvents already reports the refresh error.
        }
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

  const fetchHeatEvents = async (cowId?: string): Promise<HeatEvent[]> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const response = await $fetch<{ success: boolean; data: HeatEvent[] }>('/api/heat-events', {
      headers: { Authorization: `Bearer ${token}` },
      query: cowId ? { cowId } : undefined
    })
    return response.data || []
  }

  const fetchBulls = async (): Promise<{ id: string; name: string; tag_id?: string | null }[]> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const response = await $fetch<{ success: boolean; data: { id: string; name: string; tag_id?: string | null }[] }>('/api/cows', {
      headers: { Authorization: `Bearer ${token}` },
      query: { status: 'bull' }
    })
    return response.data || []
  }

  const createHeatEvent = async (data: {
    cow_id: string
    signs: string[]
    event_time: string
    intensity: string
    detected_by: string
    notes: string
  }): Promise<HeatEvent> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const eventTimestamp = new Date(data.event_time)
    if (Number.isNaN(eventTimestamp.getTime())) throw new Error('Enter a valid heat detection time')
    const response = await $fetch<{ success: boolean; data: HeatEvent }>('/api/heat-events/create', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { ...data, event_date: data.event_time.slice(0, 10), event_time: eventTimestamp.toISOString() }
    })
    if (!response.success) throw new Error('Failed to record heat event')
    success('Heat event recorded successfully')
    return response.data
  }

  const fetchActiveBreedingWindows = async (): Promise<ActiveBreedingWindow[]> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const response = await $fetch<{ success: boolean; data: ActiveBreedingWindow[] }>('/api/breeding/active-windows', {
      headers: { Authorization: `Bearer ${token}` }
    })
    return response.data || []
  }

  const fetchBreedingFollowUps = async (): Promise<BreedingFollowUps> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')
    const response = await $fetch<{ success: boolean; data: BreedingFollowUps }>('/api/breeding/upcoming-events', {
      headers: { Authorization: `Bearer ${token}` }
    })
    return response.data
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
    breedingHistoryRefreshKey,
    createBreedingEvent,
    fetchHeatEvents,
    fetchBulls,
    createHeatEvent,
    fetchActiveBreedingWindows,
    fetchBreedingFollowUps,
    addBreedingEvent
  }
}
