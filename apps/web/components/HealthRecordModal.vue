<template>
  <UModal
    v-if="modelValue"
    :open="modelValue"
    fullscreen
    portal="body"
    :dismissible="!saving"
    :close="false"
    :ui="{
      overlay: 'z-[1000] bg-slate-900/35 backdrop-blur-[2px]',
      content: 'z-[1001] flex flex-col bg-[#f5f6f2]',
      body: 'flex-1 overflow-hidden p-2 sm:p-5 lg:p-8'
    }"
    @update:open="setOpen"
  >
    <template #body>
      <div class="mx-auto h-full w-full max-w-5xl">
        <div class="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e1e4da] bg-white shadow-[0_24px_80px_-30px_rgba(39,48,32,0.32)] sm:rounded-3xl">
          <div class="flex items-start justify-between gap-4 border-b border-[#e9ebe4] bg-gradient-to-r from-[#fbfbf8] to-white px-4 py-4 sm:px-7 sm:py-5">
            <div class="min-w-0">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#59664b]">
                  <Icon name="lucide:heart-pulse" class="h-5 w-5" />
                </span>
                <div>
                  <div class="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                    {{ isEdit ? 'Edit health record' : 'Add health record' }}
                  </div>
                  <div class="mt-0.5 text-xs leading-5 text-slate-500 sm:text-sm">
                    {{ isEdit ? 'Update details for this record.' : 'Keep care, treatment, and follow-up details together.' }}
                  </div>
                </div>
              </div>
            </div>

            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              square
              :disabled="saving"
              aria-label="Close"
              @click="setOpen(false)"
            />
          </div>

          <div class="flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-6">
            <form id="health-record-form" class="health-form space-y-5 sm:space-y-7" @submit.prevent="handleSubmit">
            <p class="text-xs text-slate-500"><span class="font-semibold text-rose-600">*</span> Required fields</p>
            <!-- Cow Selection and Record Type -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <div>
                <label for="cow_id" class="block text-sm font-medium text-gray-700 mb-2">
                  Cow <span class="text-red-500">*</span>
                </label>
                <select
                  id="cow_id"
                  v-model="formData.cow_id"
                  required
                  class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#8a9075] focus:ring-4 focus:ring-[#6b705c]/15"
                  :disabled="isEdit"
                >
                  <option value="">Select a cow</option>
                  <option v-for="cow in cows" :key="cow.id" :value="cow.id">
                    {{ cow.name }}{{ cow.tag_id ? ` (${cow.tag_id})` : '' }}
                  </option>
                </select>
              </div>

              <div>
                <label for="record_type" class="block text-sm font-medium text-gray-700 mb-2">
                  Record Type <span class="text-red-500">*</span>
                </label>
                <select
                  id="record_type"
                  v-model="formData.record_type"
                  required
                  class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#8a9075] focus:ring-4 focus:ring-[#6b705c]/15"
                >
                  <option value="">Select type</option>
                  <option value="vaccination">Vaccination</option>
                  <option value="medication">Medication</option>
                  <option value="disease">Disease/Illness</option>
                  <option value="treatment">Treatment</option>
                  <option value="checkup">Checkup</option>
                  <option value="injury">Injury</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <!-- Title and Date/Time -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              <div class="sm:col-span-2 lg:col-span-1">
                <label for="title" class="block text-sm font-medium text-gray-700 mb-2">
                  Title <span class="text-red-500">*</span>
                </label>
                <input
                  id="title"
                  v-model="formData.title"
                  type="text"
                  required
                  placeholder="e.g., Annual Vaccination, Mastitis Treatment"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
              </div>

              <div>
                <label for="record_date" class="block text-sm font-medium text-gray-700 mb-2">
                  Record Date <span class="text-red-500">*</span>
                </label>
                <input
                  id="record_date"
                  v-model="formData.record_date"
                  type="date"
                  required
                  :max="todayDate"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
              </div>

              <div>
                <label for="record_time" class="block text-sm font-medium text-gray-700 mb-2">
                  Time
                </label>
                <input
                  id="record_time"
                  v-model="formData.record_time"
                  type="time"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
              </div>
            </div>

            <!-- Description -->
            <div>
              <label for="description" class="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                v-model="formData.description"
                rows="3"
                placeholder="Detailed description of the health record..."
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <!-- Type-specific fields: Vaccination -->
            <div v-if="formData.record_type === 'vaccination'" class="space-y-4 rounded-2xl border border-[#e3e8da] bg-[#f7f8f3] p-4 sm:p-5">
              <h4 class="flex items-center gap-2 font-semibold text-slate-900"><Icon name="lucide:syringe" class="h-4 w-4 text-[#697455]" /> Vaccination details</h4>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div>
                  <label for="vaccine_name" class="block text-sm font-medium text-gray-700 mb-2">Vaccine Name</label>
                  <input
                    id="vaccine_name"
                    v-model="formData.vaccine_name"
                    type="text"
                    placeholder="e.g., FMD Vaccine"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div>
                  <label for="dosage_vacc" class="block text-sm font-medium text-gray-700 mb-2">Dosage</label>
                  <input
                    id="dosage_vacc"
                    v-model="formData.dosage"
                    type="text"
                    placeholder="e.g., 2ml"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div class="sm:col-span-2">
                  <label for="administered_by_vacc" class="block text-sm font-medium text-gray-700 mb-2">Administered By</label>
                  <input
                    id="administered_by_vacc"
                    v-model="formData.administered_by"
                    type="text"
                    placeholder="e.g., Dr. Smith"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
              </div>
            </div>

            <!-- Type-specific fields: Medication -->
            <div v-if="formData.record_type === 'medication'" class="space-y-4 rounded-2xl border border-[#e8e3d4] bg-[#faf8f1] p-4 sm:p-5">
              <h4 class="flex items-center gap-2 font-semibold text-slate-900"><Icon name="lucide:pill" class="h-4 w-4 text-[#89754a]" /> Medication details</h4>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div>
                  <label for="medication_name" class="block text-sm font-medium text-gray-700 mb-2">Medication Name</label>
                  <input
                    id="medication_name"
                    v-model="formData.medication_name"
                    type="text"
                    placeholder="e.g., Antibiotics"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div>
                  <label for="dosage_med" class="block text-sm font-medium text-gray-700 mb-2">Dosage</label>
                  <input
                    id="dosage_med"
                    v-model="formData.dosage"
                    type="text"
                    placeholder="e.g., 10ml twice daily"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div class="sm:col-span-2">
                  <label for="administered_by_med" class="block text-sm font-medium text-gray-700 mb-2">Administered By</label>
                  <input
                    id="administered_by_med"
                    v-model="formData.administered_by"
                    type="text"
                    placeholder="e.g., Farm staff"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
              </div>
            </div>

            <!-- Type-specific fields: Disease/Treatment -->
            <div v-if="['disease', 'treatment'].includes(formData.record_type)" class="space-y-4 rounded-2xl border border-[#eadfda] bg-[#faf6f3] p-4 sm:p-5">
              <h4 class="flex items-center gap-2 font-semibold text-slate-900"><Icon name="lucide:clipboard-plus" class="h-4 w-4 text-[#8a6a55]" /> {{ formData.record_type === 'disease' ? 'Health assessment' : 'Treatment plan' }}</h4>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div>
                  <label for="disease_name" class="block text-sm font-medium text-gray-700 mb-2">Disease Name</label>
                  <input
                    id="disease_name"
                    v-model="formData.disease_name"
                    type="text"
                    placeholder="e.g., Mastitis"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div>
                  <label for="recovery_status" class="block text-sm font-medium text-gray-700 mb-2">Recovery Status</label>
                  <select
                    id="recovery_status"
                    v-model="formData.recovery_status"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select status</option>
                    <option value="recovering">Recovering</option>
                    <option value="recovered">Recovered</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label for="symptoms" class="block text-sm font-medium text-gray-700 mb-2">Symptoms</label>
                  <textarea
                    id="symptoms"
                    v-model="formData.symptoms"
                    rows="2"
                    placeholder="Describe symptoms..."
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label for="diagnosis" class="block text-sm font-medium text-gray-700 mb-2">Diagnosis</label>
                  <textarea
                    id="diagnosis"
                    v-model="formData.diagnosis"
                    rows="2"
                    placeholder="Veterinary diagnosis..."
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label for="treatment_plan" class="block text-sm font-medium text-gray-700 mb-2">Treatment Plan</label>
                  <textarea
                    id="treatment_plan"
                    v-model="formData.treatment_plan"
                    rows="2"
                    placeholder="Treatment details..."
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <!-- Veterinarian Information -->
            <div class="space-y-4 rounded-2xl border border-[#e8e9e1] bg-[#fafaf7] p-4 sm:p-5">
              <div>
                <h4 class="flex items-center gap-2 font-semibold text-slate-900"><Icon name="lucide:stethoscope" class="h-4 w-4 text-[#697455]" /> Veterinarian information <span class="text-xs font-normal text-slate-400">Optional</span></h4>
                <p class="mt-1 text-xs text-slate-500">Add a contact and follow-up date if needed.</p>
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                <div>
                  <label for="vet_name" class="block text-sm font-medium text-gray-700 mb-2">Vet Name</label>
                  <input
                    id="vet_name"
                    v-model="formData.vet_name"
                    type="text"
                    placeholder="e.g., Dr. Johnson"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div>
                  <label for="vet_contact" class="block text-sm font-medium text-gray-700 mb-2">Vet Contact</label>
                  <input
                    id="vet_contact"
                    v-model="formData.vet_contact"
                    type="text"
                    placeholder="Phone or email"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
                <div class="sm:col-span-2">
                  <label for="next_checkup_date" class="block text-sm font-medium text-gray-700 mb-2">
                    Next Checkup Date
                    <span class="text-gray-400 font-normal text-xs ml-1">(for follow-up alerts)</span>
                  </label>
                  <input
                    id="next_checkup_date"
                    v-model="formData.next_checkup_date"
                    type="date"
                    class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                </div>
              </div>
            </div>

            <!-- Cost and Notes -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <div>
                <label for="cost" class="block text-sm font-medium text-gray-700 mb-2">Cost</label>
                <input
                  id="cost"
                  v-model="formData.cost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
              </div>
            </div>

            <div class="rounded-2xl border border-[#e8e9e1] bg-white p-4 sm:p-5">
              <label for="notes" class="block text-sm font-medium text-gray-700 mb-2">Additional Notes</label>
              <textarea
                id="notes"
                v-model="formData.notes"
                rows="3"
                placeholder="Any additional information..."
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            </form>
          </div>

          <div class="border-t border-[#e9ebe4] bg-white px-4 py-3 sm:px-7 sm:py-4">
            <div class="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
              <p class="hidden text-xs text-slate-500 sm:block">Your health record is saved to this cow’s profile.</p>
              <div class="ml-auto flex items-center gap-2">
              <UButton type="button" color="neutral" variant="outline" class="border-[#dfe2d8]" :disabled="saving" @click="setOpen(false)">
                Cancel
              </UButton>
              <UButton
                type="submit"
                form="health-record-form"
                color="neutral"
                :loading="saving"
                class="bg-[#626b4e] text-white shadow-sm hover:bg-[#525b40]"
              >
                <Icon :name="isEdit ? 'lucide:save' : 'lucide:plus'" class="mr-1 h-4 w-4" />
                {{ isEdit ? 'Save changes' : 'Add record' }}
              </UButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { Cow, HealthRecord, HealthRecordFormData } from '~/types'

