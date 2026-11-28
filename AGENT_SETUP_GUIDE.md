# LiveStocka Agent/Skills Setup Guide

## Overview
This guide explains how to use the improved agent/skills setup that works across different IDEs while maintaining your existing `.github/agents/` structure.

## Setup Structure

### Original Agent Files (Preserved)
Your existing agents remain in `.github/agents/`:
- `code-writer.agent.md` - Code writing specialist
- `code-reviewer.agent.md` - Code quality reviewer  
- `test-executor.agent.md` - Test execution specialist
- `git-commit-gatekeeper.agent.md` - Commit validation specialist

### Skills Layer (Added)
Standard skills in `.agents/skills/` (compatible across IDEs):
- `agent-manager/SKILL.md` - Unified interface for all agents
- `code-writer/SKILL.md` - Invokes code writer agent
- `code-reviewer/SKILL.md` - Invokes code reviewer agent
- `test-executor/SKILL.md` - Invokes test executor agent
- `git-commit-gatekeeper/SKILL.md` - Invokes git commit gatekeeper agent

## How to Use Agents

### Method 1: Direct Natural Language (Most Compatible)
Simply describe what you need and mention the agent by name:

```
"Use the Code Writer agent to create a composable for fetching cow data"
"Ask the Code Reviewer to check the auth implementation for legacy database SDK references"
"Have the Test Executor run tests for the breeding service"
"Use the Git Commit Gatekeeper to commit the migration changes"
```

### Method 2: IDE-Specific Invocation
- **Windsurf/Cursor**: Reference `.github/agents/` files directly
- **VS Code**: Use the `.agents/skills/` structure
- **Other IDEs**: Use the `.agents/skills/` standard location

## Agent Workflow Sequence

For quality assurance, follow this sequence:

```
1. Code Writer → Implement the feature
2. Code Reviewer → Review for quality and migration compliance
3. Test Executor → Run tests and validate coverage
4. Git Commit Gatekeeper → Commit with validation
```

## Key Features

### Cross-IDE Compatibility
- **Devin CLI**: Uses `.agents/skills/` structure (supports standard)
- **Windsurf/Cursor**: Uses `.github/agents/` directly
- **VS Code**: Uses `.agents/skills/` structure
- **Third-party tools**: Uses `.agents/skills/` standard location

### Backward Compatibility
- Original `.github/agents/` files remain unchanged
- Single source of truth for agent behavior
- No breaking changes to existing workflows

### Improved discoverability
- Skills can be listed and searched
- Clear descriptions and usage patterns
- Consistent invocation methods

## File Access Fix

The `.gitignore` file was updated to remove the `*.md` pattern that was blocking access to markdown files. Agent files and documentation are now accessible.

## Testing the Setup

To verify the setup works:

1. **Check skill structure**:
   ```bash
   ls -la .agents/skills/
   ls -la .github/agents/
   ```

2. **Test natural language invocation**:
   - Try: "Use the Code Writer agent to explain the migration requirements"
   - Try: "Ask the Code Reviewer what to check for in a code review"

3. **Test IDE compatibility**:
   - Open the project in different IDEs
   - Verify agent files are accessible
   - Test invocation methods

## Project Context

**Backend**: Neon PostgreSQL + Clerk authentication
**Tech Stack**: Nuxt 3, Vue 3, TypeScript, Neon PostgreSQL, Clerk Auth, Vercel Functions
**Standards**: See CODE_GUIDELINES.md for detailed coding standards
**Current Status**: 70% Complete (Active Development)

## Troubleshooting

### Skills not appearing
- Check that skill files have proper frontmatter
- Verify SKILL.md files are in named directories under `.agents/skills/`
- Ensure `.gitignore` doesn't block `.md` files

### Agent files not accessible
- Check `.gitignore` doesn't block `.github/agents/`
- Verify file permissions
- Restart IDE if needed

### Cross-IDE issues
- Different IDEs may use different skill locations
- `.agents/skills/` provides compatibility layer
- Check IDE-specific documentation

## Next Steps

1. Test the setup with your current IDE
2. Try invoking different agents
3. Provide feedback on any compatibility issues
4. Customize skills based on your workflow

## Benefits of This Setup

- **No disruption**: Existing workflows continue to work
- **Improved compatibility**: Works across multiple IDEs
- **Better discoverability**: Skills can be listed and searched
- **Future-proof**: Follows emerging standards for agent/skills definitions
- **Maintainable**: Single source of truth in `.github/agents/`
