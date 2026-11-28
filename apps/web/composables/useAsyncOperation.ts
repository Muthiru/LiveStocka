import { ref } from 'vue'
import type { Ref } from 'vue'
import { getErrorMessage } from '~/utils/errorHandler'

interface AsyncOperationOptions {
  showToast?: boolean
  errorMessage?: string
  onError?: (error: Error) => void
}

interface AsyncOperationResult<T> {
  loading: Ref<boolean>
  error: Ref<string | null>
  execute: () => Promise<T | null>
}

/**
 * Shared composable for handling async operations with loading state and error handling
 * Reduces duplicate error handling patterns across composables
 */
export const useAsyncOperation = <T>(
  operation: () => Promise<T>,
  options: AsyncOperationOptions = {}
): AsyncOperationResult<T> => {
  const loading = ref(false)
  const error: Ref<string | null> = ref(null)

  const execute = async (): Promise<T | null> => {
    loading.value = true
    error.value = null
    try {
      return await operation()
    } catch (e: unknown) {
      const message = getErrorMessage(e)
      const errorObj = new Error(message)
      error.value = message
      console.error(options.errorMessage || 'Operation failed:', message)
      
      if (options.showToast) {
        const toast = useAppToast()
        toast.error(message)
      }
      
      options.onError?.(errorObj)
      return null
    } finally {
      loading.value = false
    }
  }

  return { loading, error, execute }
}
