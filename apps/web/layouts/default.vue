<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <aside
      class="hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col transition-[width] duration-200 ease-out"
      :class="sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'"
    >
      <div class="flex min-h-0 flex-1 flex-col border-r border-slate-200 bg-white">
        <div class="flex-1 overflow-y-auto px-3 py-5">
          <div class="flex items-center" :class="sidebarCollapsed ? 'justify-center' : 'px-1'">
            <NuxtLink to="/dashboard" class="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 hover:text-slate-700" :aria-label="sidebarCollapsed ? 'LiveStocka dashboard' : undefined">
              <IconsCowHeadIcon v-if="sidebarCollapsed" class="h-7 w-7 text-emerald-700" />
              <span v-if="!sidebarCollapsed">
              LiveStocka
              </span>
            </NuxtLink>
          </div>

          <nav class="mt-6 space-y-1" :class="sidebarCollapsed ? 'space-y-2' : ''" aria-label="Primary navigation">
            <NuxtLink
              v-for="item in primaryNav"
              :key="item.to"
              :to="item.to"
              class="group flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors"
              :class="[isActive(item.to) ? 'bg-stone-100 text-stone-900 ring-1 ring-inset ring-stone-200' : 'text-slate-600 hover:bg-stone-50 hover:text-slate-900', sidebarCollapsed ? 'justify-center px-2' : 'px-3']"
              :aria-label="item.label"
              :title="sidebarCollapsed ? item.label : undefined"
            >
              <Icon :name="item.icon" class="h-5 w-5 shrink-0" :class="sidebarCollapsed ? '' : 'mr-3'" />
              <span v-if="!sidebarCollapsed">{{ item.label }}</span>
            </NuxtLink>

            <div class="mt-4 border-t border-slate-200 pt-4" :class="sidebarCollapsed ? 'mt-3 pt-3' : ''">
              <p v-if="!sidebarCollapsed" class="px-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Features</p>
              <NuxtLink
                v-for="item in featureNav"
                :key="item.to"
                :to="item.to"
                class="group mt-1 flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors"
                :class="[isActive(item.to) ? 'bg-stone-100 text-stone-900 ring-1 ring-inset ring-stone-200' : 'text-slate-600 hover:bg-stone-50 hover:text-slate-900', sidebarCollapsed ? 'justify-center px-2' : 'px-3']"
                :aria-label="item.label"
                :title="sidebarCollapsed ? item.label : undefined"
              >
                <Icon :name="item.icon" class="h-5 w-5 shrink-0" :class="sidebarCollapsed ? '' : 'mr-3'" />
                <span v-if="!sidebarCollapsed">{{ item.label }}</span>
              </NuxtLink>
            </div>
          </nav>
        </div>

        <div class="flex-shrink-0 border-t border-slate-200 p-3">
          <div class="flex items-center rounded-2xl bg-slate-50 py-3" :class="sidebarCollapsed ? 'flex-col justify-center gap-2 px-1' : 'gap-3 px-3'">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-200 text-sm font-bold text-stone-700" aria-hidden="true">
              {{ userInitial }}
            </div>
            <div v-if="!sidebarCollapsed" class="min-w-0 flex-1">
              <p class="break-all text-xs font-semibold leading-4 text-slate-800" :title="userEmail">{{ userEmail }}</p>
            </div>
            <button
              class="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-stone-400 focus:ring-offset-2"
              :aria-label="`Sign out ${userEmail}`"
              :title="`Sign out ${userEmail}`"
              @click="handleLogout"
            >
              <Icon name="lucide:log-out" class="h-5 w-5" />
              <span class="sr-only">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </aside>

    <div class="flex min-h-screen flex-col transition-[padding] duration-200 ease-out" :class="sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'">
      <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
        <div class="flex items-center justify-between px-4 py-3">
          <NuxtLink to="/dashboard" class="text-xl font-bold tracking-tight text-slate-900">
            LiveStocka
          </NuxtLink>
          <UDropdownMenu
            :key="mobileMenuKey"
            v-model:open="mobileMenuOpen"
            :items="mobileMenuItems"
            :content="{ side: 'bottom', align: 'end', sideOffset: 8 }"
            :ui="mobileMenuUi"
            arrow
            class="lg:hidden"
          >
            <UButton
              icon="i-lucide-menu"
              color="neutral"
              variant="ghost"
              square
              size="md"
              :aria-expanded="mobileMenuOpen"
              :aria-label="mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'"
              aria-haspopup="menu"
            />

            <template #content-top>
              <div class="border-b border-slate-200/70 px-3 py-2.5">
                <div class="flex items-center gap-2.5">
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800" aria-hidden="true">{{ userInitial }}</span>
                  <div class="min-w-0">
                    <p class="break-all text-xs font-semibold leading-4 text-slate-900">{{ userEmail }}</p>
                  </div>
                </div>
              </div>
            </template>
          </UDropdownMenu>
        </div>
      </header>

      <main class="flex-1">
        <div class="border-b border-slate-200 bg-white/95 backdrop-blur">
          <div class="relative mx-auto flex max-w-7xl items-center justify-center px-4 py-4 sm:px-6 lg:px-8">
            <button
              type="button"
              class="absolute left-4 hidden h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-stone-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-stone-400 sm:left-6 lg:inline-flex"
              :aria-label="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
              :aria-expanded="!sidebarCollapsed"
              :title="sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
              @click="sidebarCollapsed = !sidebarCollapsed"
            >
              <Icon :name="sidebarCollapsed ? 'lucide:panel-left-open' : 'lucide:panel-left-close'" class="h-5 w-5" />
            </button>
            <h1 class="truncate text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {{ layoutTitle }}
            </h1>
          </div>
        </div>

        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const route = useRoute()