const props = withDefaults(defineProps<{
  modelValue?: boolean
  record?: HealthRecord | null
  cows?: Cow[]
  preselectedCowId?: string | null
}>(), {
  modelValue: false,
  record: null,
  cows: () => [],
  preselectedCowId: null
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: []
}>()

const { addHealthRecord, updateHealthRecord } = useHealthRecords()

const saving = ref(false)
const isEdit = computed(() => !!props.record?.id)
const setOpen = (value: boolean) => {
  emit('update:modelValue', value)
  if (!value) {
    setTimeout(() => {
      resetForm()
    }, 300)
  }
}

const todayDate = computed(() => new Date().toISOString().split('T')[0])

const formData = ref<HealthRecordFormData>({
  cow_id: '',
  record_type: '',
  record_date: new Date().toISOString().split('T')[0],
  record_time: new Date().toTimeString().slice(0, 5),
  title: '',
  description: '',
  vaccine_name: '',
  medication_name: '',
  dosage: '',
  administered_by: '',
  next_checkup_date: '',
  disease_name: '',
  symptoms: '',
  diagnosis: '',
  treatment_plan: '',
  recovery_status: '',
  vet_name: '',
  vet_contact: '',
  cost: '',
  notes: ''
})

// Watch for modal opening (modelValue changes)
watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    resetForm()
    // Pre-select cow if provided
    if (props.preselectedCowId) {
      formData.value.cow_id = props.preselectedCowId
    }
    if (props.record && Object.keys(props.record).length > 0) {
      formData.value = {
        ...formData.value,
        ...props.record,
        record_time: props.record.record_time?.slice(0, 5) || '',
        next_checkup_date: props.record.next_checkup_date?.slice(0, 10) || '',
        cost: props.record.cost == null ? '' : String(props.record.cost)
      }
    }
  }
}, { immediate: true })

