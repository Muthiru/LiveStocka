/**
 * Auth Redirect Middleware
 * Redirects authenticated users away from login/register pages
 */

export default defineNuxtRouteMiddleware((_to, _from) => {
  const clerk = useClerk()
  
  // If user is already authenticated, redirect to dashboard
  if (clerk.value?.loaded && clerk.value?.user) {
    return navigateTo('/')
  }
})
