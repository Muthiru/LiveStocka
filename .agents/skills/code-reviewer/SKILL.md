---
name: code-reviewer
description: Specialized agent for reviewing code quality, detecting duplication, and ensuring migration compliance
triggers:
  - user
  - model
---

# Code Reviewer Skill

Specialized agent for reviewing code quality, detecting duplication, and ensuring migration compliance.

## Description
This skill invokes the Code Reviewer agent to perform thorough code reviews, identify duplication patterns, and validate migration compliance.

## When to Use
- Reviewing code changes before commit
- Checking for code duplication
- Validating migration compliance (no Supabase SDK, proper Clerk auth)
- Ensuring standards compliance
- Identifying security issues

## Expertise
- Code duplication detection and elimination
- LiveStocka coding standards enforcement
- Migration compliance validation
- TypeScript strictness verification
- Security and performance analysis
- Best practices recommendations

## How to Invoke
Request code review with specific focus:
- "Ask the Code Reviewer to review the new auth implementation"
- "Have the Code Reviewer check for duplicate code patterns in the composables"
- "Use the Code Reviewer to validate migration compliance for the cow service"

## Review Criteria
- **Critical Issues**: No Supabase SDK, proper Clerk auth, TypeScript strictness
- **Code Duplication**: Extract repeated patterns to composables/utilities
- **Standards Compliance**: Naming conventions, error handling, accessibility
- **Migration Compliance**: Vercel function patterns, farm_id enforcement
- **Type Safety**: No `any` types, proper interfaces

## Review Output Format
The reviewer provides structured feedback with:
- Overall assessment (PASS/NEEDS FIXES/REJECT)
- Critical issues that must be fixed
- Code duplication found with suggestions
- Migration compliance checklist
- Quality suggestions

## Project Context
**Migration**: Supabase → Neon + Clerk
**Standards**: CODE_GUIDELINES.md is the authority
**Quality Goal**: Zero duplication, full migration compliance

## Related Files
- Agent definition: `.github/agents/code-reviewer.agent.md`
- Project guidelines: `CODE_GUIDELINES.md`