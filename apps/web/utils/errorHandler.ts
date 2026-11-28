/**
 * Error handling utility for LiveStocka
 * Provides consistent error message extraction and handling
 */

/**
 * Extract error message from various error types
 * @param error - Unknown error type
 * @returns string - Human-readable error message
 */
export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message
  }
  
  if (typeof error === 'string') {
    return error
  }
  
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  
  if (error && typeof error === 'object' && 'error' in error) {
    const errorObj = error.error
    if (typeof errorObj === 'string') {
      return errorObj
    }
    if (errorObj && typeof errorObj === 'object' && 'message' in errorObj) {
      return String(errorObj.message)
    }
  }
  
  return 'An unexpected error occurred'
}

/**
 * Handle API errors consistently
 * @param error - Unknown error type
 * @param defaultMessage - Default message if error cannot be extracted
 * @returns string - Error message
 */
export const handleApiError = (error: unknown, defaultMessage: string = 'Operation failed'): string => {
  const message = getErrorMessage(error)
  // Return the custom default if error message is the generic one
  if (message === 'An unexpected error occurred') {
    return defaultMessage
  }
  return message || defaultMessage
}