<template>
  <main class="min-h-screen bg-[#fbfaf7] lg:grid lg:grid-cols-2">
    <section class="relative isolate overflow-hidden border-b border-stone-200 bg-[#f3f1e9] px-6 py-10 text-slate-900 sm:px-10 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:border-b-0 lg:border-r lg:px-14 lg:py-12 xl:px-20">
      <div class="pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#e3dfd2]/70 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-32 -left-20 -z-10 h-96 w-96 rounded-full bg-[#e9e5d9]/80 blur-3xl" />

      <NuxtLink to="/" class="inline-flex w-fit items-center gap-3 rounded-full border border-stone-200 bg-white/80 px-4 py-2.5 text-sm font-semibold tracking-wide text-slate-900 shadow-sm transition hover:bg-white">
        <IconsCowHeadIcon class="h-6 w-6" />
        LiveStocka
      </NuxtLink>

      <div class="mx-auto w-full max-w-xl py-12 lg:mx-0 lg:py-16">
        <p class="text-sm font-semibold uppercase tracking-[0.24em] text-[#73785b]">Your farm, in good hands</p>
        <h1 class="mt-5 text-4xl font-bold tracking-tight text-[#24251f] sm:text-5xl xl:text-6xl">A clearer view of your herd.</h1>
        <p class="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
          Keep the everyday work of livestock management organized, from health records to breeding and milk production.
        </p>

        <ul class="mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3" aria-label="LiveStocka features">
          <li class="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/75 p-4 shadow-sm">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceee5] text-[#68724f]">
              <Icon name="lucide:heart-pulse" class="h-5 w-5" />
            </span>
            <span class="text-sm font-medium text-slate-800">Health tracking</span>
          </li>
          <li class="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/75 p-4 shadow-sm">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceee5] text-[#68724f]">
              <Icon name="lucide:milk" class="h-5 w-5" />
            </span>
            <span class="text-sm font-medium text-slate-800">Milk records</span>
          </li>
          <li class="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/75 p-4 shadow-sm">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceee5] text-[#68724f]">
              <Icon name="lucide:git-branch" class="h-5 w-5" />
            </span>
            <span class="text-sm font-medium text-slate-800">Breeding history</span>
          </li>
        </ul>
      </div>

      <p class="hidden text-xs text-slate-500 lg:block">Simple tools for better-informed farm decisions.</p>
    </section>

    <section class="flex min-h-[560px] items-center justify-center px-5 py-12 sm:px-8 lg:min-h-screen lg:px-12">
      <div class="w-full max-w-md">
        <div class="mb-7 text-center lg:text-left">
          <p class="text-xs font-bold uppercase tracking-[0.2em] text-[#68724f]">Secure access</p>
          <h2 class="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Welcome back</h2>
          <p class="mt-3 text-sm leading-6 text-slate-600">Sign in to continue to your LiveStocka workspace.</p>
        </div>

        <div class="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xl shadow-slate-900/[0.06] sm:p-5">
          <ClerkLoading>
            <div class="flex min-h-[420px] items-center justify-center" role="status" aria-live="polite">
              <div class="text-center">
                <div class="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#68724f] border-t-transparent" />
                <p class="mt-4 text-sm text-slate-600">Loading secure sign in…</p>
              </div>
            </div>
          </ClerkLoading>
          <ClerkLoaded>
            <SignIn
              :fallback-redirect-url="'/dashboard'"
              :appearance="signInAppearance"
            />
          </ClerkLoaded>
        </div>

        <p class="mt-6 text-center text-xs leading-5 text-slate-500">
          Your account is protected by Clerk authentication.
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
definePageMeta({
  layout: false
})

const clerk = useClerk()

const signInAppearance = {
  variables: {
    colorPrimary: '#68724f',
    colorText: '#0f172a',
    colorTextSecondary: '#475569',
    colorInputBackground: '#ffffff',
    colorInputText: '#0f172a',
    borderRadius: '0.875rem',
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
  }
}

watch(() => clerk.value?.loaded, async (loaded) => {
  if (loaded && clerk.value?.user) {
    await navigateTo('/dashboard', { replace: true })
  }
}, { immediate: true })
</script>
