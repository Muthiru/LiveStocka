/**
 * Clerk authentication composable for LiveStocka
 */
export const useClerkAuth = () => {
  const clerk = useClerk()
  const { isLoaded, isSignedIn, getToken: clerkGetToken } = useAuth()
  const { error: showError } = useAppToast()

  const waitForClerk = async (): Promise<boolean> => {
    if (isLoaded.value) return true

    return new Promise((resolve) => {
      let stopWatching = () => {}
      const timeout = setTimeout(() => {
        stopWatching()
        resolve(false)
      }, 15000)

      stopWatching = watch(isLoaded, (loaded) => {
        if (!loaded) return
        clearTimeout(timeout)
        stopWatching()
        resolve(true)
      })
    })
  }

  /**
   * Get the current authentication token
   * @returns Promise<string | null> - JWT token or null if not authenticated
   */
  const getAuthToken = async (): Promise<string | null> => {
    try {
      // Clerk can restore the session asynchronously after an OAuth redirect.
      // Wait for initialization instead of treating that short window as a
      // signed-out state and showing an Authentication required toast.
      if (!await waitForClerk() || !isSignedIn.value) {
        return null
      }
      const token = await clerkGetToken.value()
      return token || null
    } catch (error) {
      console.error('Error getting auth token:', error)
      showError('Failed to get authentication token')
      return null
    }
  }

  /**
   * Get the current user's farm_id from Clerk custom claims
   * @returns string | null - farm_id or null if not available
   */
  const getFarmId = (): string | null => {
    if (!clerk.value?.user) {
      return null
    }
    
    // farm_id should be set as a custom claim in Clerk
    const farmId = clerk.value.user.publicMetadata?.farmId as string | undefined
    return farmId || null
  }

  /**
   * Check if user is authenticated
   * @returns boolean - true if authenticated
   */
  const isAuthenticated = (): boolean => {
    return clerk.value?.user !== null && clerk.value?.user !== undefined
  }

  /**
   * Get current user information
   * @returns object with user details or null
   */
  const getCurrentUser = () => {
    if (!clerk.value?.user) {
      return null
    }

    return {
      id: clerk.value.user.id,
      email: clerk.value.user.primaryEmailAddress?.emailAddress,
      firstName: clerk.value.user.firstName,
      lastName: clerk.value.user.lastName,
      farmId: getFarmId()
    }
  }

  return {
    clerk,
    getAuthToken,
    getFarmId,
    isAuthenticated,
    getCurrentUser
  }
}
