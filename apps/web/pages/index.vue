<template>
  <div class="flex min-h-screen items-center justify-center bg-gray-100">
    <p class="text-gray-600">Opening your herd dashboard…</p>
  </div>
</template>

<script setup lang="ts">
const clerk = useClerk()

watch(() => clerk.value?.loaded, async (loaded) => {
  if (!loaded) return
  await navigateTo(clerk.value?.user ? '/dashboard' : '/auth/sign-in', { replace: true })
}, { immediate: true })
</script>
