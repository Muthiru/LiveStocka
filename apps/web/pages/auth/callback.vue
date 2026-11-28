<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50">
    <div class="text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"/>
      <p class="text-gray-600">Completing authentication...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
await navigateTo('/', { replace: true })
</script>
