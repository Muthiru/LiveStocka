<template>
  <div class="mx-auto w-[calc(100%-1.5rem)] max-w-7xl space-y-6 py-4 sm:w-full sm:space-y-7 sm:py-6">
    <section class="overflow-hidden rounded-3xl border border-stone-200 bg-gradient-to-br from-[#f4f2e9] via-white to-[#edf1e8] p-5 shadow-sm sm:p-7">
      <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="max-w-2xl">
          <p class="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#6b705c]">Milk room</p>
          <h2 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">A clear picture of every milking.</h2>
          <p class="mt-2 text-sm leading-6 text-slate-600 sm:text-base">Log each session, see daily herd totals, and keep a searchable history for every cow.</p>
        </div>
      <NuxtLink
        to="/bulk-milk-entry"
        class="inline-flex items-center justify-center rounded-xl bg-[#6b705c] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#555a48] focus:outline-none focus:ring-4 focus:ring-[#6b705c]/20 sm:text-base"
      >
        <Icon name="lucide:clipboard-list" class="w-5 h-5 mr-2" />
        Bulk Entry
      </NuxtLink>
      </div>
    </section>

    <!-- Daily milk record form -->
    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="border-b border-slate-100 px-4 py-4 sm:px-6">
        <h2 class="text-lg font-bold text-slate-900 sm:text-xl">Daily milk record</h2>
        <p class="mt-1 text-sm text-slate-500">One record per cow per day. Enter each milking session below.</p>
      </div>
      <div class="p-4 sm:p-6">
      <div v-if="cowsError" class="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3"><Icon name="lucide:cloud-alert" class="mt-0.5 h-5 w-5 shrink-0 text-rose-600" /><div><p class="font-semibold text-rose-900">Cow list couldn’t be loaded</p><p class="mt-1 text-sm text-rose-700">{{ cowsError }}</p></div></div>
        <button type="button" class="rounded-xl bg-[#6b705c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#555a48]" @click="loadCows">Try again</button>
      </div>
      <div v-else-if="!cowsLoading && milkableCows.length === 0" class="mb-5 flex flex-col gap-3 rounded-2xl border border-[#dfe3d5] bg-[#f4f5f0] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-start gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#6b705c]"><Icon name="lucide:milk-off" class="h-5 w-5" /></span>
          <div><p class="font-semibold text-slate-900">No milking cows available yet</p><p class="mt-1 text-sm text-slate-600">Add a cow or update a cow’s status to active or dry to start recording production.</p></div>
        </div>
        <NuxtLink to="/add-cow" class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b705c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#555a48]"><Icon name="lucide:plus" class="h-4 w-4" />Add a cow</NuxtLink>
      </div>

      <div v-if="existingRecordForEntry" class="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="font-semibold text-amber-950">A daily record already exists for this cow.</p>
          <p class="mt-1 text-sm text-amber-800">Open it to add or change sessions. Your new amounts will be carried into the edit form.</p>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-xl bg-[#6b705c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#555a48]"
          @click="editExistingRecordForEntry"
        >
          Edit existing record
        </button>
      </div>
      
      <form class="space-y-4" @submit.prevent="addProduction">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- Cow Selection -->
          <div>
            <label for="cow_id" class="mb-2 block text-sm font-semibold text-slate-700">Cow <span class="text-rose-600">*</span></label>
            <select
              id="cow_id"
              v-model="formData.cow_id"
              required
              :disabled="cowsLoading"
              class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#8a9075] focus:ring-4 focus:ring-[#6b705c]/15"
            >
              <option value="">{{ cowsLoading ? 'Loading cows…' : 'Choose a cow' }}</option>
              <option v-for="cow in milkableCows" :key="cow.id" :value="cow.id">
                {{ cow.name }}{{ cow.tag_id ? ` (${cow.tag_id})` : '' }}
              </option>
            </select>
          </div>

          <!-- Production Date -->
          <div>
            <label for="production_date" class="mb-2 block text-sm font-semibold text-slate-700">Production date <span class="text-rose-600">*</span></label>
            <input
              id="production_date"
              v-model="formData.production_date"
              type="date"
              required
              :max="todayDate"
              class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-[#8a9075] focus:ring-4 focus:ring-[#6b705c]/15"
            >
          </div>

        </div>

        <div class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-sm font-bold text-slate-900">Milking sessions</p>
            <p class="mt-1 text-xs text-slate-500">Times are captured when a yield is entered. The active session follows your local time.</p>
          </div>
          <span class="mt-1 text-[11px] font-medium text-[#626b4e] sm:mt-0">{{ currentTimeLabel }}</span>
        </div>
        <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <section class="relative overflow-hidden rounded-2xl border bg-white p-4 transition duration-200" :class="activeSession === 'morning' ? 'border-[#7d8765] shadow-lg shadow-[#626b4e]/10 ring-1 ring-[#7d8765]' : 'border-stone-200 shadow-sm hover:border-[#bdc4ad] hover:shadow-md'">
            <div class="absolute inset-x-0 top-0 h-1" :class="activeSession === 'morning' ? 'bg-[#788260]' : 'bg-[#dfe4d6]'" />
            <div class="mb-4 flex items-center justify-between gap-2 pt-1">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl" :class="activeSession === 'morning' ? 'bg-[#626b4e] text-white' : 'bg-[#f0f1e9] text-[#626b4e]'">
                  <Icon name="lucide:sunrise" class="h-5 w-5" />
                </span>
                <h3 class="font-bold text-slate-900">Morning</h3>
              </div>
              <span v-if="activeSession === 'morning'" class="rounded-full bg-[#e7eadc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#50583f]">Active now</span>
            </div>
            <label for="morning_yield" class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Milk yield</label>
            <div class="relative">
              <input id="morning_yield" v-model="formData.morning_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="w-full rounded-xl border border-stone-200 bg-[#fbfbf9] px-3 py-3 pr-12 text-lg font-semibold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10" @input="captureEntryTime('morning', $event)">
              <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-slate-400">L</span>
            </div>
            <div class="mt-3 flex min-h-9 items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
              <span class="flex min-w-0 items-center gap-2 text-xs text-slate-600"><Icon name="lucide:clock-3" class="h-4 w-4 shrink-0 text-[#788260]" />{{ formData.morning_time ? `Captured ${formatTimeDisplay(formData.morning_time)}` : 'Time captured on entry' }}</span>
              <button type="button" class="shrink-0 text-xs font-semibold text-[#626b4e] hover:text-[#3f4733]" @click="toggleTimeAdjustment('morning')">{{ timeAdjustmentSession === 'morning' ? 'Done adjusting morning time' : 'Adjust morning time' }}</button>
            </div>
            <ScrollableTimePicker v-if="timeAdjustmentSession === 'morning'" v-model="formData.morning_time" label="Adjust morning milking time" class="mt-2" />
          </section>

          <section class="relative overflow-hidden rounded-2xl border bg-white p-4 transition duration-200" :class="activeSession === 'midday' ? 'border-[#7d8765] shadow-lg shadow-[#626b4e]/10 ring-1 ring-[#7d8765]' : 'border-stone-200 shadow-sm hover:border-[#bdc4ad] hover:shadow-md'">
            <div class="absolute inset-x-0 top-0 h-1" :class="activeSession === 'midday' ? 'bg-[#788260]' : 'bg-[#dfe4d6]'" />
            <div class="mb-4 flex items-center justify-between gap-2 pt-1">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl" :class="activeSession === 'midday' ? 'bg-[#626b4e] text-white' : 'bg-[#f0f1e9] text-[#626b4e]'">
                  <Icon name="lucide:sun" class="h-5 w-5" />
                </span>
                <h3 class="font-bold text-slate-900">Midday</h3>
              </div>
              <span v-if="activeSession === 'midday'" class="rounded-full bg-[#e7eadc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#50583f]">Active now</span>
            </div>
            <label for="midday_yield" class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Milk yield</label>
            <div class="relative">
              <input id="midday_yield" v-model="formData.midday_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="w-full rounded-xl border border-stone-200 bg-[#fbfbf9] px-3 py-3 pr-12 text-lg font-semibold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10" @input="captureEntryTime('midday', $event)">
              <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-slate-400">L</span>
            </div>
            <div class="mt-3 flex min-h-9 items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
              <span class="flex min-w-0 items-center gap-2 text-xs text-slate-600"><Icon name="lucide:clock-3" class="h-4 w-4 shrink-0 text-[#788260]" />{{ formData.midday_time ? `Captured ${formatTimeDisplay(formData.midday_time)}` : 'Time captured on entry' }}</span>
              <button type="button" class="shrink-0 text-xs font-semibold text-[#626b4e] hover:text-[#3f4733]" @click="toggleTimeAdjustment('midday')">{{ timeAdjustmentSession === 'midday' ? 'Done adjusting midday time' : 'Adjust midday time' }}</button>
            </div>
            <ScrollableTimePicker v-if="timeAdjustmentSession === 'midday'" v-model="formData.midday_time" label="Adjust midday milking time" class="mt-2" />
          </section>

          <section class="relative overflow-hidden rounded-2xl border bg-white p-4 transition duration-200" :class="activeSession === 'evening' ? 'border-[#7d8765] shadow-lg shadow-[#626b4e]/10 ring-1 ring-[#7d8765]' : 'border-stone-200 shadow-sm hover:border-[#bdc4ad] hover:shadow-md'">
            <div class="absolute inset-x-0 top-0 h-1" :class="activeSession === 'evening' ? 'bg-[#788260]' : 'bg-[#dfe4d6]'" />
            <div class="mb-4 flex items-center justify-between gap-2 pt-1">
              <div class="flex items-center gap-3">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl" :class="activeSession === 'evening' ? 'bg-[#626b4e] text-white' : 'bg-[#f0f1e9] text-[#626b4e]'">
                  <Icon name="lucide:sunset" class="h-5 w-5" />
                </span>
                <h3 class="font-bold text-slate-900">Evening</h3>
              </div>
              <span v-if="activeSession === 'evening'" class="rounded-full bg-[#e7eadc] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#50583f]">Active now</span>
            </div>
            <label for="evening_yield" class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Milk yield</label>
            <div class="relative">
              <input id="evening_yield" v-model="formData.evening_yield" type="number" step="0.01" min="0" inputmode="decimal" placeholder="0.00" class="w-full rounded-xl border border-stone-200 bg-[#fbfbf9] px-3 py-3 pr-12 text-lg font-semibold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#788260] focus:bg-white focus:ring-4 focus:ring-[#626b4e]/10" @input="captureEntryTime('evening', $event)">
              <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-semibold text-slate-400">L</span>
            </div>
            <div class="mt-3 flex min-h-9 items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2">
              <span class="flex min-w-0 items-center gap-2 text-xs text-slate-600"><Icon name="lucide:clock-3" class="h-4 w-4 shrink-0 text-[#788260]" />{{ formData.evening_time ? `Captured ${formatTimeDisplay(formData.evening_time)}` : 'Time captured on entry' }}</span>
              <button type="button" class="shrink-0 text-xs font-semibold text-[#626b4e] hover:text-[#3f4733]" @click="toggleTimeAdjustment('evening')">{{ timeAdjustmentSession === 'evening' ? 'Done adjusting evening time' : 'Adjust evening time' }}</button>
            </div>
            <ScrollableTimePicker v-if="timeAdjustmentSession === 'evening'" v-model="formData.evening_time" label="Adjust evening milking time" class="mt-2" />
          </section>
        </div>

        <div class="flex flex-col gap-3 rounded-2xl bg-gradient-to-br from-[#343d2f] to-[#4d5742] p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p class="text-sm font-medium text-white/70">Entry total</p>
            <p class="mt-0.5 text-3xl font-bold tracking-tight">{{ calculatedTotal }} <span class="text-base font-semibold text-white/70">liters</span></p>
          </div>
        </div>

        <!-- Notes -->
        <div>
          <label for="notes" class="block text-sm font-medium text-gray-700 mb-2">
            Notes
          </label>
          <textarea
            id="notes"
            v-model="formData.notes"
            rows="3"
            placeholder="Any observations about milk quality, cow health, etc."
            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <!-- Error Message -->
        <div v-if="error" class="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p class="text-red-600">{{ error }}</p>
        </div>

        <!-- Success Message -->
        <div v-if="success" class="p-4 bg-green-50 border border-green-200 rounded-lg">
          <p class="text-green-600">{{ success }}</p>
        </div>

        <!-- Submit Button -->
        <div class="flex justify-end">
          <button
            type="submit"
            class="rounded-xl bg-[#6b705c] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#555a48] focus:outline-none focus:ring-4 focus:ring-[#6b705c]/20 disabled:cursor-not-allowed disabled:bg-slate-300"
            :disabled="loading || cowsLoading || milkableCows.length === 0 || Boolean(existingRecordForEntry)"
          >
            {{ loading ? 'Saving...' : existingRecordForEntry ? 'Record already exists' : 'Save daily record' }}
          </button>
        </div>
      </form>
      </div>
    </div>

    <!-- Statistics Cards -->
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 mb-1">This Week</p>
            <p class="text-2xl font-bold text-gray-900">{{ initialDataLoading ? '—' : `${stats.weekTotal} L` }}</p>
          </div>
          <Icon name="lucide:calendar-days" class="h-6 w-6 text-gray-600 sm:h-8 sm:w-8" />
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 mb-1">This Month</p>
            <p class="text-2xl font-bold text-gray-900">{{ initialDataLoading ? '—' : `${stats.monthTotal} L` }}</p>
          </div>
          <Icon name="lucide:calendar" class="h-6 w-6 text-gray-600 sm:h-8 sm:w-8" />
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 mb-1">Avg. per Record</p>
            <p class="text-2xl font-bold text-gray-900">{{ initialDataLoading ? '—' : `${stats.avgPerCow} L` }}</p>
          </div>
          <Icon name="lucide:trending-up" class="h-6 w-6 text-gray-600 sm:h-8 sm:w-8" />
        </div>
      </div>
    </div>

    <!-- Daily Totals Summary (All Cows) -->
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div class="mb-4">
        <h2 class="text-lg font-bold text-slate-900 sm:text-xl">Today’s herd total</h2>
        <p class="mt-1 text-sm text-slate-500">Milk recorded across all cows, grouped by session.</p>
      </div>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4 sm:gap-4">
        <div class="rounded-2xl border border-[#dfe2d5] bg-[#f7f7f2] p-3 text-center sm:p-4">
          <Icon name="lucide:sunrise" class="mx-auto mb-2 h-6 w-6 text-[#788260] sm:h-8 sm:w-8" />
          <p class="mb-1 text-sm text-[#5d6351]">Morning Total</p>
          <p class="text-xl font-bold text-[#50583f]">{{ initialDataLoading ? '—' : `${dailyTotals.morning} L` }}</p>
          <p class="mt-1 text-xs text-[#777c6c]">{{ initialDataLoading ? 'Loading…' : `${dailyTotals.morningCount} cows` }}</p>
        </div>
        <div class="rounded-2xl border border-[#d9dfd0] bg-[#f1f3ec] p-3 text-center sm:p-4">
          <Icon name="lucide:sun" class="mx-auto mb-2 h-6 w-6 text-[#707a59] sm:h-8 sm:w-8" />
          <p class="mb-1 text-sm text-[#5d6351]">Midday Total</p>
          <p class="text-xl font-bold text-[#50583f]">{{ initialDataLoading ? '—' : `${dailyTotals.midday} L` }}</p>
          <p class="mt-1 text-xs text-[#777c6c]">{{ initialDataLoading ? 'Loading…' : `${dailyTotals.middayCount} cows` }}</p>
        </div>
        <div class="rounded-2xl border border-[#e1dfd3] bg-[#f5f4ee] p-3 text-center sm:p-4">
          <Icon name="lucide:sunset" class="mx-auto mb-2 h-6 w-6 text-[#85866c] sm:h-8 sm:w-8" />
          <p class="mb-1 text-sm text-[#5d6351]">Evening Total</p>
          <p class="text-xl font-bold text-[#50583f]">{{ initialDataLoading ? '—' : `${dailyTotals.evening} L` }}</p>
          <p class="mt-1 text-xs text-[#777c6c]">{{ initialDataLoading ? 'Loading…' : `${dailyTotals.eveningCount} cows` }}</p>
        </div>
        <div class="rounded-2xl border border-[#bac3a7] bg-[#e7eadc] p-3 text-center shadow-sm sm:p-4">
          <Icon name="lucide:milk" class="mx-auto mb-2 h-6 w-6 text-[#626b4e] sm:h-8 sm:w-8" />
          <p class="mb-1 text-sm font-medium text-[#50583f]">Grand Total</p>
          <p class="text-xl font-bold text-[#3f4733]">{{ initialDataLoading ? '—' : `${dailyTotals.total} L` }}</p>
          <p class="mt-1 text-xs text-[#626b4e]">All sessions</p>
        </div>
      </div>
    </div>

    <!-- Production Alerts -->
    <div v-if="alerts.length > 0" class="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
      <div class="flex items-start">
        <Icon name="lucide:alert-triangle" class="w-5 h-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
        <div class="flex-1">
          <h3 class="text-sm font-medium text-yellow-800 mb-2">Production Alerts</h3>
          <ul class="space-y-1">
            <li v-for="alert in alerts" :key="alert.cow_id" class="text-sm text-yellow-700">
              <strong>{{ alert.cow_name }}</strong>: {{ alert.message }}
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Edit Modal -->
    <div v-if="showEditModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div class="p-6">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-semibold">Edit Production Record</h2>
            <button class="text-gray-400 hover:text-gray-600" @click="closeEditModal">
              <Icon name="lucide:x" class="w-6 h-6" />
            </button>
          </div>

          <form class="space-y-4" @submit.prevent="updateProduction">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Cow (Read-only) -->
              <div>
                <label for="edit_cow_display" class="block text-sm font-medium text-gray-700 mb-2">
                  Cow
                </label>
                <input
                  id="edit_cow_display"
                  type="text"
                  :value="`${editData.cow_name} (${editData.cow_tag_id})`"
                  disabled
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                >
              </div>

              <!-- Date (Read-only) -->
              <div>
                <label for="edit_date_display" class="block text-sm font-medium text-gray-700 mb-2">
                  Production Date
                </label>
                <input
                  id="edit_date_display"
                  type="text"
                  :value="formatDate(editData.production_date)"
                  disabled
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                >
              </div>

              <!-- Morning Yield -->
              <div>
                <label for="edit_morning_yield" class="block text-sm font-medium text-gray-700 mb-2">
                  Morning Yield (liters)
                </label>
                <input
                  id="edit_morning_yield"
                  v-model="editData.morning_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 12.50"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Morning Time -->
              <div>
                <label for="edit_morning_time" class="block text-sm font-medium text-gray-700 mb-2">
                  Morning Time
                </label>
                <input
                  id="edit_morning_time"
                  v-model="editData.morning_time"
                  type="time"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Evening Yield -->
              <div>
                <label for="edit_evening_yield" class="block text-sm font-medium text-gray-700 mb-2">
                  Evening Yield (liters)
                </label>
                <input
                  id="edit_evening_yield"
                  v-model="editData.evening_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 11.80"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Evening Time -->
              <div>
                <label for="edit_evening_time" class="block text-sm font-medium text-gray-700 mb-2">
                  Evening Time
                </label>
                <input
                  id="edit_evening_time"
                  v-model="editData.evening_time"
                  type="time"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Midday Yield -->
              <div>
                <label for="edit_midday_yield" class="block text-sm font-medium text-gray-700 mb-2">
                  Midday Yield (liters)
                  <span class="text-gray-400 font-normal text-xs ml-1">(optional)</span>
                </label>
                <input
                  id="edit_midday_yield"
                  v-model="editData.midday_yield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 8.00"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Midday Time -->
              <div>
                <label for="edit_midday_time" class="block text-sm font-medium text-gray-700 mb-2">
                  Midday Time
                </label>
                <input
                  id="edit_midday_time"
                  v-model="editData.midday_time"
                  type="time"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
              </div>

              <!-- Total (Calculated) -->
              <div>
                <span class="block text-sm font-medium text-gray-700 mb-2">
                  Total Daily Yield
                </span>
                <div class="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-600 font-medium">
                  {{ calculatedEditTotal }} liters
                </div>
              </div>
            </div>

            <!-- Notes -->
            <div>
              <label for="edit_notes" class="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                id="edit_notes"
                v-model="editData.notes"
                rows="3"
                placeholder="Any observations about milk quality, cow health, etc."
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <!-- Modal Actions -->
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                class="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                @click="closeEditModal"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="loadingEdit"
                class="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
              >
                {{ loadingEdit ? 'Updating...' : 'Update Record' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Export Modal -->
    <div v-if="showExportModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div class="p-6">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-semibold">Export Production Data</h2>
            <button class="text-gray-400 hover:text-gray-600" @click="showExportModal = false">
              <Icon name="lucide:x" class="w-6 h-6" />
            </button>
          </div>

          <form class="space-y-4" @submit.prevent="generateExport">
            <!-- Cow Selection -->
            <div>
              <label for="export-cow" class="block text-sm font-medium text-gray-700 mb-2">Select Cow</label>
              <select
                id="export-cow"
                v-model="exportConfig.cowId"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Cows</option>
                <option v-for="cow in cows" :key="cow.id" :value="cow.id">
                  {{ cow.name }}{{ cow.tag_id ? ` (${cow.tag_id})` : '' }}
                </option>
              </select>
            </div>

            <!-- Time Period Type -->
            <div>
              <label for="export-period" class="block text-sm font-medium text-gray-700 mb-2">Time Period</label>
              <select
                id="export-period"
                v-model="exportConfig.periodType"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last 365 Days</option>
                <option value="custom">Custom Range</option>
                <option value="all">All Time</option>
              </select>
            </div>

            <!-- Custom Date Range -->
            <div v-if="exportConfig.periodType === 'custom'" class="grid grid-cols-2 gap-4">
              <div>
                <label for="export-start-date" class="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                <input
                  id="export-start-date"
                  v-model="exportConfig.startDate"
                  type="date"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
              </div>
              <div>
                <label for="export-end-date" class="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                <input
                  id="export-end-date"
                  v-model="exportConfig.endDate"
                  type="date"
                  class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
              </div>
            </div>

            <!-- Actions -->
            <div class="flex justify-end gap-3 pt-4">
              <button
                type="button"
                class="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
                @click="showExportModal = false"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center"
              >
                <Icon name="lucide:download" class="w-4 h-4 mr-2" />
                Download CSV
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Production History -->
    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
      <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h2 class="text-lg md:text-xl font-semibold">Production History</h2>
        
        <!-- Filters and Export -->
        <div class="flex flex-wrap gap-2 sm:gap-3">
          <button
            v-if="filteredProduction.length > 0"
            class="px-3 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition text-xs sm:text-sm font-medium inline-flex items-center"
            @click="showExportModal = true"
          >
            <Icon name="lucide:download" class="w-4 h-4 mr-1 sm:mr-2" />
            Export
          </button>
          <label class="contents">
            <span class="sr-only">Filter history by cow</span>
            <select
              id="history-cow-filter"
              v-model="filterCow"
              class="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-xs sm:text-sm"
            >
              <option value="">All Cows</option>
              <option v-for="cow in cows" :key="cow.id" :value="cow.id">
                {{ cow.name }}
              </option>
            </select>
          </label>

          <label class="contents">
            <span class="sr-only">Filter history by period</span>
            <select
              id="history-period-filter"
              v-model="filterPeriod"
              class="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-xs sm:text-sm"
            >
              <option value="1">Today</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="365">Last 365 days</option>
              <option value="all">All time</option>
            </select>
          </label>
        </div>
      </div>

      <!-- Loading State -->
      <output v-if="loadingHistory" aria-live="polite" aria-busy="true" class="block py-8">
        <LoadingState :boxed="false" text="Loading production records…" size="sm" />
      </output>

      <div v-else-if="historyError" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
        <Icon name="lucide:cloud-alert" class="mx-auto h-8 w-8 text-rose-600" />
        <p class="mt-2 font-semibold text-rose-900">Production history couldn’t be loaded</p>
        <p class="mt-1 text-sm text-rose-700">{{ historyError }}</p>
        <button class="mt-4 rounded-xl bg-[#6b705c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#555a48]" @click="loadProductionRecords">Try again</button>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredProduction.length === 0" class="rounded-2xl bg-stone-50 px-5 py-10 text-center">
        <Icon name="lucide:milk-off" class="w-16 h-16 text-gray-300 mx-auto mb-3" />
        <p class="font-semibold text-slate-800">{{ productionRecords.length ? 'No records match these filters' : 'No milk entries yet' }}</p>
        <p class="mt-1 text-sm text-slate-500">{{ productionRecords.length ? 'Choose a wider date range or another cow to see more history.' : 'Add a milking above to start your production history.' }}</p>
      </div>

      <!-- Compact production cards on mobile -->
      <template v-else>
      <div class="space-y-3 lg:hidden">
        <article v-for="record in filteredProduction" :key="record.id" class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="flex items-start justify-between gap-3 p-4">
            <div class="min-w-0">
              <h3 class="truncate font-bold text-slate-900">{{ record.cow_name }}</h3>
              <p v-if="record.cow_tag_id" class="mt-0.5 text-xs text-slate-500">Tag {{ record.cow_tag_id }}</p>
              <p class="mt-1 text-xs font-medium text-slate-500">{{ formatDate(record.production_date) }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Daily total</p>
              <p class="mt-0.5 text-lg font-bold text-[#48513b]">{{ getRecordTotal(record).toFixed(2) }} <span class="text-xs font-semibold">L</span></p>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2 border-y border-slate-100 bg-stone-50/70 p-3">
            <div class="rounded-xl bg-white px-2 py-2 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Morning</p>
              <p class="mt-1 text-sm font-bold text-slate-800">{{ record.morning_yield || 0 }} L</p>
              <p v-if="record.morning_time" class="mt-0.5 text-[10px] text-slate-500">{{ formatTimeDisplay(record.morning_time) }}</p>
            </div>
            <div class="rounded-xl bg-white px-2 py-2 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Midday</p>
              <p class="mt-1 text-sm font-bold text-slate-800">{{ record.midday_yield || 0 }} L</p>
              <p v-if="record.midday_time && record.midday_yield" class="mt-0.5 text-[10px] text-slate-500">{{ formatTimeDisplay(record.midday_time) }}</p>
            </div>
            <div class="rounded-xl bg-white px-2 py-2 text-center">
              <p class="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Evening</p>
              <p class="mt-1 text-sm font-bold text-slate-800">{{ record.evening_yield || 0 }} L</p>
              <p v-if="record.evening_time" class="mt-0.5 text-[10px] text-slate-500">{{ formatTimeDisplay(record.evening_time) }}</p>
            </div>
          </div>

          <div class="flex justify-end gap-2 p-3">
            <button type="button" class="rounded-lg px-3 py-2 text-sm font-semibold text-[#626b4e] hover:bg-[#f0f1e9]" @click="editRecord(record)">Edit</button>
            <button type="button" class="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-700" @click="deleteRecord(record.id)">Delete</button>
          </div>
        </article>
      </div>

      <!-- Full production table on larger screens -->
      <div class="hidden overflow-x-auto lg:block">
        <table class="w-full min-w-[720px]">
          <thead class="border-b border-slate-200 bg-stone-50">
            <tr>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Date</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Cow</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Morning</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider hidden sm:table-cell">Midday</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Evening</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Total</th>
              <th class="px-3 md:px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="record in filteredProduction" :key="record.id" class="transition-colors hover:bg-stone-50/80">
              <td class="px-3 md:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-gray-900">
                {{ formatDate(record.production_date) }}
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap">
                <div class="text-xs md:text-sm font-medium text-gray-900">{{ record.cow_name }}</div>
                <div class="text-xs text-gray-500">{{ record.cow_tag_id }}</div>
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap">
                <div class="text-xs md:text-sm text-gray-900">{{ record.morning_yield || 0 }} L</div>
                <div v-if="record.morning_time" class="text-xs text-gray-500 hidden md:block">{{ record.morning_time }}</div>
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap hidden sm:table-cell">
                <div class="text-xs md:text-sm text-gray-900">{{ record.midday_yield || 0 }} L</div>
                <div v-if="record.midday_time && record.midday_yield" class="text-xs text-gray-500 hidden md:block">{{ record.midday_time }}</div>
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap">
                <div class="text-xs md:text-sm text-gray-900">{{ record.evening_yield || 0 }} L</div>
                <div v-if="record.evening_time" class="text-xs text-gray-500 hidden md:block">{{ record.evening_time }}</div>
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap text-xs md:text-sm font-bold text-gray-900">
                {{ getRecordTotal(record).toFixed(2) }} L
              </td>
              <td class="px-3 md:px-4 py-3 whitespace-nowrap text-xs md:text-sm space-x-1 md:space-x-2">
                <button
                  type="button"
                  class="text-gray-700 hover:text-gray-900 font-medium"
                  @click="editRecord(record)"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="inline-flex items-center rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white transition hover:bg-red-700"
                  @click="deleteRecord(record.id)"
                >
                  Delete
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Cow, MilkProduction } from '~/types'
import ScrollableTimePicker from '~/components/ui/ScrollableTimePicker.vue'

definePageMeta({
  middleware: 'auth'
})

const toast = useAppToast()
const { getAuthToken } = useClerkAuth()
const { fetchCows, isMilkable, loading: cowsLoading, error: cowsError } = useCows()

type MilkProductionRecord = Omit<MilkProduction, 'total_yield'> & {
  total_yield: number | string | null
  cow_name: string
  cow_tag_id: string | null
}
type MilkingSession = 'morning' | 'midday' | 'evening'

const localDateString = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'
}).format(new Date(`${String(value).slice(0, 10)}T00:00:00Z`))
const formatTimeDisplay = (value: string) => {
  const [hours, minutes] = value.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
    .format(new Date(2000, 0, 1, hours, minutes))
}
const getRecordTotal = (record: MilkProductionRecord) => {
  if (record.total_yield !== null && record.total_yield !== undefined && record.total_yield !== '') {
    const storedTotal = Number(record.total_yield)
    if (Number.isFinite(storedTotal)) return storedTotal
  }

  return [record.morning_yield, record.midday_yield, record.evening_yield]
    .reduce((sum, amount) => sum + (Number(amount) || 0), 0)
}

// Form data
const formData = ref({
  cow_id: '',
  production_date: localDateString(),
  morning_yield: '',
  morning_time: '',
  midday_yield: '',
  midday_time: '',
  evening_yield: '',
  evening_time: '',
  notes: ''
})
const timeAdjustmentSession = ref<MilkingSession | null>(null)

// State
const cows = ref<Cow[]>([])
const milkableCows = computed(() => cows.value.filter(cow => isMilkable(cow.status)))
const productionRecords = ref<MilkProductionRecord[]>([])
const existingRecordForEntry = computed(() => productionRecords.value.find(record =>
  record.cow_id === formData.value.cow_id
  && String(record.production_date).slice(0, 10) === formData.value.production_date
))
const loading = ref(false)
const initialDataLoading = ref(true)
const loadingHistory = ref(true)
const historyError = ref('')
const error = ref('')
const success = ref('')
const filterCow = ref('')
const filterPeriod = ref('30')
const alerts = ref<{ cow_id: string; cow_name: string; message: string }[]>([])

// Expert Modal State
const showExportModal = ref(false)
const exportConfig = ref({
  cowId: '',
  periodType: 'month', // today, week, month, year, custom, all
  startDate: localDateString(),
  endDate: localDateString()
})

// Edit modal state
const showEditModal = ref(false)
const loadingEdit = ref(false)
const editData = ref({
  id: '',
  cow_id: '',
  cow_name: '',
  cow_tag_id: '',
  production_date: '',
  morning_yield: '',
  morning_time: '',
  midday_yield: '',
  midday_time: '',
  evening_yield: '',
  evening_time: '',
  notes: ''
})

// Stats
const stats = ref({
  weekTotal: 0,
  monthTotal: 0,
  avgPerCow: 0
})

// Computed
const todayDate = computed(() => localDateString())
const localClock = ref(new Date())
const currentTimeLabel = computed(() => `Local time · ${new Intl.DateTimeFormat(undefined, {
  hour: 'numeric', minute: '2-digit'
}).format(localClock.value)}`)
const activeSession = computed(() => {
  const hour = localClock.value.getHours()
  if (hour >= 4 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 16) return 'midday'
  return 'evening'
})

const calculatedTotal = computed(() => {
  const morningValue = formData.value.morning_yield
  const middayValue = formData.value.midday_yield
  const eveningValue = formData.value.evening_yield
  
  const morning = morningValue === '' || morningValue === null ? 0 : Number.parseFloat(String(morningValue))
  const midday = middayValue === '' || middayValue === null ? 0 : Number.parseFloat(String(middayValue))
  const evening = eveningValue === '' || eveningValue === null ? 0 : Number.parseFloat(String(eveningValue))
  
  const total = (Number.isNaN(morning) ? 0 : morning) + 
                (Number.isNaN(midday) ? 0 : midday) + 
                (Number.isNaN(evening) ? 0 : evening)
  
  return total.toFixed(2)
})

const calculatedEditTotal = computed(() => {
  const morningValue = editData.value.morning_yield
  const middayValue = editData.value.midday_yield
  const eveningValue = editData.value.evening_yield
  
  const morning = morningValue === '' || morningValue === null ? 0 : Number.parseFloat(String(morningValue))
  const midday = middayValue === '' || middayValue === null ? 0 : Number.parseFloat(String(middayValue))
  const evening = eveningValue === '' || eveningValue === null ? 0 : Number.parseFloat(String(eveningValue))
  
  const total = (Number.isNaN(morning) ? 0 : morning) + 
                (Number.isNaN(midday) ? 0 : midday) + 
                (Number.isNaN(evening) ? 0 : evening)
  
  return total.toFixed(2)
})

const filteredProduction = computed(() => {
  let filtered = productionRecords.value

  // Filter by cow
  if (filterCow.value) {
    filtered = filtered.filter(r => r.cow_id === filterCow.value)
  }

  // Filter by period
  if (filterPeriod.value !== 'all') {
    const days = Number.parseInt(filterPeriod.value)
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    filtered = filtered.filter(r => new Date(r.production_date) >= cutoffDate)
  }

  return filtered
})

watch([() => formData.value.cow_id, () => formData.value.production_date], () => {
  error.value = ''
})

// Daily totals for all cows (herd summary)
const dailyTotals = computed(() => {
  const today = localDateString()
  const todayRecords = productionRecords.value.filter(r => r.production_date === today)
  
  let morningTotal = 0
  let middayTotal = 0
  let eveningTotal = 0
  let morningCount = 0
  let middayCount = 0
  let eveningCount = 0
  
  todayRecords.forEach(record => {
    const morning = Number.parseFloat(record.morning_yield) || 0
    const midday = Number.parseFloat(record.midday_yield) || 0
    const evening = Number.parseFloat(record.evening_yield) || 0
    
    if (morning > 0) {
      morningTotal += morning
      morningCount++
    }
    if (midday > 0) {
      middayTotal += midday
      middayCount++
    }
    if (evening > 0) {
      eveningTotal += evening
      eveningCount++
    }
  })
  
  return {
    morning: morningTotal.toFixed(2),
    midday: middayTotal.toFixed(2),
    evening: eveningTotal.toFixed(2),
    total: (morningTotal + middayTotal + eveningTotal).toFixed(2),
    morningCount,
    middayCount,
    eveningCount
  }
})

// Methods

async function loadCows() {
  cows.value = await fetchCows({ orderBy: 'name' })
}

function captureEntryTime(session: MilkingSession, event: Event) {
  const yieldField = `${session}_yield` as const
  const timeField = `${session}_time` as const
  const amount = (event.target as HTMLInputElement).value
  formData.value[yieldField] = amount

  if (amount === '') {
    formData.value[timeField] = ''
    return
  }
  if (Number(amount) <= 0 || formData.value[timeField]) return

  formData.value[timeField] = getCurrentLocalTime()
}

function toggleTimeAdjustment(session: MilkingSession) {
  if (timeAdjustmentSession.value !== session) {
    const timeField = `${session}_time` as const
    if (!formData.value[timeField]) formData.value[timeField] = getCurrentLocalTime()
  }
  timeAdjustmentSession.value = timeAdjustmentSession.value === session ? null : session
}

function getCurrentLocalTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

async function loadProductionRecords() {
  loadingHistory.value = true
  historyError.value = ''
  try {
    const token = await getAuthToken()
    if (!token) throw new Error('Your session has expired. Please sign in again.')
    const response = await $fetch<{ success: boolean; data: MilkProductionRecord[] }>('/api/milk-production', {
      headers: { Authorization: `Bearer ${token}` }
    })
    productionRecords.value = response.data || []
  } catch (err) {
    console.error('Error loading production records:', err)
    historyError.value = getErrorMessage(err)
    toast.error(`Could not load production history: ${historyError.value}`)
  } finally {
    loadingHistory.value = false
  }
}

function loadStats() {
  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - 7)
  const monthStart = new Date(now)
  monthStart.setDate(now.getDate() - 30)
  const totalFor = (fromDate) => productionRecords.value
    .filter(record => new Date(record.production_date) >= fromDate)
    .reduce((sum, record) => sum + getRecordTotal(record), 0)
  stats.value.weekTotal = totalFor(weekStart).toFixed(2)
  stats.value.monthTotal = totalFor(monthStart).toFixed(2)
  stats.value.avgPerCow = productionRecords.value.length
    ? (productionRecords.value.reduce((sum, record) => sum + getRecordTotal(record), 0) / productionRecords.value.length).toFixed(2)
    : '0.00'
}

async function addProduction() {
  const sessionYields = [formData.value.morning_yield, formData.value.midday_yield, formData.value.evening_yield]
    .map(value => value === '' ? 0 : Number(value))
  if (sessionYields.some(value => !Number.isFinite(value) || value < 0) || !sessionYields.some(value => value > 0)) {
    error.value = 'Enter at least one milking amount greater than zero.'
    return
  }

  try {
    loading.value = true
    error.value = ''
    success.value = ''
    const token = await getAuthToken()
    if (!token) throw new Error('Please sign in again')
    await $fetch('/api/milk-production/create', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData.value
    })
    formData.value = {
      cow_id: '',
      production_date: localDateString(),
      morning_yield: '',
      morning_time: '',
      midday_yield: '',
      midday_time: '',
      evening_yield: '',
      evening_time: '',
      notes: ''
    }
    await loadProductionRecords()
    loadStats()
    success.value = 'Milk production recorded successfully!'
    toast.success(success.value)
  } catch (err) {
    console.error('Error adding production:', err)
    error.value = getErrorMessage(err)
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}

async function deleteRecord(id: string) {
  if (!confirm('Are you sure you want to delete this production record?')) return
  try {
    const token = await getAuthToken()
    if (!token) throw new Error('Please sign in again')
    await $fetch(`/api/milk-production/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    })
    productionRecords.value = productionRecords.value.filter(record => record.id !== id)
    loadStats()
    toast.success('Production record deleted successfully!')
  } catch (err) {
    console.error('Error deleting record:', err)
    error.value = getErrorMessage(err)
    toast.error(error.value)
  }
}

function generateExport() {
  try {
    let records = productionRecords.value

    // Filter by cow
    if (exportConfig.value.cowId) {
      records = records.filter(r => r.cow_id === exportConfig.value.cowId)
    }

    // Filter by date
    if (exportConfig.value.periodType !== 'all') {
      const today = new Date()
      let startDate = new Date()
      let endDate = new Date()

      switch (exportConfig.value.periodType) {
        case 'today':
          startDate = today
          endDate = today
          break
        case 'week':
          startDate.setDate(today.getDate() - 7)
          break
        case 'month':
          startDate.setDate(today.getDate() - 30)
          break
        case 'year':
          startDate.setDate(today.getDate() - 365)
          break
        case 'custom':
          startDate = new Date(exportConfig.value.startDate)
          endDate = new Date(exportConfig.value.endDate)
          break
      }

      // Reset hours to compare dates only
      startDate.setHours(0, 0, 0, 0)
      endDate.setHours(23, 59, 59, 999)

      records = records.filter(r => {
        const recordDate = new Date(r.production_date)
        return recordDate >= startDate && recordDate <= endDate
      })
    }

    if (records.length === 0) {
      toast.error('No records found for the selected criteria')
      return
    }

    // Prepare CSV headers
    const headers = ['Date', 'Cow Name', 'Tag ID', 'Morning Yield (L)', 'Morning Time', 'Midday Yield (L)', 'Midday Time', 'Evening Yield (L)', 'Evening Time', 'Total Yield (L)', 'Notes']
    
    // Prepare CSV rows
    const rows = records.map(record => [
      record.production_date,
      record.cow_name,
      record.cow_tag_id,
      record.morning_yield || '0',
      record.morning_time || '',
      record.midday_yield || '0',
      record.midday_time || '',
      record.evening_yield || '0',
      record.evening_time || '',
      getRecordTotal(record).toFixed(2),
      record.notes || ''
    ])

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    
    let filename = 'milk-production'
    if (exportConfig.value.cowId) {
      const cow = cows.value.find(c => c.id === exportConfig.value.cowId)
      if (cow) {
        filename += `-${cow.name.replaceAll(/[^a-z0-9]/gi, '_').toLowerCase()}`
      }
    }
    
    // Add date range to filename
    const dateStr = new Date().toISOString().split('T')[0]
    filename += `-${exportConfig.value.periodType}-${dateStr}.csv`

    link.setAttribute('href', url)
    link.setAttribute('download', filename)
    link.style.visibility = 'hidden'
    
    document.body.appendChild(link)
    link.click()
    link.remove()

    toast.success(`Exported ${records.length} records successfully!`)
    showExportModal.value = false
  } catch (err) {
    console.error('Error exporting CSV:', err)
    toast.error('Failed to export data')
  }
}

function editRecord(record) {
  editData.value = {
    id: record.id,
    cow_id: record.cow_id,
    cow_name: record.cow_name,
    cow_tag_id: record.cow_tag_id,
    production_date: record.production_date,
    morning_yield: record.morning_yield || '',
    morning_time: record.morning_time || '',
    midday_yield: record.midday_yield || '',
    midday_time: record.midday_time || '',
    evening_yield: record.evening_yield || '',
    evening_time: record.evening_time || '',
    notes: record.notes || ''
  }
  showEditModal.value = true
}

function editExistingRecordForEntry() {
  const record = existingRecordForEntry.value
  if (!record) return

  editRecord(record)
  for (const session of ['morning', 'midday', 'evening'] as const) {
    const yieldField = `${session}_yield` as const
    const timeField = `${session}_time` as const
    if (formData.value[yieldField] !== '') {
      editData.value[yieldField] = formData.value[yieldField]
      if (formData.value[timeField]) editData.value[timeField] = formData.value[timeField]
    }
  }
}

async function updateProduction() {
  try {
    loadingEdit.value = true
    const token = await getAuthToken()
    if (!token) throw new Error('Please sign in again')
    await $fetch(`/api/milk-production/${editData.value.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        morning_yield: Number(editData.value.morning_yield) || 0,
        morning_time: editData.value.morning_time || null,
        midday_yield: Number(editData.value.midday_yield) || 0,
        midday_time: editData.value.midday_time || null,
        evening_yield: Number(editData.value.evening_yield) || 0,
        evening_time: editData.value.evening_time || null,
        notes: editData.value.notes || null
      }
    })
    await loadProductionRecords()
    loadStats()
    closeEditModal()
    toast.success('Production record updated successfully!')
  } catch (err) {
    console.error('Error updating production:', err)
    error.value = getErrorMessage(err)
    toast.error(error.value)
  } finally {
    loadingEdit.value = false
  }
}

function closeEditModal() {
  showEditModal.value = false
  editData.value = {
    id: '',
    cow_id: '',
    cow_name: '',
    cow_tag_id: '',
    production_date: '',
    morning_yield: '',
    morning_time: '',
    midday_yield: '',
    midday_time: '',
    evening_yield: '',
    evening_time: '',
    notes: ''
  }
}



// Lifecycle
let localClockInterval: ReturnType<typeof setInterval> | undefined

onMounted(async () => {
  localClockInterval = setInterval(() => {
    localClock.value = new Date()
  }, 60_000)

  // Load all cows and filter for milkable
  try {
    await Promise.all([loadCows(), loadProductionRecords()])
    loadStats()
  } finally {
    initialDataLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (localClockInterval) clearInterval(localClockInterval)
})
</script>
