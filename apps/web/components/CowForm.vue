<template>
  <form class="space-y-5 sm:space-y-6" @submit.prevent="handleSubmit">
    <!-- Basic Information Section -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header class="border-b border-slate-200 bg-stone-50/70 px-5 py-4 sm:px-6 sm:py-5">
        <div>
          <h2 class="text-base font-semibold text-slate-900 sm:text-lg">Basic information</h2>
          <p class="mt-1 text-sm text-slate-500">Add the details you know now. You can update this profile later.</p>
        </div>
      </header>
      <div class="p-5 sm:p-6">
        <div class="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 md:gap-y-6">
          <!-- Name -->
          <div class="min-w-0">
            <label for="name" class="block text-sm font-medium text-slate-700">Name *</label>
            <input
              id="name"
              :value="form.name"
              type="text"
              required
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :aria-invalid="Boolean(errors.name)"
              :placeholder="isEdit ? '' : 'e.g., Bella'"
              @input="updateField('name', ($event.target as HTMLInputElement).value)"
            >
            <p v-if="errors.name" class="mt-2 text-sm text-red-600">{{ errors.name }}</p>
          </div>

          <!-- Birth Date -->
          <div class="min-w-0">
            <label for="birth_date" class="block text-sm font-medium text-slate-700">Birth Date</label>
            <input
              id="birth_date"
              :value="form.birth_date"
              type="date"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              @input="updateField('birth_date', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <!-- Tag ID -->
          <div class="min-w-0">
            <label for="tag_id" class="block text-sm font-medium text-slate-700">Ear tag / RFID <span class="font-normal text-slate-500">(optional)</span></label>
            <input
              id="tag_id"
              :value="form.tag_id"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :aria-invalid="Boolean(errors.tag_id)"
              :placeholder="isEdit ? '' : 'e.g., TAG-001'"
              @input="updateField('tag_id', ($event.target as HTMLInputElement).value)"
            >
            <p class="mt-1.5 text-xs text-slate-500">A unique herd or RFID number. Leave blank if you don’t use one.</p>
            <p v-if="errors.tag_id" class="mt-2 text-sm text-red-600">{{ errors.tag_id }}</p>
          </div>

          <!-- Status -->
          <div class="min-w-0">
            <label for="status" class="block text-sm font-medium text-slate-700">Status</label>
            <select
              id="status"
              :value="form.status"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateField('status', ($event.target as HTMLSelectElement).value)"
            >
              <option v-for="status in cowStatuses" :key="status.value" :value="status.value">
                {{ status.label }}
              </option>
            </select>
          </div>

          <!-- Breed -->
          <div class="min-w-0">
            <label for="breed" class="block text-sm font-medium text-slate-700">Breed</label>
            <input
              id="breed"
              :value="form.breed"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'e.g., Holstein, Angus'"
              @input="updateField('breed', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <!-- Genetic Line -->
          <div class="min-w-0">
            <label for="genetic_line" class="block text-sm font-medium text-slate-700">Genetic Line</label>
            <select
              id="genetic_line"
              :value="form.genetic_line"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateField('genetic_line', ($event.target as HTMLSelectElement).value)"
            >
              <option value="">Select Line...</option>
              <option value="Foundation">Foundation</option>
              <option value="Grade">Grade</option>
              <option value="Appendix">Appendix</option>
              <option value="Pedigree">Pedigree</option>
              <option value="Cross">Cross</option>
            </select>
          </div>

          <div class="md:col-span-2 border-t border-slate-100" />
          <div class="flex items-center justify-between md:col-span-2">
            <h3 class="text-sm font-semibold text-slate-800">Appearance and lineage</h3>
            <span class="text-xs font-medium text-slate-400">Optional</span>
          </div>

          <!-- Color -->
          <div class="min-w-0">
            <label for="color" class="block text-sm font-medium text-slate-700">Color</label>
            <input
              id="color"
              :value="form.color"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'e.g., Black, Brown'"
              @input="updateField('color', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <!-- Age -->
          <div class="min-w-0">
            <label for="age" class="block text-sm font-medium text-slate-700">Age (years)</label>
            <input
              id="age"
              :value="form.age"
              type="number"
              min="0"
              step="0.1"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'e.g., 3.5'"
              @input="updateField('age', ($event.target as HTMLInputElement).value)"
            >
            <p class="mt-1.5 text-xs text-slate-500">Updates automatically when you enter a birth date.</p>
          </div>

          <!-- Sire -->
          <div class="min-w-0">
            <label for="sire" class="block text-sm font-medium text-slate-700">Sire (Father)</label>
            <input
              id="sire"
              :value="form.sire"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'Sire name or ID'"
              @input="updateField('sire', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <!-- Weight -->
          <div class="min-w-0">
            <label for="weight" class="block text-sm font-medium text-slate-700">Weight (kg)</label>
            <input
              id="weight"
              :value="form.weight"
              type="number"
              min="0"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'e.g., 450'"
              @input="updateField('weight', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <!-- Dam -->
          <div class="min-w-0">
            <label for="dam" class="block text-sm font-medium text-slate-700">Dam (Mother)</label>
            <input
              id="dam"
              :value="form.dam"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'Dam name or ID'"
              @input="updateField('dam', ($event.target as HTMLInputElement).value)"
            >
          </div>
        </div>
      </div>
    </section>

    <!-- Notes Section -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header class="border-b border-slate-200 bg-stone-50/70 px-5 py-4 sm:px-6 sm:py-5">
        <h2 class="text-base font-semibold text-slate-900 sm:text-lg">Additional notes</h2>
        <p class="mt-1 text-sm text-slate-500">Record anything helpful for your team to know.</p>
      </header>
      <div class="p-5 sm:p-6">
        <label for="notes" class="block text-sm font-medium text-slate-700">Notes</label>
        <textarea
          id="notes"
          :value="form.notes"
          rows="4"
          class="form-textarea mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
          :placeholder="isEdit ? 'Any additional information...' : 'Any additional information about this cow...'"
          @input="updateField('notes', ($event.target as HTMLTextAreaElement).value)"
        />
      </div>
    </section>

    <!-- Actions Slot -->
    <slot name="actions" />
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CowFormData } from '~/types'
import { validateSchema } from '~/utils/schemaValidation'
import { cowFormSchema } from '~/utils/schemas'

const props = defineProps<{
  form: CowFormData
  isEdit?: boolean
}>()

const emit = defineEmits<{
  submit: []
  'update:form': [value: CowFormData]
}>()

const errors = ref<Partial<Record<keyof CowFormData, string>>>({})

const { cowStatuses } = useCows()

const updateField = (field: keyof CowFormData, value: string) => {
  errors.value[field] = undefined
  emit('update:form', { ...props.form, [field]: value })
}

const handleSubmit = () => {
  const result = validateSchema(cowFormSchema, props.form)
  errors.value = result.errors
  if (!result.valid) return
  emit('submit')
}
</script>
