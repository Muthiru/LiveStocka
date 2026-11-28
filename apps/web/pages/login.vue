<script setup lang="ts">
definePageMeta({
  layout: false
})

await navigateTo('/auth/sign-in', { replace: true })
</script>
