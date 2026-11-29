import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useBreedingEvents, type BreedingEvent, type HeatEvent } from '~/composables/useBreedingEvents'

const mocks = vi.hoisted(() => ({
  getAuthToken: vi.fn<() => Promise<string | null>>(),
  success: vi.fn<(message: string) => void>(),
  showError: vi.fn<(message: string) => void>()
}))

vi.mock('~/composables/useClerkAuth', () => ({
  useClerkAuth: () => ({ getAuthToken: mocks.getAuthToken })
}))

vi.mock('~/composables/useAppToast', () => ({
  useAppToast: () => ({ success: mocks.success, error: mocks.showError })
}))

const attempt: BreedingEvent = {
  id: 'attempt-1',
  cow_id: 'cow-1',
  sire_id: 'bull-1',
  attempt_time: '2026-11-29T10:00:00.000Z',
  result: 'pending',
  created_at: '2026-11-29T10:00:00.000Z'
}

const heat: HeatEvent = {
  id: 'heat-1',
  cow_id: 'cow-1',
  event_time: '2026-11-29T08:00:00.000Z'
}

const getFetchMock = () => global.$fetch as unknown as ReturnType<typeof vi.fn>

function createComposable() {
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('useState', (_key: string, initialValue: () => number) => ref(initialValue()))
  return useBreedingEvents()
}