// Watch for record changes while modal is open
watch(() => props.record, (newRecord) => {
  if (props.modelValue && newRecord && Object.keys(newRecord).length > 0) {
    formData.value = {
      ...formData.value,
      ...newRecord,
      record_time: newRecord.record_time?.slice(0, 5) || '',
      next_checkup_date: newRecord.next_checkup_date?.slice(0, 10) || '',
      cost: newRecord.cost == null ? '' : String(newRecord.cost)
    }
  }
}, { deep: true })

const resetForm = () => {
  formData.value = {
    cow_id: '',
    record_type: '',
    record_date: new Date().toISOString().split('T')[0],
    record_time: new Date().toTimeString().slice(0, 5),
    title: '',
    description: '',
    vaccine_name: '',
    medication_name: '',
    dosage: '',
    administered_by: '',
    next_checkup_date: '',
    disease_name: '',
    symptoms: '',
    diagnosis: '',
    treatment_plan: '',
    recovery_status: '',
    vet_name: '',
    vet_contact: '',
    cost: '',
    notes: ''
  }
}

const handleSubmit = async () => {
  saving.value = true
  
  try {
    // Clean up empty fields
    const cleanData = isEdit.value
      ? { ...formData.value }
      : Object.fromEntries(
          Object.entries(formData.value).filter(([, value]) => value !== '' && value !== null)
        ) as unknown as HealthRecordFormData

    let result: HealthRecord | null
    if (props.record?.id) {
      result = await updateHealthRecord(props.record.id, cleanData)
    } else {
      result = await addHealthRecord(cleanData)
    }

    if (result) {
      emit('save')
      setOpen(false)
    }
  } catch (err) {
    console.error('handleSubmit error:', err)
  } finally {
    saving.value = false
  }
}
</script>
