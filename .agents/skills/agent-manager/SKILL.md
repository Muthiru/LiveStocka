---
name: agent-manager
description: Unified interface for managing and invoking LiveStocka's specialized agents across different IDEs
triggers:
  - user
  - model
---

# Agent Manager Skill

Unified interface for managing and invoking LiveStocka's specialized agents across different IDEs.

## Description
This skill provides a consistent way to interact with the 4 specialized agents (Code Writer, Code Reviewer, Test Executor, Git Commit Gatekeeper) defined in `.github/agents/`. It works seamlessly across different IDEs while maintaining the existing agent structure.

## When to Use
- When you need to write production code following LiveStocka standards
- When you need code review for quality and migration compliance
- When you need to run tests and validate code quality
- When you need to commit code with proper validation
- When you want to switch between different specialized tasks

## Available Agents

### 1. Code Writer Agent
**Purpose**: Writes production-ready code following LiveStocka conventions
**Expertise**: Vue 3/Nuxt 3, TypeScript, Vercel Functions, Clerk Auth, TailwindCSS
**Use for**: 
- Implementing features and migration changes
- Creating functions, composables, or components
- Writing tests
- Refactoring legacy code

### 2. Code Reviewer Agent  
**Purpose**: Reviews code for duplication, quality, and migration correctness
**Expertise**: Code duplication detection, LiveStocka standards, migration compliance
**Use for**:
- Code quality reviews
- Checking for duplicate code patterns
- Validating migration changes (no Supabase SDK, proper Clerk auth)
- Ensuring standards compliance

### 3. Test Executor Agent
**Purpose**: Runs tests, validates code quality, and ensures test coverage
**Expertise**: Vitest/Jest test execution, test coverage analysis, debugging test failures
**Use for**:
- Running test suites
- Analyzing coverage gaps
- Debugging failing tests
- Validating migration changes don't break functionality

### 4. Git Commit Gatekeeper Agent
**Purpose**: Commits code only after tests pass and code review approvals
**Expertise**: Git workflows, test validation, commit hygiene, merge strategy
**Use for**:
- Committing code with proper validation
- Ensuring test-driven workflow
- Maintaining commit message standards
- Tracking migration progress

## How to Use

### Direct Agent Invocation
Specify which agent you want to use:
```
"Use the Code Writer agent to implement [feature]"
"Ask the Code Reviewer to review [file]"
"Have the Test Executor run tests for [module]"
"Use the Git Commit Gatekeeper to commit these changes"
```

### Agent Workflow
The agents work in sequence for quality assurance:
```
Code Writer → Code Reviewer → Test Executor → Git Commit Gatekeeper
```

### Example Requests
- "Use the Code Writer agent to create a new composable for fetching cow data"
- "Ask the Code Reviewer to check the new auth implementation for Supabase SDK references"
- "Have the Test Executor run tests for the breeding service module"
- "Use the Git Commit Gatekeeper to commit the auth migration changes"

## Agent Configuration

All agents are defined in `.github/agents/` with the following structure:
- `code-writer.agent.md` - Code writing specialist
- `code-reviewer.agent.md` - Code quality reviewer  
- `test-executor.agent.md` - Test execution specialist
- `git-commit-gatekeeper.agent.md` - Commit validation specialist

## Cross-IDE Compatibility

This skill works with:
- **Devin CLI**: Direct invocation via this skill
- **Windsurf/Cursor**: Can reference the agent files directly
- **VS Code**: Compatible with agent file structure
- **Other IDEs**: Uses standard markdown-based agent definitions

## Project Context

**Tech Stack**: Nuxt 3, Vue 3, TypeScript, Neon PostgreSQL, Clerk Auth, Vercel Functions
**Migration**: Supabase → Neon + Clerk
**Standards**: See CODE_GUIDELINES.md for detailed coding standards
**Test Framework**: Vitest (preferred) or Jest

## Key Constraints

- **No Supabase SDK**: Migration requires replacing Supabase with Clerk + Vercel Functions
- **Multi-tenant**: All database operations must enforce farm_id isolation
- **Type Safety**: TypeScript strict mode required
- **Test Coverage**: Target >80% for critical paths
- **Code Quality**: No duplication, proper error handling, accessibility features

## Integration Notes

This skill maintains backward compatibility with your existing `.github/agents/` setup while providing a unified interface for different IDE environments. The agent files remain the single source of truth for agent behavior and expertise.