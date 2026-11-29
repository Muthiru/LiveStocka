<template>
  <PageContainer size="wide">
    <ConfirmModal
      v-model="showDeleteModal"
      title="Delete cow?"
      description="This will permanently remove the cow and all associated records. This action cannot be undone."
      confirm-text="Delete cow"
      confirm-color="error"
      :loading="deleting"
      @confirm="confirmDelete"
    />

    <div class="mx-auto w-[calc(100%-1.5rem)] max-w-5xl">
      <PageHeader title="Edit Cow" :subtitle="form.name ? `Update details for ${form.name}` : 'Update cow details'" />

      <LoadingState v-if="loading" text="Loading cow details..." />

      <CowForm v-else v-model:form="form" :is-edit="true" :cow-id="cowId" @submit="handleSubmit">
        <template #actions>
          <div class="mt-2 space-y-3 sm:mt-4">
            <!-- Delete button section -->
            <div class="flex justify-start">
<UButton size="xs" color="error" icon="lucide:trash-2" @click="showDeleteModal = true" />
            </div>

            <!-- Action buttons -->
            <div class="flex flex-row justify-between gap-3">
              <UButton :to="`/cow/${cowId}`" variant="outline" color="neutral" :disabled="saving || deleting">
                Cancel
              </UButton>
              <UButton
                type="submit"
                class="bg-[#626b4e] text-white hover:bg-[#525b40]"
                :loading="saving"
                :disabled="saving || deleting"
              >
                Update cow
              </UButton>
            </div>
          </div>
        </template>
      </CowForm>
    </div>
  </PageContainer>
</template>

<script setup lang="ts">
import type { CowFormData } from '~/types'

const toast = useAppToast()
const route = useRoute()
const { getCowById, updateCow, deleteCow } = useCows()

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
  genetic_line: '',
  notes: ''
})
const cowId = ref<string>('')
const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const showDeleteModal = ref(false)

/** A date input only accepts YYYY-MM-DD, while API date values may include a time. */
const toDateInputValue = (value: string | Date | null | undefined): string => {
  if (!value) return ''

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const dateValue = value.trim()
  const dateOnly = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(dateValue)?.[1]
  if (dateOnly) return dateOnly

  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return ''
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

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

onMounted(async () => {
  const cow = await getCowById(String(route.params.id))
  if (!cow) {
    toast.error('Failed to load cow details')
    return navigateTo('/cows')
  }

  cowId.value = cow.id
  form.value = {
    name: cow.name || '',
    breed: cow.breed || '',
    tag_id: cow.tag_id || '',
    color: cow.color || '',
    age: cow.age?.toString() || '',
    weight: cow.weight?.toString() || '',
    status: cow.status || 'active',
    birth_date: toDateInputValue(cow.birth_date),
    sire: cow.sire || '',
    sire_id: cow.sire_id || '',
    dam: cow.dam || '',
    dam_id: cow.dam_id || '',
    genetic_line: cow.genetic_line || '',
    notes: cow.notes || ''
  }
  loading.value = false
})

const handleSubmit = async () => {
  saving.value = true
  try {
    const updated = await updateCow(cowId.value, {
      ...form.value,
      age: form.value.age ? Number.parseFloat(form.value.age).toString() : null,
      weight: form.value.weight ? Number.parseFloat(form.value.weight).toString() : null
    })

    if (!updated) throw new Error('Failed to update cow')
    toast.success('Cow updated successfully')
    await navigateTo(`/cow/${cowId.value}`)
  } catch (error) {
    console.error('Update error:', error)
    toast.error((error as Error).message)
  } finally {
    saving.value = false
  }
}

const confirmDelete = async () => {
  if (deleting.value) return

  deleting.value = true
  try {
    const ok = await deleteCow(cowId.value)
    if (!ok) throw new Error('Failed to delete cow')
    toast.success('Cow deleted successfully')
    await navigateTo('/cows')
  } catch (error) {
    console.error('Delete error:', error)
    toast.error((error as Error).message)
  } finally {
    deleting.value = false
    showDeleteModal.value = false
  }
}
</script>
