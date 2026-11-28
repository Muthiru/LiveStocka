---
name: code-writer
description: Specialized agent for writing production-ready code following LiveStocka conventions
triggers:
  - user
  - model
---

# Code Writer Skill

Specialized agent for writing production-ready code following LiveStocka conventions.

## Description
This skill invokes the Code Writer agent to implement features, create components, write composables, and handle migration changes according to LiveStocka's strict coding standards.

## When to Use
- Implementing new features or components
- Creating Vercel functions, composables, or Vue components
- Writing tests
- Refactoring legacy code
- Converting Supabase code to Neon + Clerk

## Expertise
- Vue 3/Nuxt 3 with Composition API
- TypeScript (strict mode)
- Vercel Functions (replacing Supabase Edge Functions)
- Clerk Auth (replacing Supabase Auth)
- Tailwind CSS (no CSS/style tags)
- Multi-tenant farm_id enforcement

## How to Invoke
Simply request code writing with context:
- "Use the Code Writer to create a composable for fetching cow data"
- "Have the Code Writer implement the auth migration to Clerk"
- "Ask the Code Writer to create a Vercel function for cow records"

## Key Standards
- Always use `<script setup lang="ts">`
- Composition API only (no Options API)
- TypeScript strict mode with proper types
- No Supabase SDK references
- Clerk auth implementation
- Vercel function patterns for backend
- Multi-tenant farm_id enforcement
- Proper error handling with toasts
- Mobile-first responsive design

## Project Context
**Migration**: Supabase → Neon + Clerk
**Tech Stack**: Nuxt 3, Vue 3, TypeScript, Neon PostgreSQL, Clerk Auth, Vercel Functions
**Standards**: See CODE_GUIDELINES.md for detailed guidelines

## Related Files
- Agent definition: `.github/agents/code-writer.agent.md`
- Project guidelines: `CODE_GUIDELINES.md`
- Migration guide: `docs/MIGRATION_TO_NEON_CLERK.md`