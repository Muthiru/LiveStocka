<template>
  <div class="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.14),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.16),_transparent_30%),linear-gradient(180deg,#f8fafc_0%,#eef6f2_100%)]">
    <div class="pointer-events-none absolute left-[-5rem] top-[-6rem] h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl" />
    <div class="pointer-events-none absolute bottom-[-5rem] right-[-3rem] h-96 w-96 rounded-full bg-emerald-300/25 blur-3xl" />

    <div class="relative mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.08fr_0.92fr]">
      <section class="relative hidden overflow-hidden border-r border-white/40 bg-[linear-gradient(160deg,#0b1220_0%,#0f766e_60%,#14b8a6_100%)] px-10 py-12 text-white lg:flex">
        <div class="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-sky-300/15 blur-3xl" />
      </section>
    </div>

      <section class="flex items-center justify-center px-6 py-10 sm:px-8 lg:px-12">
        <div class="w-full max-w-xl">
          <div class="mb-8 lg:hidden">
            <div class="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-700 shadow-sm backdrop-blur">
              LiveStocka
            </div>
            <h1 class="mt-4 text-4xl font-black tracking-tight text-slate-950">Set up LiveStocka for your herd</h1>
            <p class="mt-3 text-sm leading-6 text-slate-600">A focused sign-up flow for teams who manage cows, breeding, milk, and health records.</p>
          </div>

          <div class="rounded-[32px] border border-white/70 bg-white/90 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.14)] backdrop-blur-xl sm:p-8">
            <div class="min-h-[400px]">
              <ClerkLoading>
                <output class="flex min-h-[400px] items-center justify-center" aria-live="polite" aria-busy="true">
                  <LoadingState :boxed="false" text="Loading sign up…" />
                </output>
              </ClerkLoading>
              <ClerkLoaded>
                <SignUp
                  :fallback-redirect-url="'/'"
                  :force-redirect-url="'/'"
                />
              </ClerkLoaded>
            </div>
          </div>
        </div>
      </section>
    </div>
  
</template>

<script setup lang="ts">
definePageMeta({
  layout: false,
  middleware: 'auth-redirect'
})

// Clerk SignUp component is provided by @clerk/nuxt
</script>
