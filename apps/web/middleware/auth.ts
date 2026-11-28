/**
 * Protect pages that require an authenticated Clerk session.
 * Clerk initializes asynchronously, so wait for its first auth state before
 * deciding whether to redirect.
 */
export default defineNuxtRouteMiddleware(async () => {
  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded.value) {
    await new Promise<void>((resolve) => {
      const stop = watch(isLoaded, (loaded) => {
        if (!loaded) return
        stop()
        resolve()
      })
    })
  }

  if (!isSignedIn.value) {
    return navigateTo('/auth/sign-in')
  }
})
