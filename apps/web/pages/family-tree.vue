<template>
  <div class="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:min-h-screen">
    <!-- Tree controls are available after a root cow is selected. -->
    <div v-if="rootCowId" class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label for="root-select" class="flex min-w-0 flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:flex-initial">
          Cow
          <span class="relative">
            <select id="root-select" v-model="rootCowId" class="w-full appearance-none rounded-xl border border-[#dfe2d8] bg-white px-3 py-2.5 pr-10 text-sm font-normal normal-case tracking-normal text-slate-900 shadow-sm outline-none transition focus:border-[#858e73] focus:ring-2 focus:ring-[#727d62]/20 sm:w-72">
              <option v-for="cow in sortedCows" :key="cow.id" :value="cow.id">{{ cow.name }}{{ cow.tag_id ? ` (${cow.tag_id})` : '' }}</option>
            </select>
            <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </span>
        </label>
        <button class="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfe2d8] bg-white px-3 py-2.5 text-sm font-medium text-[#4f5b44] shadow-sm transition hover:bg-[#f7f8f3] focus:outline-none focus:ring-2 focus:ring-[#727d62]/20 disabled:cursor-wait disabled:opacity-60" type="button" :disabled="loadingCows" @click="refresh">
          <Icon name="lucide:refresh-cw" class="h-4 w-4" :class="loadingCows ? 'animate-spin' : ''" />{{ loadingCows ? 'Refreshing…' : 'Refresh' }}
        </button>
      </div>
    </div>

    <!-- Main Content -->
      <div class="relative flex flex-1 overflow-hidden">
      <!-- Canvas Area -->
      <div class="relative flex-1 overflow-auto bg-[radial-gradient(ellipse_at_top,_#ffffff_0%,_#f7f8f5_62%,_#f1f3ed_100%)] p-3 sm:p-6">
        <ClientOnly>
          <FamilyTreeCanvas 
            v-if="rootCowId"
            :cow-id="rootCowId" 
            :cows="allCows"
            :selected-id="selectedId"
            @node-click="handleNodeClick"
            @add-parent="openParentDialog"
          />
          <div v-else class="flex min-h-[calc(100dvh-12rem)] items-center justify-center px-4 py-8 sm:min-h-[calc(100dvh-10rem)]">
            <div v-if="loadingCows" class="rounded-2xl border border-[#e3e5dc] bg-white px-8 py-7 shadow-sm">
              <LoadingState :boxed="false" :use-icon="false" text="Loading your herd…" size="sm" />
            </div>
            <div v-else-if="treeLoadError" class="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm sm:p-9" role="alert">
              <Icon name="lucide:cloud-alert" class="mx-auto h-6 w-6 text-rose-600" />
              <h2 class="mt-3 text-lg font-semibold text-slate-900">Your herd couldn’t be loaded</h2>
              <p class="mt-1 text-sm text-slate-600">{{ treeLoadError }}</p>
              <UButton class="mt-4" color="primary" icon="i-lucide-refresh-cw" @click="refresh">Try again</UButton>
            </div>
            <div v-else-if="allCows.length === 0" class="w-full max-w-md rounded-2xl border border-[#e3e5dc] bg-white p-7 text-center shadow-sm sm:p-9">
              <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:users-round" class="h-5 w-5" /></span>
              <h2 class="mt-4 text-lg font-semibold text-slate-900">No cows yet</h2>
              <p class="mt-1 text-sm text-slate-600">Add a cow to build your family tree.</p>
              <UButton to="/add-cow" color="primary" icon="i-lucide-plus" class="mt-5">Add cow</UButton>
            </div>
            <div v-else class="w-full max-w-md rounded-2xl border border-[#e3e5dc] bg-white px-7 py-9 text-center shadow-sm sm:px-10">
              <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0f2ea] text-[#667255]"><Icon name="lucide:network" class="h-5 w-5" /></span>
              <h2 class="mt-4 text-lg font-semibold text-slate-900">Choose a cow to begin</h2>
              <p class="mt-1 text-sm text-slate-600">Your family tree will appear here.</p>
            </div>
          </div>
          <template #fallback><output class="flex min-h-96 items-center justify-center" aria-live="polite" aria-busy="true"><LoadingState :boxed="false" :use-icon="false" text="Preparing family tree…" /></output></template>
        </ClientOnly>
      </div>

      <!-- Mobile overlay (when sidebar open) -->
      <button
        v-if="selectedId"
        type="button"
        class="absolute inset-0 z-20 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
        aria-label="Close details panel"
        @click="selectedId = ''"
      />

      <!-- Sidebar (doesn't steal width on mobile) -->
      <aside
        v-if="selectedCow"
        class="absolute right-0 top-0 z-30 h-full w-[min(20rem,88vw)] overflow-y-auto border-l border-[#e3e5dc] bg-white shadow-2xl transition-transform duration-300 lg:static lg:z-20 lg:shadow-sm"
        :class="selectedId ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'"
        aria-label="Cow details"
      >
        <div class="flex items-start justify-between gap-3 border-b border-[#ecece5] bg-[#fafaf7] p-4">
          <div class="min-w-0"><p class="text-xs font-bold uppercase tracking-wide text-[#788268]">Family member</p><h2 class="mt-1 truncate text-base font-semibold text-slate-900">{{ selectedCow.name }}</h2><p class="mt-0.5 text-xs text-slate-500">{{ selectedCow.tag_id ? `Tag ${selectedCow.tag_id}` : 'No tag recorded' }}</p></div>
          <button type="button" class="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-slate-800 lg:hidden" aria-label="Close cow details" @click="selectedId = ''"><Icon name="lucide:x" class="h-4 w-4" /></button>
        </div>
        <div class="space-y-3 p-4">
          <div class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-3"><p class="text-xs text-slate-500">Breed</p><p class="mt-1 text-sm font-medium capitalize text-slate-800">{{ selectedCow.breed || 'Not recorded' }}</p></div>
          <div class="rounded-xl border border-[#e8e9e1] bg-[#fafaf7] p-3"><p class="text-xs text-slate-500">Status</p><p class="mt-1 text-sm font-medium capitalize text-slate-800">{{ selectedCow.status || 'Not recorded' }}</p></div>
          <div class="grid grid-cols-2 gap-2">
            <div class="rounded-xl border border-[#e8e9e1] bg-white p-3"><p class="text-xs text-slate-500">Sire</p><p class="mt-1 truncate text-sm font-medium text-slate-800">{{ selectedCow.sire || cowName(selectedCow.sire_id) || 'Unknown' }}</p></div>
            <div class="rounded-xl border border-[#e8e9e1] bg-white p-3"><p class="text-xs text-slate-500">Dam</p><p class="mt-1 truncate text-sm font-medium text-slate-800">{{ selectedCow.dam || cowName(selectedCow.dam_id) || 'Unknown' }}</p></div>
          </div>
          <UButton :to="`/cow/${selectedCow.id}?tab=overview`" color="primary" icon="i-lucide-arrow-up-right" class="w-full">Open cow profile</UButton>
        </div>
      </aside>
    </div>

    <div v-if="parentDialog" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm" @click.self="closeParentDialog">
      <dialog open class="m-0 w-full max-w-lg overflow-hidden rounded-2xl border border-[#e3e5dc] bg-white p-0 text-left shadow-2xl" aria-labelledby="parent-dialog-title">
        <header class="border-b border-[#ecece5] bg-[#fafaf7] px-5 py-4 sm:px-6">
          <p class="text-xs font-bold uppercase tracking-[0.14em] text-[#788268]">{{ parentDialog.role === 'sire' ? 'Sire' : 'Dam' }} profile</p>
          <h2 id="parent-dialog-title" class="mt-1 text-lg font-semibold text-slate-900">Link parent</h2>
          <p class="mt-1 text-sm text-slate-600">Connect an existing cow or add a parent from outside your herd.</p>
        </header>

        <div class="space-y-4 p-5 sm:p-6">
          <div class="grid grid-cols-2 rounded-xl bg-[#f3f4ef] p-1 text-sm">
            <button type="button" class="rounded-lg px-3 py-2 font-medium transition" :class="parentMode === 'external' ? 'bg-white text-[#4f5b44] shadow-sm' : 'text-slate-500 hover:text-slate-800'" @click="parentMode = 'external'">New profile</button>
            <button type="button" class="rounded-lg px-3 py-2 font-medium transition" :class="parentMode === 'existing' ? 'bg-white text-[#4f5b44] shadow-sm' : 'text-slate-500 hover:text-slate-800'" @click="parentMode = 'existing'">Existing cow</button>
          </div>

          <template v-if="parentMode === 'external'">
            <label class="block text-sm font-medium text-slate-700">Parent name *
              <input v-model="externalParentName" required maxlength="120" class="mt-1.5 block w-full rounded-xl border border-[#dfe2d8] px-3.5 py-3 text-sm outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15" placeholder="Name on the pedigree or semen record">
            </label>
            <label class="block text-sm font-medium text-slate-700">Breed <span class="font-normal text-slate-500">(optional)</span>
              <select v-model="externalParentBreedSelection" class="mt-1.5 block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15">
                <option value="">Choose a breed…</option>
                <option v-for="breed in cowBreeds" :key="breed" :value="breed">{{ breed }}</option>
                <option value="__other__">Other / enter breed</option>
              </select>
              <input v-if="externalParentBreedSelection === '__other__'" v-model="externalParentCustomBreed" maxlength="100" class="mt-2 block w-full rounded-xl border border-[#dfe2d8] px-3.5 py-3 text-sm outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15" placeholder="Enter breed">
            </label>
            <label class="block text-sm font-medium text-slate-700">Registration or semen code <span class="font-normal text-slate-500">(optional)</span>
              <input v-model="externalParentReference" maxlength="100" class="mt-1.5 block w-full rounded-xl border border-[#dfe2d8] px-3.5 py-3 text-sm outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15" placeholder="Enter a code if known">
            </label>
            <p class="rounded-xl bg-[#f7f8f3] px-3 py-2.5 text-xs leading-5 text-slate-600">This creates a pedigree-only profile. It won’t be counted as one of your herd animals.</p>
          </template>

          <label v-else class="block text-sm font-medium text-slate-700">Choose a cow
            <select v-model="existingParentId" class="mt-1.5 block min-h-11 w-full rounded-xl border border-[#dfe2d8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#858e73] focus:ring-4 focus:ring-[#727d62]/15">
              <option value="" disabled>Select a profile…</option>
              <option v-for="cow in eligibleParentCandidates" :key="cow.id" :value="cow.id">{{ cow.name }}{{ cow.tag_id ? ` · ${cow.tag_id}` : '' }}{{ cow.is_external ? ' · External' : '' }}</option>
            </select>
            <p v-if="eligibleParentCandidates.length === 0" class="mt-1.5 text-xs text-slate-500">No matching cow profiles. Create a new parent profile instead.</p>
          </label>

          <p v-if="parentDialogError" class="text-sm text-rose-700" role="alert">{{ parentDialogError }}</p>
        </div>

        <footer class="flex justify-end gap-2 border-t border-[#ecece5] bg-[#fafaf7] px-5 py-4 sm:px-6">
          <UButton color="neutral" variant="ghost" :disabled="savingParent" @click="closeParentDialog">Cancel</UButton>
          <UButton color="primary" :loading="savingParent" :disabled="!canSaveParent" icon="i-lucide-link" @click="saveParent">Link parent</UButton>
        </footer>
      </dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Cow } from '~/types'
import { getErrorMessage } from '~/utils/errorHandler'
import { cowBreeds } from '~/utils/cowBreeds'

definePageMeta({
  layout: 'default',
  middleware: 'auth'
})

const { fetchCows, linkCowParent, error: cowsFetchError } = useCows()
const toast = useAppToast()

// State
const rootCowId = ref('')
const selectedId = ref('')
const allCows = ref<Cow[]>([])
const loadingCows = ref(true)
const treeLoadError = ref('')
const parentDialog = ref<{ cowId: string; role: 'sire' | 'dam'; name?: string } | null>(null)
const parentMode = ref<'external' | 'existing'>('external')
const externalParentName = ref('')
const externalParentBreedSelection = ref('')
const externalParentCustomBreed = ref('')
const externalParentReference = ref('')
const existingParentId = ref('')
const parentDialogError = ref('')
const savingParent = ref(false)

const sortedCows = computed(() => {
  return [...allCows.value].sort((a, b) => a.name.localeCompare(b.name))
})
const selectedCow = computed(() => allCows.value.find(cow => cow.id === selectedId.value) || null)
const cowName = (id?: string) => id ? allCows.value.find(cow => cow.id === id)?.name : undefined
const eligibleParentCandidates = computed(() => allCows.value.filter((cow) => {
  if (cow.id === parentDialog.value?.cowId) return false
  return parentDialog.value?.role === 'sire' ? cow.status === 'bull' : cow.status !== 'bull'
}))
const canSaveParent = computed(() => !savingParent.value && (parentMode.value === 'external'
  ? Boolean(externalParentName.value.trim())
  : Boolean(existingParentId.value)))

watch(rootCowId, () => { selectedId.value = '' })

// Methods
const loadCows = async () => {
  loadingCows.value = true
  treeLoadError.value = ''
  try {
    const cows = await fetchCows({ includeExternal: true })
    if (cowsFetchError.value) throw new Error(cowsFetchError.value)
    allCows.value = cows
  } catch (error: unknown) {
    treeLoadError.value = getErrorMessage(error)
    console.error('Failed to load cows', error)
  } finally {
    loadingCows.value = false
  }
}

const handleNodeClick = (node: string | { id: string }) => {
  // If node object passed (from graph), use node.id. If string (from sidebar), use directly
  const id = typeof node === 'string' ? node : node?.id
  if (id && allCows.value.some(cow => cow.id === id)) selectedId.value = id
}

const openParentDialog = (parent: { cowId: string; role: 'sire' | 'dam'; name?: string }) => {
  parentDialog.value = parent
  parentMode.value = 'external'
  externalParentName.value = parent.name || ''
  externalParentBreedSelection.value = ''
  externalParentCustomBreed.value = ''
  externalParentReference.value = ''
  existingParentId.value = ''
  parentDialogError.value = ''
}

const closeParentDialog = () => {
  if (savingParent.value) return
  parentDialog.value = null
}

const saveParent = async () => {
  const target = parentDialog.value
  if (!target || !canSaveParent.value) return
  savingParent.value = true
  parentDialogError.value = ''
  try {
    await linkCowParent(target.cowId, parentMode.value === 'existing'
      ? { role: target.role, parent_id: existingParentId.value }
      : {
          role: target.role,
          is_external: true,
          name: externalParentName.value.trim(),
          breed: (externalParentBreedSelection.value === '__other__' ? externalParentCustomBreed.value : externalParentBreedSelection.value).trim() || null,
          external_reference: externalParentReference.value.trim() || null
        })
    await loadCows()
    parentDialog.value = null
    toast.success('Parent linked to the family tree')
  } catch (error: unknown) {
    parentDialogError.value = getErrorMessage(error)
  } finally {
    savingParent.value = false
  }
}

const refresh = async () => await loadCows()

const route = useRoute()

onMounted(async () => {
  await loadCows()
  
  // Check for root query param
  const queryRoot = route.query.root as string
  if (queryRoot && allCows.value.some(cow => cow.id === queryRoot)) {
    rootCowId.value = queryRoot
  } else if (sortedCows.value.length > 0) {
    rootCowId.value = (sortedCows.value.find(cow => !cow.is_external) || sortedCows.value[0])!.id
  }
})
</script>
