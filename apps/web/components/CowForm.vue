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

          <!-- Sire herd link -->
          <div class="min-w-0">
            <label for="sire_id" class="block text-sm font-medium text-slate-700">Link sire from this herd</label>
            <select
              id="sire_id"
              :value="form.sire_id || ''"
              :disabled="herdLoading"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateSire(($event.target as HTMLSelectElement).value)"
            >
              <option value="">{{ herdLoading ? 'Loading herd…' : 'No linked sire' }}</option>
              <option v-for="sire in eligibleSires" :key="sire.id" :value="sire.id">
                {{ sire.name }}{{ sire.tag_id ? ` · Tag ${sire.tag_id}` : '' }}
              </option>
            </select>
            <p v-if="!herdLoading && eligibleSires.length === 0" class="mt-1.5 text-xs text-slate-500">No bulls are recorded in this herd yet.</p>
            <p v-else class="mt-1.5 text-xs text-slate-500">Link a registered bull to include his breed in the offspring suggestion.</p>
          </div>

          <!-- Sire name for records outside this herd -->
          <div v-if="!form.sire_id" class="min-w-0">
            <label for="sire" class="block text-sm font-medium text-slate-700">Sire’s name <span class="font-normal text-slate-500">(if outside this herd)</span></label>
            <input
              id="sire"
              :value="form.sire"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'Sire name or ID'"
              @input="updateSireName(($event.target as HTMLInputElement).value)"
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

          <!-- Mother herd link -->
          <div class="min-w-0">
            <label for="dam_id" class="block text-sm font-medium text-slate-700">Link mother from this herd</label>
            <select
              id="dam_id"
              :value="form.dam_id || ''"
              :disabled="herdLoading"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateMother(($event.target as HTMLSelectElement).value)"
            >
              <option value="">{{ herdLoading ? 'Loading herd…' : 'No linked mother' }}</option>
              <option v-for="mother in eligibleMothers" :key="mother.id" :value="mother.id">
                {{ mother.name }}{{ mother.tag_id ? ` · Tag ${mother.tag_id}` : '' }}
              </option>
            </select>
            <p v-if="herdError" class="mt-1.5 text-xs text-rose-700">Couldn’t load herd cows. <button type="button" class="font-semibold underline" @click="reloadHerd">Try again</button></p>
            <p v-else-if="!herdLoading && eligibleMothers.length === 0" class="mt-1.5 text-xs text-slate-500">No other eligible cows are available to link as this cow’s mother.</p>
            <p v-else class="mt-1.5 text-xs text-slate-500">Linking a cow here adds this calf to her family tree.</p>
          </div>

          <!-- Dam name for records outside this herd -->
          <div v-if="!form.dam_id" class="min-w-0">
            <label for="dam" class="block text-sm font-medium text-slate-700">Mother’s name <span class="font-normal text-slate-500">(if outside this herd)</span></label>
            <input
              id="dam"
              :value="form.dam"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              :placeholder="isEdit ? '' : 'Dam name or ID'"
              @input="updateField('dam', ($event.target as HTMLInputElement).value)"
            >
          </div>

          <div class="md:col-span-2 mt-1 border-t border-slate-100 pt-5" />
          <div class="flex items-center justify-between md:col-span-2">
            <h3 class="text-sm font-semibold text-slate-800">Breed and genetic line</h3>
            <span class="text-xs font-medium text-slate-400">Optional</span>
          </div>

          <!-- Breed -->
          <div class="min-w-0">
            <label for="breed" class="block text-sm font-medium text-slate-700">Breed</label>
            <select
              id="breed"
              :value="selectedBreed"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateBreedSelection(($event.target as HTMLSelectElement).value)"
            >
              <option value="">Choose a breed...</option>
              <option v-for="breed in breedOptions" :key="breed" :value="breed">{{ breed }}</option>
              <option value="__other__">Other / not listed</option>
            </select>
            <input
              v-if="selectedBreed === '__other__'"
              id="custom_breed"
              :value="form.breed"
              type="text"
              class="form-input mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#74785e] focus:ring-[#74785e]"
              placeholder="Enter breed name"
              aria-label="Enter a breed not listed"
              @input="updateField('breed', ($event.target as HTMLInputElement).value)"
            >
            <p class="mt-1.5 text-xs text-slate-500">Choose a common breed or enter your own.</p>
            <div v-if="recommendedBreed" class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dfe4d5] bg-[#f7f8f3] px-3 py-2.5 text-xs text-slate-600">
              <span>
                Parent breeds suggest <strong class="font-semibold text-[#4f5b44]">{{ recommendedBreed }}</strong>
                <span class="text-slate-500">({{ selectedSire?.breed }} sire × {{ selectedMother?.breed }} mother)</span>
              </span>
              <button
                v-if="form.breed?.toLowerCase() !== recommendedBreed.toLowerCase()"
                type="button"
                class="font-semibold text-[#596448] underline underline-offset-2 hover:text-[#414a37]"
                @click="updateBreedSelection(recommendedBreed)"
              >
                Use suggestion
              </button>
              <span v-else class="font-medium text-[#596448]">Current breed matches</span>
            </div>
          </div>

          <!-- Genetic Line -->
          <div class="min-w-0">
            <label for="genetic_line" class="block text-sm font-medium text-slate-700">Genetic line</label>
            <select
              id="genetic_line"
              :value="form.genetic_line"
              class="form-select mt-2 rounded-xl border-slate-300 px-3.5 py-3 text-sm text-slate-900 shadow-sm focus:border-[#74785e] focus:ring-[#74785e]"
              @change="updateField('genetic_line', ($event.target as HTMLSelectElement).value)"
            >
              <option value="">Select line...</option>
              <option value="Foundation">Foundation</option>
              <option value="Grade">Grade</option>
              <option value="Appendix">Appendix</option>
              <option value="Pedigree">Pedigree</option>
              <option value="Cross">Cross</option>
            </select>
            <div v-if="recommendedLine" class="mt-2 flex items-start gap-2 rounded-xl border border-[#dfe4d5] bg-[#f7f8f3] px-3 py-2.5 text-xs leading-5 text-slate-600">
              <Icon name="lucide:sparkles" class="mt-0.5 h-4 w-4 shrink-0 text-[#697455]" />
              <span><strong class="font-semibold text-[#4f5b44]">Suggested next line: {{ recommendedLine }}</strong><span v-if="selectedMother"> · Based on {{ selectedMother.name }}’s {{ selectedMother.genetic_line }} line.</span></span>
            </div>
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
import { computed, onMounted, ref, watch } from 'vue'
import type { CowFormData } from '~/types'
import { validateSchema } from '~/utils/schemaValidation'
import { cowFormSchema } from '~/utils/schemas'
import { cowBreeds } from '~/utils/cowBreeds'

const props = defineProps<{
  form: CowFormData
  isEdit?: boolean
  cowId?: string
}>()

const emit = defineEmits<{
  submit: []
  'update:form': [value: CowFormData]
}>()

const errors = ref<Partial<Record<keyof CowFormData, string>>>({})
const breedOptions: readonly string[] = cowBreeds

const { cowStatuses, cows, fetchCows, loading: herdLoading, error: herdError } = useCows()

const selectedBreed = ref('')
const eligibleMothers = computed(() => cows.value.filter(cow => cow.id !== props.cowId && cow.status !== 'bull'))
const eligibleSires = computed(() => cows.value.filter(cow => cow.id !== props.cowId && cow.status === 'bull'))
const selectedMother = computed(() => eligibleMothers.value.find(cow => cow.id === props.form.dam_id) || null)
const selectedSire = computed(() => eligibleSires.value.find(cow => cow.id === props.form.sire_id) || null)
const recommendedBreed = computed(() => {
  const sireBreed = selectedSire.value?.breed?.trim()
  const motherBreed = selectedMother.value?.breed?.trim()
  if (!sireBreed || !motherBreed) return ''
  return sireBreed.toLowerCase() === motherBreed.toLowerCase() ? motherBreed : 'Crossbreed'
})
const geneticLineProgression: Record<string, string> = {
  Foundation: 'Grade',
  Grade: 'Appendix',
  Appendix: 'Pedigree',
  Pedigree: 'Pedigree',
  Cross: 'Cross'
}
const nextLine = (line?: string | null) => geneticLineProgression[line || ''] || ''
const recommendedLine = computed(() => nextLine(selectedMother.value?.genetic_line))

watch(() => props.form.breed, (breed) => {
  if (breed && !breedOptions.includes(breed)) selectedBreed.value = '__other__'
  else if (breed) selectedBreed.value = breed
  else if (selectedBreed.value !== '__other__') selectedBreed.value = ''
}, { immediate: true })

onMounted(() => {
  if (cows.value.length === 0) void fetchCows()
})

const reloadHerd = () => { void fetchCows() }

// Older cow profiles stored the mother's name as text only. When editing one,
// resolve that legacy value to a herd cow only if there is exactly one match.
watch([cows, () => props.form.dam_id, () => props.form.dam], () => {
  if (!props.isEdit || props.form.dam_id || !props.form.dam.trim()) return

  const legacyMotherName = props.form.dam.trim().toLowerCase()
  const matches = eligibleMothers.value.filter(cow => cow.name.trim().toLowerCase() === legacyMotherName)
  const [mother] = matches
  if (matches.length === 1 && mother) updateMother(mother.id)
})

// Resolve legacy sire names to a registered bull when the match is unique.
watch([cows, () => props.form.sire_id, () => props.form.sire], () => {
  if (!props.isEdit || props.form.sire_id || !props.form.sire?.trim()) return

  const legacySireName = props.form.sire.trim().toLowerCase()
  const matches = eligibleSires.value.filter(cow => cow.name.trim().toLowerCase() === legacySireName)
  const [sire] = matches
  if (matches.length === 1 && sire) updateSire(sire.id)
})

const updateBreedSelection = (value: string) => {
  selectedBreed.value = value
  if (value !== '__other__') updateField('breed', value)
  else if (props.form.breed && breedOptions.includes(props.form.breed)) updateField('breed', '')
}

const updateMother = (id: string) => {
  const previousMotherId = props.form.dam_id
  const previousMother = eligibleMothers.value.find(cow => cow.id === previousMotherId)
  const currentLine = props.form.genetic_line || ''
  const previousSuggestion = nextLine(previousMother?.genetic_line)
  const mother = eligibleMothers.value.find(cow => cow.id === id)
  const updates: Partial<CowFormData> = { dam_id: id }
  if (mother) updates.dam = mother.name
  else if (previousMotherId) updates.dam = ''

  if (!id && currentLine && currentLine === previousSuggestion) {
    updates.genetic_line = ''
  } else if (mother && (!currentLine || currentLine === previousSuggestion)) {
    updates.genetic_line = nextLine(mother.genetic_line)
  }

  updateFields(updates)
}

const updateSire = (id: string) => {
  const previousSireId = props.form.sire_id
  const sire = eligibleSires.value.find(cow => cow.id === id)
  updateFields({
    sire_id: id,
    ...((sire || previousSireId) ? { sire: sire?.name || '' } : {})
  })
}

const updateSireName = (name: string) => {
  updateFields({ sire: name, ...(props.form.sire_id ? { sire_id: '' } : {}) })
}

const updateField = (field: keyof CowFormData, value: string) => {
  updateFields({ [field]: value })
}

const updateFields = (updates: Partial<CowFormData>) => {
  for (const field of Object.keys(updates) as (keyof CowFormData)[]) {
    errors.value[field] = undefined
  }
  emit('update:form', { ...props.form, ...updates })
}

const handleSubmit = () => {
  const result = validateSchema(cowFormSchema, props.form)
  errors.value = result.errors
  if (!result.valid) return
  emit('submit')
}
</script>
