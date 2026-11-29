<template>
  <output class="flex min-h-screen items-center justify-center bg-gray-100" aria-live="polite" aria-busy="true">
    <LoadingState :boxed="false" text="Opening your herd dashboard…" />
  </output>
</template>

<script setup lang="ts">
const clerk = useClerk()

watch(() => clerk.value?.loaded, async (loaded) => {
  if (!loaded) return
  await navigateTo(clerk.value?.user ? '/dashboard' : '/auth/sign-in', { replace: true })
}, { immediate: true })
</script>
