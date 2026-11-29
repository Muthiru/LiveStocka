<template>
  <output class="flex min-h-screen items-center justify-center bg-[#fbfaf7]" aria-live="polite" aria-busy="true">
    <LoadingState :boxed="false" text="Opening breeding records…" />
  </output>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

definePageMeta({ layout: 'default' })

onMounted(async () => {
  await navigateTo('/breeding', { replace: true })
})
</script>
