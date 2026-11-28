---
name: test-executor
description: Specialized agent for running tests, validating code quality, and ensuring test coverage
triggers:
  - user
  - model
---

# Test Executor Skill

Specialized agent for running tests, validating code quality, and ensuring test coverage.

## Description
This skill invokes the Test Executor agent to run test suites, analyze coverage, debug failures, and validate that changes don't break existing functionality.

## When to Use
- Running test suites before committing
- Analyzing test coverage gaps
- Debugging failing tests
- Validating migration changes don't break functionality
- Creating test files for uncovered functions

## Expertise
- Vitest/Jest test execution and configuration
- Test coverage analysis and reporting
- Debugging test failures
- Component and integration testing
- Migration-specific testing strategies

## How to Invoke
Request testing with specific scope:
- "Have the Test Executor run all tests"
- "Ask the Test Executor to check coverage for the auth module"
- "Use the Test Executor to debug the failing cow service tests"

## Test Commands
```bash
npm run test              # Run all tests
npm run test:unit         # Unit tests only
npm run test:coverage     # With coverage report
npm run test -- path/to/file.spec.ts  # Specific test file
```

## Test Priorities for Migration
1. Auth system tests (Clerk integration, OAuth, JWT)
2. Database connection tests (Neon connectivity)
3. Composable tests (API calls to Vercel functions)
4. Validation logic tests
5. Multi-tenant farm_id isolation tests

## Coverage Goals
- Target >80% coverage for critical paths
- Focus on auth, database queries, multi-tenant isolation
- Report gaps with specific line/function recommendations

## Test File Locations
- Unit Tests: `apps/web/__tests__/unit/`
- Component Tests: `apps/web/__tests__/components/`
- Composable Tests: `apps/web/__tests__/composables/`
- Integration Tests: `apps/web/__tests__/integration/`

## Project Context
**Current State**: Project needs comprehensive test setup
**Framework**: Vitest (preferred) or Jest
**Migration Focus**: Ensure Supabase → Neon + Clerk changes don't break functionality

## Related Files
- Agent definition: `.github/agents/test-executor.agent.md`
- Test configuration: `apps/web/vitest.config.ts`