const clerk = useClerk()

const { user, isLoaded: isClerkLoaded } = useUser()
const userEmail = computed(() => {
  const currentUser = user.value
  return currentUser?.primaryEmailAddress?.emailAddress
    || currentUser?.emailAddresses?.[0]?.emailAddress
    || currentUser?.fullName
    || currentUser?.username
    || (isClerkLoaded.value ? 'Account' : 'Loading account…')
})
const userInitial = computed(() => userEmail.value.charAt(0).toUpperCase())
const sidebarCollapsed = useState('livestocka-sidebar-collapsed', () => false)
const mobileMenuOpen = ref(false)
const mobileMenuKey = ref(0)

const layoutTitle = computed(() => {
  if (/^\/edit-cow\//.test(route.path)) return 'Edit Cow'
  if (/^\/cow-records\//.test(route.path)) return 'Cow Health Records'
  if (/^\/cow\/.+\/health$/.test(route.path)) return 'Health Records'
  if (/^\/cow\//.test(route.path)) return 'Cow Profile'

  const lastSegment = route.path.split('/').findLast(Boolean) || 'Page'
  return lastSegment
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
})


let desktopMql: MediaQueryList | null = null
const syncMenuWithBreakpoint = () => {
  if (desktopMql?.matches) mobileMenuOpen.value = false
}
const mobileMenuUi = {
  content: 'w-72 rounded-2xl bg-white/95 backdrop-blur p-1 shadow-xl ring-1 ring-slate-200/70',
  group: 'py-1',
  item: 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-slate-700 data-[highlighted]:bg-slate-50 data-[highlighted]:text-slate-900',
  itemLeadingIcon: 'h-4 w-4 text-slate-500',
  itemLabel: 'truncate font-medium',
  separator: 'mx-2 my-1 h-px bg-slate-200/70',
  label: 'px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400'
} as const

const primaryNav = [
  { label: 'Dashboard', to: '/dashboard', icon: 'lucide:layout-dashboard' },
  { label: 'My Cows', to: '/cows', icon: 'lucide:clipboard-list' },
  { label: 'Add Cow', to: '/add-cow', icon: 'lucide:square-plus' }
]

const featureNav = [
  { label: 'Family Tree', to: '/family-tree', icon: 'lucide:git-branch' },
  { label: 'Health Records', to: '/health-records', icon: 'lucide:heart-pulse' },
  { label: 'Reproduction', to: '/breeding', icon: 'lucide:repeat-2' },
  { label: 'Milk Production', to: '/milk-production', icon: 'lucide:milk' },
  { label: 'Reports', to: '/reports', icon: 'lucide:chart-column' }
]

const isActive = (path) => route.path === path || route.path.startsWith(path + '/')

const handleLogout = async () => {
  mobileMenuOpen.value = false
  mobileMenuKey.value += 1
  await clerk.value.signOut()
  await navigateTo('/auth/sign-in')
}

const toUiIcon = (icon: string): string | undefined => {
  if (!icon) return undefined
  if (icon.startsWith('i-')) return icon
  if (icon.startsWith('lucide:')) return `i-lucide-${icon.slice('lucide:'.length)}`
  return icon
}

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
  mobileMenuKey.value += 1
}

const navigateFromMobileMenu = async (to: string) => {
  closeMobileMenu()
  await nextTick()
  await navigateTo(to)
}

const mobileMenuItems = computed(() => {
  const withLogoutClass = <T extends Record<string, unknown>>(base: T) =>
    ({
      ...base,
      class:
        'text-red-600 data-[highlighted]:bg-red-50 data-[highlighted]:text-red-700 focus:text-red-700'
    }) as T & { class: string }

  return [
    [
      { type: 'label', label: 'Navigate' },
      ...primaryNav.map(item => ({
        label: item.label,
        icon: toUiIcon(item.icon),
        to: item.to,
        onSelect: () => navigateFromMobileMenu(item.to)
      })),
      { type: 'separator' },
      ...featureNav.map(item => ({
        label: item.label,
        icon: toUiIcon(item.icon),
        to: item.to,
        onSelect: () => navigateFromMobileMenu(item.to)
      })),
      { type: 'separator' },
      withLogoutClass({
        label: 'Logout',
        icon: 'i-lucide-log-out',
        onSelect: handleLogout,
        onClick: handleLogout
      })
    ]
  ]
})

watch(() => route.path, () => {
  mobileMenuOpen.value = false
  mobileMenuKey.value += 1
})

onMounted(async () => {
  if (import.meta.client) {
    if (typeof globalThis.matchMedia === 'function') {
      desktopMql = globalThis.matchMedia('(min-width: 1024px)')
    }
    syncMenuWithBreakpoint()
    desktopMql?.addEventListener('change', syncMenuWithBreakpoint)
  }

})

onBeforeUnmount(() => {
  if (desktopMql) desktopMql.removeEventListener('change', syncMenuWithBreakpoint)
  desktopMql = null
})
</script>
