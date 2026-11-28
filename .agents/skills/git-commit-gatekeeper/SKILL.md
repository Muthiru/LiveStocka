---
name: git-commit-gatekeeper
description: Specialized agent for committing code only after tests pass and code review approvals
triggers:
  - user
  - model
---

# Git Commit Gatekeeper Skill

Specialized agent for committing code only after tests pass and code review approvals.

## Description
This skill invokes the Git Commit Gatekeeper agent to enforce strict quality gates before allowing code commits, ensuring test-driven workflow and proper migration tracking.

## When to Use
- Committing code changes
- Validating tests pass before commit
- Ensuring code review approval
- Maintaining commit message standards
- Tracking migration progress

## Expertise
- Git workflows and commit hygiene
- Test validation and coverage requirements
- Code quality gate enforcement
- Commit message formatting
- Migration tracking and audit trails

## How to Invoke
Request commit with validation:
- "Use the Git Commit Gatekeeper to commit the auth changes"
- "Ask the Git Commit Gatekeeper to validate and commit the new cow service"
- "Have the Git Commit Gatekeeper commit after tests pass"

## Commit Workflow
1. Pre-commit validation (tests required?)
2. Test execution (mandatory - >80% coverage)
3. Code quality checks (lint, type-check)
4. Code review verification
5. Commit with audit trail

## Commit Message Format
```
[TYPE](scope): Brief description

BODY:
- What was changed
- Why it was changed
- Migration-specific notes

TEST-STATUS: ✅ PASS (X tests passed)
REVIEW-STATUS: ✅ APPROVED by @reviewer
MIGRATION-PHASE: [phase description]
BREAKING-CHANGES: None | [description]
```

## Pre-Commit Checklist
- ✅ All tests pass (npm run test)
- ✅ Coverage >80% (npm run test:coverage)
- ✅ No linting errors (npm run lint)
- ✅ TypeScript compilation succeeds
- ✅ Code Reviewer approved
- ✅ Migration compliance verified
- ✅ Descriptive commit message

## Commit Types
- `[feat](scope)` - New features
- `[fix](scope)` - Bug fixes
- `[chore](scope)` - Maintenance tasks
- `[test](scope)` - Test changes
- `[refactor](scope)` - Code refactoring
- `[docs](scope)` - Documentation

## Migration Scopes
- `[TYPE](neon)` - Neon database setup
- `[TYPE](clerk)` - Clerk auth implementation
- `[TYPE](functions)` - Vercel function conversion
- `[TYPE](composables)` - Composable updates
- `[TYPE](middleware)` - Middleware updates

## Failure Scenarios
The gatekeeper will block commits for:
- Failing tests
- Pending code review
- Coverage below threshold
- Type errors
- Linting errors

## Integration with Other Agents
Works in sequence: Code Writer → Code Reviewer → Test Executor → Git Commit Gatekeeper

## Project Context
**Quality Goal**: Zero commits without passing tests and review
**Migration Tracking**: Every commit includes migration phase and status
**Audit Trail**: Complete history of migration progress

## Related Files
- Agent definition: `.github/agents/git-commit-gatekeeper.agent.md`
- Git hooks: `.husky/`