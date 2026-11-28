# LiveStocka - Cattle Management System

A comprehensive cattle tracking solution for farmers and ranchers with advanced breeding, health, and milk production management.

## 🚀 Quick Start

### Development Setup
```bash
# Install dependencies
cd apps/web && npm install

# Configure environment
cp .env.example .env.local
# Add both Neon URLs and Clerk credentials:
# DATABASE_URL_UNPOOLED=postgresql://...
# DATABASE_AUTHENTICATED_URL=postgresql://...
# NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
# CLERK_SECRET_KEY=sk_...
# CLERK_WEBHOOK_SECRET=whsec_...

# Run database migrations
npm run migrate

# Run development server
npm run dev

# Run tests
npm run test
npm run test:coverage
```

---

## 📁 Project Structure

```
LiveStocka/
├── apps/
│   └── web/              # Single Nuxt 3 app for desktop, mobile, and ipad
├── packages/
│   └── shared/           # Shared types and utilities
└── docs/                 # Documentation index and moved guides
```

---

## 📚 Documentation

### Project Documentation
- **[docs/TODO.md](docs/TODO.md)** - Current status + remaining work
- **[apps/web/migrations/](apps/web/migrations/)** - Neon database migration scripts

---

## ✨ Features

### Core Features (Completed)
- ✅ User authentication via Clerk (email/password + OAuth)
- ✅ Cow profiling and management
- ✅ Health records tracking
- ✅ Dashboard with real-time statistics
- ✅ TypeScript migration (100% type-safe)

### Advanced Features (In Progress)
- 🔧 Milk production tracking
- 🔧 Heat detection and breeding management
- 🔧 Pregnancy tracking
- 🔧 Genetic lineage tracking
- 🔧 Automated breeding alerts

### Planned Features
- 📋 Reports and analytics
- 📋 Photo uploads
- 📋 CSV import/export
- 📋 Mobile-first responsive polish
- 📋 Multi-user support

---

## 🛠️ Tech Stack

- **Frontend:** Nuxt 3, Vue 3, TypeScript, Tailwind CSS
- **Backend:** Neon PostgreSQL (database), Clerk (authentication)
- **Mobile experience:** Same responsive Nuxt app, optimized for phones and tablets
- **Deployment:** Vercel (web), Neon (database)

---

## 🔒 Security

Authentication is handled by Clerk. User-facing API queries run through a Neon role without `BYPASSRLS`; each transaction receives the verified Clerk subject and Postgres row-level security checks farm ownership.

---

## 📦 Deployment

### Web Application
Deploy to Vercel:
1. Connect your GitHub repository
2. Set `DATABASE_URL_UNPOOLED`, `DATABASE_AUTHENTICATED_URL`, the Clerk publishable/secret keys, and `CLERK_WEBHOOK_SECRET`
3. Ensure Vercel builds the Nuxt app in `apps/web` (set **Root Directory** to `apps/web` or rely on `vercel.json` at repo root)

### Database
Use Neon PostgreSQL:
1. Create project at [neon.tech](https://neon.tech)
2. Run migrations: `npm run migrate`
3. Configure API routes for database access

### Authentication
Use Clerk:
1. Create application at [clerk.com](https://clerk.com)
2. Configure OAuth providers (Google, etc.)
3. Set up Clerk middleware for protected routes

---

## 🤝 Contributing

This is a personal project, but suggestions and feedback are welcome!

---

## 📄 License

MIT License - See LICENSE file for details

---

## 📞 Support

For detailed setup and development guides, see the documentation files listed above.

**Project Status:** 70% Complete (Active Development)
**Last Updated:** September 5, 2026
