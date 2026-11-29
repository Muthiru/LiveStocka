export interface ReportsDateRange {
  from: string
  to: string
  cowId?: string | null
}

export interface ReportsAnalytics {
  overview: {
    herd_size: number
    active_cows: number
    milk_total: number
    breeding_attempts: number
    overdue_checks: number
    cows_with_milk_records: number
  }
  milkTrend: { date: string; total: number; morning: number; midday: number; evening: number; cows_recorded: number }[]
  reproductionTrend: { date: string; heats: number; attempts: number }[]
  breedingMethods: { method: string; count: number }[]
  pregnancyOutcomes: { result: string; count: number }[]
  healthTypes: { record_type: string; count: number }[]
  healthFollowUps: {
    id: string
    cow_id: string
    cow_name: string
    cow_tag_id: string | null
    title: string | null
    record_type: string
    due_date: string
  }[]
}

export const useReports = () => {
  const { getAuthToken } = useClerkAuth()
  const { error: showError } = useAppToast()

  const fetchAnalytics = async (range: ReportsDateRange): Promise<ReportsAnalytics> => {
    const token = await getAuthToken()
    if (!token) throw new Error('Authentication required')

    try {
      const response = await $fetch<{ success: boolean; data: ReportsAnalytics }>('/api/reports', {
        headers: { Authorization: `Bearer ${token}` },
        query: { from: range.from, to: range.to, ...(range.cowId ? { cowId: range.cowId } : {}) }
      })
      if (!response.success) throw new Error('Failed to load reports analytics')
      return response.data
    } catch (error) {
      const message = getErrorMessage(error)
      showError(message)
      throw error
    }
  }

  return { fetchAnalytics }
}