describe('useBreedingEvents', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
    vi.stubGlobal('ref', ref)
    vi.stubGlobal('useState', (_key: string, initialValue: () => number) => ref(initialValue()))
    vi.stubGlobal('$fetch', vi.fn())
    mocks.getAuthToken.mockResolvedValue('test-token')
  })

  it('exposes state and methods for breeding activity', () => {
    const composable = createComposable()
    expect(composable.breedingEvents.value).toEqual([])
    expect(composable.loading.value).toBe(false)
    expect(composable.error.value).toBeNull()
    expect(composable.breedingHistoryRefreshKey.value).toBe(0)
    expect(composable.fetchBreedingEvents).toEqual(expect.any(Function))
    expect(composable.createBreedingEvent).toEqual(expect.any(Function))
    expect(composable.addBreedingEvent).toEqual(expect.any(Function))
  })

  it('loads breeding attempts and passes an optional cow filter', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: true, data: [attempt] })

    await expect(composable.fetchBreedingEvents('cow-1')).resolves.toEqual([attempt])
    expect(composable.breedingEvents.value).toEqual([attempt])
    expect(getFetchMock()).toHaveBeenCalledWith('/api/breeding', {
      headers: { Authorization: 'Bearer test-token' },
      query: { cowId: 'cow-1' }
    })
    expect(composable.loading.value).toBe(false)
  })

  it('loads all breeding attempts without a cow filter', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: true, data: null })

    await expect(composable.fetchBreedingEvents()).resolves.toEqual([])
    expect(getFetchMock()).toHaveBeenCalledWith('/api/breeding', {
      headers: { Authorization: 'Bearer test-token' },
      query: undefined
    })
  })

  it('reports and rethrows a breeding history request failure', async () => {
    const composable = createComposable()
    const failure = new Error('History unavailable')
    getFetchMock().mockRejectedValue(failure)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(composable.fetchBreedingEvents()).rejects.toBe(failure)
    expect(composable.error.value).toBe('History unavailable')
    expect(mocks.showError).toHaveBeenCalledWith('History unavailable')
    expect(composable.loading.value).toBe(false)
    consoleError.mockRestore()
  })

  it('requires authentication when loading breeding history', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(composable.fetchBreedingEvents()).rejects.toThrow('Authentication required')
    expect(composable.error.value).toBe('Authentication required')
    expect(mocks.showError).toHaveBeenCalledWith('Authentication required')
    expect(getFetchMock()).not.toHaveBeenCalled()
  })

  it('creates an attempt, reports success, refreshes history, and increments its key', async () => {
    const composable = createComposable()
    getFetchMock()
      .mockResolvedValueOnce({ success: true, data: attempt })
      .mockResolvedValueOnce({ success: true, data: [attempt] })

    await expect(composable.createBreedingEvent({ cow_id: 'cow-1', sire_id: 'bull-1' })).resolves.toEqual(attempt)
    expect(mocks.success).toHaveBeenCalledWith('Breeding event created successfully')
    expect(composable.breedingHistoryRefreshKey.value).toBe(1)
    expect(composable.breedingEvents.value).toEqual([attempt])
    expect(getFetchMock()).toHaveBeenNthCalledWith(1, '/api/breeding/create', expect.objectContaining({ method: 'POST' }))
    expect(composable.loading.value).toBe(false)
  })

  it('keeps a successful save successful if refreshing history fails', async () => {
    const composable = createComposable()
    getFetchMock()
      .mockResolvedValueOnce({ success: true, data: attempt })
      .mockRejectedValueOnce(new Error('Refresh failed'))
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(composable.createBreedingEvent({ cow_id: 'cow-1', sire_id: 'bull-1' })).resolves.toEqual(attempt)
    expect(composable.breedingHistoryRefreshKey.value).toBe(1)
    expect(mocks.success).toHaveBeenCalledWith('Breeding event created successfully')
    expect(mocks.showError).toHaveBeenCalledWith('Refresh failed')
  })

  it('reports a create response that is not successful', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: false, data: attempt })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(composable.createBreedingEvent({ cow_id: 'cow-1' })).rejects.toThrow('Failed to create breeding event')
    expect(composable.error.value).toBe('Failed to create breeding event')
    expect(mocks.showError).toHaveBeenCalledWith('Failed to create breeding event')
    expect(composable.loading.value).toBe(false)
  })

  it('requires authentication before creating an attempt', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(composable.createBreedingEvent({ cow_id: 'cow-1' })).rejects.toThrow('Authentication required')
    expect(getFetchMock()).not.toHaveBeenCalled()
  })

  it('loads heat events for a selected cow', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: true, data: [heat] })

    await expect(composable.fetchHeatEvents('cow-1')).resolves.toEqual([heat])
    expect(getFetchMock()).toHaveBeenCalledWith('/api/heat-events', {
      headers: { Authorization: 'Bearer test-token' },
      query: { cowId: 'cow-1' }
    })
  })

  it('requires authentication before loading heat events', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)

    await expect(composable.fetchHeatEvents()).rejects.toThrow('Authentication required')
    expect(getFetchMock()).not.toHaveBeenCalled()
  })

  it('loads herd bulls', async () => {
    const bulls = [{ id: 'bull-1', name: 'Sire One', tag_id: 'B-1' }]
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: true, data: bulls })

    await expect(composable.fetchBulls()).resolves.toEqual(bulls)
    expect(getFetchMock()).toHaveBeenCalledWith('/api/cows', {
      headers: { Authorization: 'Bearer test-token' },
      query: { status: 'bull' }
    })
  })

  it('requires authentication before loading bulls', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)

    await expect(composable.fetchBulls()).rejects.toThrow('Authentication required')
    expect(getFetchMock()).not.toHaveBeenCalled()
  })

  it('records heat with a normalized timestamp and date', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: true, data: heat })
    const input = {
      cow_id: 'cow-1', signs: ['standing'], event_time: '2026-11-29T08:00:00+02:00',
      intensity: 'strong', detected_by: 'farmer', notes: 'Observed'
    }

    await expect(composable.createHeatEvent(input)).resolves.toEqual(heat)
    expect(getFetchMock()).toHaveBeenCalledWith('/api/heat-events/create', expect.objectContaining({
      method: 'POST',
      body: { ...input, event_date: '2026-11-29', event_time: '2026-11-29T06:00:00.000Z' }
    }))
    expect(mocks.success).toHaveBeenCalledWith('Heat event recorded successfully')
  })

  it('rejects an invalid heat timestamp before making a request', async () => {
    const composable = createComposable()

    await expect(composable.createHeatEvent({
      cow_id: 'cow-1', signs: [], event_time: 'invalid', intensity: 'moderate', detected_by: '', notes: ''
    })).rejects.toThrow('Enter a valid heat detection time')
    expect(getFetchMock()).not.toHaveBeenCalled()
  })

  it('requires authentication before recording heat', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)

    await expect(composable.createHeatEvent({
      cow_id: 'cow-1', signs: [], event_time: '2026-11-29T08:00:00Z', intensity: 'moderate', detected_by: '', notes: ''
    })).rejects.toThrow('Authentication required')
  })

  it('rejects an unsuccessful heat response', async () => {
    const composable = createComposable()
    getFetchMock().mockResolvedValue({ success: false, data: heat })

    await expect(composable.createHeatEvent({
      cow_id: 'cow-1', signs: [], event_time: '2026-11-29T08:00:00Z', intensity: 'moderate', detected_by: '', notes: ''
    })).rejects.toThrow('Failed to record heat event')
  })

  it('loads active breeding windows and follow-ups', async () => {
    const composable = createComposable()
    const windows = [{ heat_event_id: 'heat-1', cow_id: 'cow-1', cow_name: 'Daisy', status: 'open', window_start: '', window_end: '', event_time: '' }]
    const followUps = { pregnancyChecks: [], expectedHeats: [] }
    getFetchMock()
      .mockResolvedValueOnce({ success: true, data: windows })
      .mockResolvedValueOnce({ success: true, data: followUps })

    await expect(composable.fetchActiveBreedingWindows()).resolves.toEqual(windows)
    await expect(composable.fetchBreedingFollowUps()).resolves.toEqual(followUps)
    expect(getFetchMock()).toHaveBeenNthCalledWith(1, '/api/breeding/active-windows', expect.any(Object))
    expect(getFetchMock()).toHaveBeenNthCalledWith(2, '/api/breeding/upcoming-events', expect.any(Object))
  })

  it('requires authentication before loading breeding windows or follow-ups', async () => {
    const composable = createComposable()
    mocks.getAuthToken.mockResolvedValue(null)

    await expect(composable.fetchActiveBreedingWindows()).rejects.toThrow('Authentication required')
    await expect(composable.fetchBreedingFollowUps()).rejects.toThrow('Authentication required')
  })

  it('adds an attempt to the start of local history', () => {
    const composable = createComposable()
    const laterAttempt = { ...attempt, id: 'attempt-2' }
    composable.breedingEvents.value = [attempt]

    composable.addBreedingEvent(laterAttempt)
    expect(composable.breedingEvents.value).toEqual([laterAttempt, attempt])
  })
})
