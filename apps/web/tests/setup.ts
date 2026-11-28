import { vi } from 'vitest'
import { ref } from 'vue'

// Mock Clerk auth for testing
vi.mock('@clerk/nuxt', () => ({
  useAuth: () => ({
    user: ref({
      id: 'test-user-id',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'Test',
      lastName: 'User',
      publicMetadata: { farmId: 'test-farm-id' }
    }),
    isLoaded: ref(true),
    isSignedIn: ref(true),
    getToken: vi.fn().mockResolvedValue('test-jwt-token')
  })
}))

// Mock Clerk auth composable
vi.mock('~/composables/useClerkAuth', () => ({
  useClerkAuth: () => ({
    user: ref({
      id: 'test-user-id',
      primaryEmailAddress: { emailAddress: 'test@example.com' },
      firstName: 'Test',
      lastName: 'User',
      publicMetadata: { farmId: 'test-farm-id' }
    }),
    isLoaded: ref(true),
    isSignedIn: ref(true),
    getToken: vi.fn().mockResolvedValue('test-jwt-token'),
    getAuthToken: vi.fn().mockResolvedValue('test-jwt-token'),
    getFarmId: vi.fn().mockReturnValue('test-farm-id'),
    isAuthenticated: vi.fn().mockReturnValue(true),
    getCurrentUser: vi.fn().mockReturnValue({
      id: 'test-user-id',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      farmId: 'test-farm-id'
    })
  })
}))

// Mock toast notifications
vi.mock('~/composables/useAppToast', () => ({
  useAppToast: () => ({
    toasts: ref([]),
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
    addToast: vi.fn()
  })
}))

// Mock $fetch globally with proper type
global.$fetch = vi.fn() as typeof global.$fetch

// Global test utilities
global.console = {
  ...console,
  error: console.error,
  warn: console.warn
}
