<template>
  <div class="flex items-center justify-center min-h-screen bg-slate-50">
    <div class="w-full max-w-md p-8">
      <ClerkLoaded>
        <SignIn 
          :after-sign-in-url="afterSignInUrl"
          :after-sign-up-url="afterSignUpUrl"
        />
      </ClerkLoaded>
    </div>
  </div>
</template>

<script setup lang="ts">
const afterSignInUrl = '/'
const afterSignUpUrl = '/'
</script>
