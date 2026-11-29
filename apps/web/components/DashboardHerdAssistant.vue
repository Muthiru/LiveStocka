<template>
  <div class="fixed bottom-5 right-4 z-[60] sm:bottom-6 sm:right-6">
    <dialog
      v-if="isOpen"
      id="herd-assistant-panel"
      open
      class="fixed inset-x-3 bottom-20 m-0 box-border flex h-[680px] w-[calc(100vw-1.5rem)] max-h-[calc(100svh-7rem)] max-w-none flex-col overflow-hidden rounded-3xl border border-[#dfe3d7] bg-white p-0 shadow-[0_24px_80px_rgba(35,42,30,0.22)] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:w-[min(420px,calc(100vw-3rem))]"
      aria-labelledby="herd-assistant-title"
      @keydown.esc="isOpen = false"
    >
      <header class="flex items-center justify-between gap-3 bg-[#626b4e] px-4 py-4 text-white sm:px-5">
        <div class="flex min-w-0 items-center gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-inset ring-white/15">
            <span class="text-xl leading-none" aria-hidden="true">🐝</span>
          </span>
          <div class="min-w-0">
            <h2 id="herd-assistant-title" class="truncate text-sm font-semibold">Ask Bee</h2>
            <p class="mt-0.5 text-xs text-white/75">Herd insights</p>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-xl text-white/85 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/70"
            aria-label="Close herd assistant"
            @click="isOpen = false"
          >
            <Icon name="lucide:x" class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div ref="messageList" class="min-h-0 flex-1 space-y-6 overflow-y-auto bg-[#f8f9f5] p-4 sm:p-5" aria-live="polite" aria-relevant="additions">
        <div v-if="messages.length === 0" class="welcome-card overflow-hidden rounded-3xl border border-[#e2e7da] bg-white shadow-[0_8px_28px_rgba(49,61,39,0.07)]">
          <div class="welcome-art relative flex h-32 items-center justify-center overflow-hidden bg-[#e9eee2] sm:h-36" aria-hidden="true">
            <span class="absolute h-36 w-36 rounded-full border border-[#626b4e]/15 motion-safe:animate-spin" />
            <span class="absolute h-48 w-48 rounded-full border border-dashed border-[#626b4e]/15 motion-safe:animate-[spin_16s_linear_infinite_reverse]" />
            <span class="flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-[1.8rem] bg-white shadow-[0_8px_24px_rgba(58,68,44,0.16)] ring-1 ring-white/80 motion-safe:animate-pulse">
              <span class="text-[2.5rem] leading-none" aria-hidden="true">🐝</span>
            </span>
          </div>
          <div class="px-4 py-4 sm:px-5">
            <p class="text-base font-semibold tracking-tight text-slate-900">Hi, I’m Bee.</p>
            <p class="mt-1.5 text-sm leading-5 text-slate-600">I gather the details from your herd records so you can ask about milk, breeding, health, or what needs attention next.</p>
          </div>
        </div>

        <div v-if="messages.length === 0" class="pl-2 sm:pl-3">
          <p class="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Try asking</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="prompt in suggestedPrompts"
              :key="prompt"
              type="button"
              class="rounded-full border border-[#dfe3d7] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#4f5b44] shadow-[0_1px_2px_rgba(35,42,30,0.04)] transition hover:border-[#aab49a] hover:bg-[#f3f5ee] focus:outline-none focus:ring-2 focus:ring-[#626b4e]/30 disabled:opacity-60"
              :disabled="isLoading"
              @click="sendMessage(prompt)"
            >
              {{ prompt }}
            </button>
          </div>
        </div>

        <div v-for="(message, index) in messages" :key="index" class="flex" :class="message.role === 'user' ? 'justify-end' : 'items-start gap-2.5'">
          <span v-if="message.role === 'assistant'" class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#626b4e]">
            <span class="text-sm leading-none" aria-hidden="true">🐝</span>
          </span>
          <p
            class="max-w-[84%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-5"
            :class="message.role === 'user' ? 'rounded-br-md bg-[#626b4e] text-white' : 'rounded-tl-md border border-[#e7e9e1] bg-white text-slate-700 shadow-sm'"
          >
            {{ message.text }}
          </p>
        </div>
        <div v-if="isLoading" class="flex items-start gap-2.5">
          <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e9eee2] text-[#626b4e]">
            <span class="text-sm leading-none" aria-hidden="true">🐝</span>
          </span>
          <output class="rounded-2xl rounded-tl-md border border-[#e7e9e1] bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-sm" aria-live="polite">Bzzzzzz...</output>
        </div>
      </div>

      <div class="border-t border-[#ecece5] bg-white px-3 py-3 sm:p-4">
        <div v-if="errorMessage" class="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-800" role="alert">
          <p>{{ errorMessage }}</p>
          <p v-if="assistantConfigured === false" class="mt-1 font-medium">Set GEMINI_API_KEY in the server environment and restart the app. Optionally set GEMINI_MODEL to change the model.</p>
        </div>
        <p class="mb-2.5 flex items-center gap-1.5 px-1 text-[11px] leading-4 text-[#777d6b]">
          <Icon name="lucide:info" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Uses your saved herd records.
        </p>
        <form class="flex items-end gap-2" @submit.prevent="submitMessage">
          <label class="sr-only" for="herd-assistant-message">Ask a question about your herd</label>
          <textarea
            id="herd-assistant-message"
            v-model="draft"
            rows="1"
            maxlength="1000"
            :disabled="isLoading"
            class="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-[#dfe3d7] bg-[#fbfbf8] px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#8b9578] focus:ring-4 focus:ring-[#626b4e]/10 disabled:opacity-70"
            placeholder="Ask a question…"
            @keydown.enter.exact.prevent="submitMessage"
          />
          <button
            type="submit"
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#626b4e] text-white transition hover:bg-[#525b40] focus:outline-none focus:ring-2 focus:ring-[#626b4e] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#c8cdbd]"
            :disabled="!draft.trim() || isLoading"
            aria-label="Send question"
          >
            <Icon :name="isLoading ? 'lucide:loader-circle' : 'lucide:arrow-up'" class="h-5 w-5" :class="isLoading ? 'animate-spin' : ''" aria-hidden="true" />
          </button>
        </form>
        <p class="mt-2.5 px-1 text-center text-[10px] leading-4 text-slate-400">For health concerns, contact your veterinarian.</p>
      </div>
    </dialog>

    <button
      type="button"
      class="group flex min-h-14 items-center gap-2.5 rounded-full bg-[#626b4e] py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(58,68,44,0.32)] transition hover:-translate-y-0.5 hover:bg-[#525b40] focus:outline-none focus:ring-4 focus:ring-[#626b4e]/25"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? 'herd-assistant-panel' : undefined"
      @click="isOpen = !isOpen"
    >
      <span class="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 ring-1 ring-inset ring-white/15">
        <Icon v-if="isOpen" name="lucide:x" class="h-5 w-5 transition-transform group-hover:scale-105" aria-hidden="true" />
        <span v-else class="text-xl leading-none transition-transform group-hover:scale-105" aria-hidden="true">🐝</span>
      </span>
      <span>{{ isOpen ? 'Close assistant' : 'Ask Bee' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'

const { getAuthToken } = useClerkAuth()

type AssistantMessage = {
  role: 'user' | 'assistant'
  text: string
}

const isOpen = ref(false)
const draft = ref('')
const isLoading = ref(false)
const errorMessage = ref('')
const assistantConfigured = ref<boolean | null>(null)
const messageList = ref<HTMLElement | null>(null)
const messages = ref<AssistantMessage[]>([])
const suggestedPrompts = [
  'Which cows need attention?',
  'Summarize milk this week',
  'What follow-ups are coming up?'
]

type AssistantError = {
  statusCode?: number
  status?: number
  message?: string
  data?: { code?: string; statusMessage?: string; message?: string; data?: { code?: string; retryAfterSeconds?: unknown } }
  response?: { status?: number; _data?: { code?: string; statusMessage?: string; message?: string; data?: { code?: string; retryAfterSeconds?: unknown } } }
}

function getErrorPayload(error: AssistantError) {
  return error.data || error.response?._data
}

function getErrorStatus(error: AssistantError) {
  return error.statusCode || error.status || error.response?.status
}

function getRetryDelay(payload: ReturnType<typeof getErrorPayload>) {
  const retryAfter = Number(payload?.data?.retryAfterSeconds || 0)
  return Number.isFinite(retryAfter) && retryAfter > 0 ? Math.ceil(retryAfter / 60) : 0
}

function handleSendError(error: unknown) {
  const responseError = error as AssistantError
  const payload = getErrorPayload(responseError)
  const code = payload?.code || payload?.data?.code
  assistantConfigured.value = code === 'GEMINI_NOT_CONFIGURED' ? false : assistantConfigured.value
  errorMessage.value = payload?.statusMessage || payload?.message || responseError.message || 'Could not get an answer. Please try again.'

  if (getErrorStatus(responseError) !== 429) return
  const retryMinutes = getRetryDelay(payload)
  if (retryMinutes) errorMessage.value += ` Try again in about ${retryMinutes} minute${retryMinutes === 1 ? '' : 's'}.`
}

async function sendMessage(text: string) {
  const question = text.trim()
  if (!question || isLoading.value) return

  errorMessage.value = ''
  isLoading.value = true
  try {
    const token = await getAuthToken()
    if (!token) throw new Error('Your sign-in session has expired. Sign in again to ask about your herd.')

    const history = messages.value.slice(-6).map(message => ({ role: message.role, content: message.text }))
    messages.value.push({ role: 'user', text: question })
    draft.value = ''
    await nextTick()
    messageList.value?.scrollTo({ top: messageList.value.scrollHeight, behavior: 'smooth' })

    const result = await $fetch<{ answer: string }>('/api/ai/herd', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { question, history }
    })
    assistantConfigured.value = true
    messages.value.push({ role: 'assistant', text: result.answer })
  } catch (error: unknown) {
    handleSendError(error)
  } finally {
    isLoading.value = false
    await nextTick()
    messageList.value?.scrollTo({ top: messageList.value.scrollHeight, behavior: 'smooth' })
  }
}

async function submitMessage() {
  await sendMessage(draft.value)
}
</script>

