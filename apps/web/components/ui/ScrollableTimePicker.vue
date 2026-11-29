<template>
  <div class="grid grid-cols-[1fr_1fr_0.8fr] gap-2 rounded-xl border border-stone-200 bg-white p-2" :aria-label="label">
    <div>
      <fieldset class="min-w-0">
        <legend class="mb-1 w-full text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">Hour</legend>
        <div ref="hourColumn" class="h-28 snap-y snap-mandatory overflow-y-auto rounded-lg bg-stone-50 p-1 [scrollbar-width:thin]">
        <button
          v-for="hour in hours"
          :key="hour"
          type="button"
          class="my-0.5 h-8 w-full snap-center rounded-md text-sm transition"
          :class="selectedHour === hour ? 'bg-[#626b4e] font-bold text-white shadow-sm' : 'text-slate-600 hover:bg-stone-200'"
          :aria-pressed="selectedHour === hour"
          @click="setPart('hour', hour)"
        >
          {{ hour }}
        </button>
        </div>
      </fieldset>
    </div>

    <div>
      <fieldset class="min-w-0">
        <legend class="mb-1 w-full text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">Minute</legend>
        <div ref="minuteColumn" class="h-28 snap-y snap-mandatory overflow-y-auto rounded-lg bg-stone-50 p-1 [scrollbar-width:thin]">
        <button
          v-for="minute in minutes"
          :key="minute"
          type="button"
          class="my-0.5 h-8 w-full snap-center rounded-md text-sm transition"
          :class="selectedMinute === minute ? 'bg-[#626b4e] font-bold text-white shadow-sm' : 'text-slate-600 hover:bg-stone-200'"
          :aria-pressed="selectedMinute === minute"
          @click="setPart('minute', minute)"
        >
          {{ minute }}
        </button>
        </div>
      </fieldset>
    </div>

    <div>
      <fieldset class="min-w-0">
        <legend class="mb-1 w-full text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">Period</legend>
        <div ref="periodColumn" class="h-28 snap-y snap-mandatory overflow-y-auto rounded-lg bg-stone-50 p-1 [scrollbar-width:thin]">
        <button
          v-for="period in periods"
          :key="period"
          type="button"
          class="my-0.5 h-8 w-full snap-center rounded-md text-sm font-medium transition"
          :class="selectedPeriod === period ? 'bg-[#626b4e] font-bold text-white shadow-sm' : 'text-slate-600 hover:bg-stone-200'"
          :aria-pressed="selectedPeriod === period"
          @click="setPart('period', period)"
        >
          {{ period }}
        </button>
        </div>
      </fieldset>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  modelValue: string
  label?: string
}>(), {
  label: 'Adjust time'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const hours = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'))
const validMinutes = new Set(minutes)
const periods = ['AM', 'PM']
const hourColumn = ref<HTMLElement | null>(null)
const minuteColumn = ref<HTMLElement | null>(null)
const periodColumn = ref<HTMLElement | null>(null)

const parts = computed(() => {
  const [hourValue = '00', minuteValue = '00'] = props.modelValue.split(':')
  const hour24 = Number(hourValue) || 0
  return {
    hour: String((hour24 % 12) || 12).padStart(2, '0'),
    minute: validMinutes.has(minuteValue) ? minuteValue : '00',
    period: hour24 >= 12 ? 'PM' : 'AM'
  }
})

const selectedHour = computed(() => parts.value.hour)
const selectedMinute = computed(() => parts.value.minute)
const selectedPeriod = computed(() => parts.value.period)

function setPart(part: 'hour' | 'minute' | 'period', value: string) {
  let hour24 = Number(selectedHour.value) % 12
  let minute = selectedMinute.value
  let period = selectedPeriod.value

  if (part === 'hour') hour24 = Number(value) % 12
  if (part === 'minute') minute = value
  if (part === 'period') period = value
  if (period === 'PM') hour24 += 12

  emit('update:modelValue', `${String(hour24).padStart(2, '0')}:${minute}`)
}

function centerSelectedOptions() {
  for (const column of [hourColumn.value, minuteColumn.value, periodColumn.value]) {
    const option = column?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!column || !option) continue

    const columnRect = column.getBoundingClientRect()
    const optionRect = option.getBoundingClientRect()
    column.scrollTo({
      top: column.scrollTop + optionRect.top - columnRect.top - column.clientTop
        - (column.clientHeight - option.clientHeight) / 2
    })
  }
}

onMounted(() => nextTick(centerSelectedOptions))
watch(() => props.modelValue, () => nextTick(centerSelectedOptions))
</script>
