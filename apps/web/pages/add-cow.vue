<template>
  <PageContainer size="wide">
    <div class="mx-auto max-w-5xl">
      <PageHeader title="Add a cow" subtitle="Create a profile for identification and herd records." />

      <CowForm v-model:form="form" @submit="handleSubmit">
        <template #actions>
          <div class="sticky bottom-3 z-20 mt-2 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur sm:mt-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
            <p class="hidden text-sm text-slate-500 sm:block"><span class="font-semibold text-slate-700">*</span> Required fields. You can complete optional details later.</p>
            <div class="flex items-center justify-end gap-3">
              <UButton to="/cows" variant="ghost" color="neutral">
                Cancel
              </UButton>
              <UButton
                type="submit"
                class="bg-[#626b4e] text-white hover:bg-[#525b40]"
                :loading="loading"
                icon="i-lucide-check"
              >
                Save cow
              </UButton>
            </div>
          </div>
        </template>
      </CowForm>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { CowFormData } from '~/types'

const { createCow, loading } = useCows()

const form = ref<CowFormData>({
  name: '',
  breed: '',
  tag_id: '',
  color: '',
  age: '',
  weight: '',
  status: 'active',
  birth_date: '',
  sire: '',
  sire_id: '',
  dam: '',
  dam_id: '',
  notes: ''
})

// Automatically calculate age when birth date changes
watch(() => form.value.birth_date, (newDate) => {
  if (newDate) {
    const birth = new Date(newDate)
    const now = new Date()
    const diff = now.getTime() - birth.getTime()
    const ageInYears = diff / (1000 * 60 * 60 * 24 * 365.25)
    form.value.age = Math.max(0, ageInYears).toFixed(1)
  }
})

const handleSubmit = async () => {
  const cow = await createCow(form.value)
  if (!cow) return
  await navigateTo('/cows')
}
</script>
