# GLORIA HARPA

Premium ecommerce platform for a Ugandan fashion and fragrance brand with merchant management system and Plug integration.

## 🎯 Project Status

**Phase 1: Foundation & Database** ✅ In Progress

- ✅ Monorepo structure (Turbo)
- ✅ Next.js 14 + TypeScript + Tailwind CSS
- ✅ PostgreSQL + Prisma ORM
- ✅ Database schema design
- ✅ Authentication setup (NextAuth.js v5)
- ✅ Sample data seeding
- 🚀 Ready for development

## 📁 Project Structure

```
gloria-harpa/
├── apps/
│   └── web/              # Next.js storefront + dashboard
├── packages/
│   ├── database/         # Prisma schema & database config
│   └── types/            # Shared TypeScript types
├── docs/                 # Documentation (WIP)
├── .env.example          # Environment variables template
└── turbo.json            # Monorepo configuration
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or pnpm
- PostgreSQL (local or cloud)

### Installation

```bash
# 1. Clone or navigate to the project
cd gloria-harpa

# 2. Copy environment file
cp .env.example .env.local

# 3. Update .env.local with your database URL
# For development: postgresql://user:password@localhost:5432/gloria_harpa
# For Neon: Get your connection string from neon.tech

# 4. Install dependencies
npm install

# 5. Set up database
cd packages/database
npm run db:generate
npm run db:push
npm run db:seed

# 6. Return to root and start development
cd ../..
npm run dev
```

### Access Points

- **Storefront**: http://localhost:3000
- **Dashboard** (WIP): http://localhost:3000/dashboard
- **API**: http://localhost:3000/api
- **Database Studio** (Prisma): `npm run db:studio`

## 🔐 Default Credentials (After Seed)

```
Email: admin@gloriaharpa.ug
Password: GloriaHarpa123!
```

⚠️ Change these immediately in production!

## 🛠 Available Commands

### Development

```bash
npm run dev          # Start all apps in development mode
npm run build        # Build all apps
npm run start        # Start production builds
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript type checking
```

### Database

```bash
npm run db:push      # Push schema to database
npm run db:generate  # Generate Prisma client
npm run db:seed      # Seed database with sample data
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
```

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 |
| **UI/Styling** | React 18 + Tailwind CSS 3 |
| **Language** | TypeScript 5 |
| **Database** | PostgreSQL + Prisma 5 |
| **Auth** | NextAuth.js v5 |
| **Images** | Cloudinary |
| **Monorepo** | Turbo |

## 🎨 Design System

### Colors (Gloria Harpa Luxury Palette)

- **Gold**: #B89968 (Primary accent)
- **Cream**: #F5F1EB (Background)
- **Brown**: #3E3E3E (Text/Deep)
- **White**: #FFFFFF (Accent)

### Typography

- **Display**: Playfair Display (headings)
- **Body**: Lora (content)
- **UI**: System sans-serif

## 🔌 Environment Variables

```bash
# Required
DATABASE_URL              # PostgreSQL connection string
NEXTAUTH_SECRET          # Min 32 characters for auth
NEXTAUTH_URL             # App URL (http://localhost:3000)

# Cloudinary (add your credentials)
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET

# Optional
PLUG_API_DOMAIN          # Plug integration domain
```

## 📋 Project Phases

### Phase 1: Foundation & Database ✅
- [x] Monorepo setup
- [x] Database schema
- [x] Authentication
- [x] Sample data

### Phase 2: Backend (In Progress)
- [ ] Merchant CRUD
- [ ] Product management
- [ ] Inventory system
- [ ] Dashboard overview

### Phase 3: Storefront
- [ ] Homepage
- [ ] Shop page with filters
- [ ] Product pages
- [ ] SEO implementation

### Phase 4: APIs & Plug Integration
- [ ] Public REST API v1
- [ ] Rate limiting
- [ ] API documentation
- [ ] Plug integration

### Phase 5: Polish & Deploy
- [ ] Testing
- [ ] Security audit
- [ ] Vercel deployment
- [ ] Production database

## 📚 Documentation

- [API Documentation](./docs/API.md) - REST API endpoints
- [Architecture](./docs/ARCHITECTURE.md) - System design
- [Deployment Guide](./docs/DEPLOYMENT.md) - Deploy to Vercel/Neon

## 🤝 Development Notes

- Use Turbo for monorepo builds
- Keep `packages/types` as source of truth for shared types
- Database changes via Prisma migrations
- Follow Tailwind + Next.js patterns

## 🐛 Troubleshooting

### Database Connection Failed

```bash
# Check PostgreSQL is running
psql -U postgres -h localhost

# Or create database if using local PostgreSQL
createdb gloria_harpa
```

### Prisma Generation Error

```bash
# Regenerate Prisma client
npm run db:generate

# Or in specific package
cd packages/database && npm run db:generate
```

### Port Already in Use

```bash
# Kill process on port 3000
kill -9 $(lsof -ti:3000)
```

## 📞 Support

For issues or questions, refer to the project documentation or check the GitHub issues.

---

Built with ❤️ by AI Studio Uganda
