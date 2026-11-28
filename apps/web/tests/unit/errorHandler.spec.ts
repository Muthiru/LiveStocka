import { describe, it, expect } from 'vitest'
import { getErrorMessage, handleApiError } from '~/utils/errorHandler'

describe('errorHandler', () => {
  describe('getErrorMessage', () => {
    it('should extract message from Error instance', () => {
      const error = new Error('Test error message')
      expect(getErrorMessage(error)).toBe('Test error message')
    })

    it('should return string as-is', () => {
      const error = 'String error message'
      expect(getErrorMessage(error)).toBe('String error message')
    })

    it('should extract message from object with message property', () => {
      const error = { message: 'Object error message' }
      expect(getErrorMessage(error)).toBe('Object error message')
    })

    it('should extract message from nested error object', () => {
      const error = { error: { message: 'Nested error message' } }
      expect(getErrorMessage(error)).toBe('Nested error message')
    })

    it('should extract nested string error', () => {
      const error = { error: 'Nested string error' }
      expect(getErrorMessage(error)).toBe('Nested string error')
    })

    it('should return default message for unknown error types', () => {
      const error = { random: 'object' }
      expect(getErrorMessage(error)).toBe('An unexpected error occurred')
    })

    it('should return default message for null', () => {
      expect(getErrorMessage(null)).toBe('An unexpected error occurred')
    })

    it('should return default message for undefined', () => {
      expect(getErrorMessage(undefined)).toBe('An unexpected error occurred')
    })

    it('should handle empty object', () => {
      expect(getErrorMessage({})).toBe('An unexpected error occurred')
    })

    it('should handle error object without message property', () => {
      const error = { code: 500, status: 'error' }
      expect(getErrorMessage(error)).toBe('An unexpected error occurred')
    })
  })

  describe('handleApiError', () => {
    it('should return extracted error message', () => {
      const error = new Error('API error')
      expect(handleApiError(error)).toBe('API error')
    })

    it('should return default message when error cannot be extracted', () => {
      const error = { random: 'object' }
      expect(handleApiError(error, 'Custom default')).toBe('Custom default')
    })

    it('should use default message parameter', () => {
      const error = { random: 'object' }
      expect(handleApiError(error, 'Operation failed')).toBe('Operation failed')
    })

    it('should use built-in default when no custom default provided', () => {
      const error = { random: 'object' }
      expect(handleApiError(error)).toBe('Operation failed')
    })

    it('should handle string errors with custom default', () => {
      const error = 'String error'
      expect(handleApiError(error, 'Custom default')).toBe('String error')
    })

    it('should handle Error instances with custom default', () => {
      const error = new Error('Error instance')
      expect(handleApiError(error, 'Custom default')).toBe('Error instance')
    })
  })
})