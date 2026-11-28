# CLAUDE.md
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Introduction
This is a codebase for LiveStocka - Cattle Management System.

## Getting Started
To get started with this project, follow these steps:
1. Clone the repository
2. Install the dependencies
3. Run the application

## Commonly Used Commands
* `git status`: Check the status of the repository
* `git add .`: Stage all changes
* `git commit -m "commit message"`: Commit changes with a meaningful message
* `git push`: Push changes to the remote repository
* `npm run build`: Build the application
* `npm run lint`: Run linting checks
* `npm run test`: Run all tests
* `npm --prefix apps/web run test -- --run`: Run the web app test suite once

## Code Architecture
The Nuxt application lives in `apps/web/`:
* `apps/web/pages` and `apps/web/components`: routes and Vue UI
* `apps/web/composables`: reusable application state and API calls
* `apps/web/server/api`: authenticated server endpoints
* `apps/web/tests`: Vitest tests
* `apps/web/migrations`: canonical ordered Neon migrations
* `docs`: project backlog and supporting documentation

## Important Information
* The application uses Nuxt 4, Vue 3, TypeScript, and Tailwind CSS for the frontend, Clerk for authentication, and Neon PostgreSQL for the backend.
* The canonical database schema is defined in `apps/web/migrations/`; `packages/database/` contains historical SQL fragments only.
* The project backlog is documented in `docs/TODO.md`.
* The project uses Row Level Security (RLS) to ensure users can only access their own farm data.
* The application is deployed to Vercel with Neon PostgreSQL and Clerk.
* The project is licensed under the MIT License.
* For detailed setup and development guides, see the documentation files listed above.
* Project Status: Active Development
