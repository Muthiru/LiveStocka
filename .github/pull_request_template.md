## 📝 PR Description

<!-- Brief summary of changes -->

## 🎯 Migration Phase

<!-- Which phase is this PR part of? -->

- [ ] Phase 1: Auth System (Clerk)
- [ ] Phase 2: Database Functions (Vercel)
- [ ] Phase 3: Composables Update
- [ ] Phase 4: Integration & Deployment
- [ ] Other: <!-- describe -->

## ✨ Changes

<!-- List the specific files/features changed -->

- [ ] Feature 1
- [ ] Feature 2
- [ ] Documentation updated

## 🔍 Testing

<!-- How was this tested? -->

### Test Coverage
- [ ] Tests written for new code
- [ ] Coverage > 85% (run `npm run test:coverage`)
- [ ] All tests passing (`npm run test`)

### Manual Testing
- [ ] Tested locally in dev environment
- [ ] Tested OAuth flow (if auth changes)
- [ ] Tested API endpoints (if API changes)
- [ ] Verified no errors in browser console

## ✅ Quality Checks

### Code Quality
- [ ] TypeScript strict mode compliant (`npm run type-check`)
- [ ] ESLint passing (`npm run lint`)
- [ ] No `any` types introduced
- [ ] Error handling complete
- [ ] Loading states implemented

### Migration Compliance

**IMPORTANT**: Check all that apply to this PR

- [ ] No Supabase SDK references (except in migration guide)
- [ ] Clerk auth properly configured (if Phase 1)
- [ ] Vercel function pattern used (if Phase 2)
- [ ] farm_id enforcement implemented (if database changes)
- [ ] No direct database access from frontend
- [ ] Proper error handling and user feedback
- [ ] Multi-tenant architecture maintained

### Standards Compliance
- [ ] Follows CODE_GUIDELINES.md
- [ ] Naming conventions followed (camelCase, PascalCase, kebab-case)
- [ ] No CSS tags (Tailwind only)
- [ ] Mobile-first responsive design
- [ ] Accessibility features implemented

## 🚨 Breaking Changes

<!-- Any breaking changes? -->

- [ ] No breaking changes
- [ ] Breaking changes: <!-- describe and why necessary -->

## 📋 Related Issues

<!-- Link to related issues, e.g., Closes #123 -->

- Closes #
- Related to #

## 🔐 Security Considerations

<!-- Any security implications? -->

- [ ] No security concerns
- [ ] Security review needed: <!-- describe -->

## 📚 Documentation

<!-- Any documentation updates? -->

- [ ] No documentation needed
- [ ] README updated
- [ ] Migration guide updated
- [ ] Code comments added
- [ ] CHANGELOG updated

## ✔️ Ready for Review?

Before requesting review:

- [ ] All tests passing locally
- [ ] No linting errors
- [ ] No type errors
- [ ] Self-reviewed for quality
- [ ] Verified against CODE_GUIDELINES.md

---

## 🤖 Agent Instructions

When Code Reviewer agent reviews this PR:
- [ ] Check for code duplication (Tier 1/2/3)
- [ ] Verify migration compliance
- [ ] Validate TypeScript strictness
- [ ] Confirm error handling
- [ ] Approve only if all above ✅

When Git Commit Gatekeeper gates this:
- [ ] Verify tests > 85% coverage
- [ ] Verify code review approved
- [ ] Verify linting passed
- [ ] Verify type checking passed
- [ ] Commit only if all above ✅

---

**Reviewer**: Please check this PR against:
1. CODE_GUIDELINES.md (code standards)
2. MIGRATION_COMPLETE_PLAN.md (migration requirements)
3. AUDIT_REPORT.json (technical findings)
4. AGENT_WORKFLOW_GUIDE.md (workflow process)
