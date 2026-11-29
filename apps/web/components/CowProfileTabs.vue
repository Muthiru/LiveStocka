<template>
  <nav aria-label="Cow profile sections" class="rounded-2xl border border-[#e3e5dc] bg-white p-2 shadow-sm">
    <div class="grid grid-cols-2 gap-1.5 sm:flex sm:gap-2">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :aria-pressed="activeTab === tab.value"
        :class="activeTab === tab.value
          ? 'bg-[#e9eee2] text-[#424c39] ring-1 ring-inset ring-[#d7dfcc] shadow-sm'
          : 'text-slate-600 hover:bg-[#f7f7f3] hover:text-[#424c39]'"
        class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#727d62] focus-visible:ring-offset-2 sm:flex-1 sm:px-4"
        @click="$emit('select', tab.value)"
      >
        <Icon :name="tab.icon" class="h-4 w-4 shrink-0" />
        <span>{{ tab.label }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
defineProps<{ activeTab: string }>()
defineEmits<{ select: [tab: string] }>()

const tabs = [
  { value: 'overview', label: 'Overview', icon: 'lucide:layout-dashboard' },
  { value: 'health', label: 'Health', icon: 'lucide:heart-pulse' },
  { value: 'reproduction', label: 'Breeding', icon: 'lucide:git-branch' },
  { value: 'milk', label: 'Milk production', icon: 'lucide:milk' }
]
</script>
