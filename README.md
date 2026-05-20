# UPSC PrepEngine - PDF Question Extractor & timed Mock Arena

An intelligent full-stack Next.js 15 application designed to parse complex UPSC study material PDFs (like multi-column VisionIAS test series), organize questions in a Supabase Postgres database, and deliver a mock test environment with analytics.

---

## 🚀 Technology Stack

- **Framework**: Next.js 15 (App Router), TypeScript, Tailwind CSS, ShadCN UI
- **State Management**: Zustand, React Query (TanStack Query)
- **Forms & Validations**: React Hook Form, Zod
- **Database & Auth**: Supabase DB (PostgreSQL), Supabase Auth & Storage
- **PDF Parser**: coordinate-aware `pdfjs-dist` (pure JS parser, no external binary dependencies)
- **Charts & Visuals**: Recharts, Framer Motion

---

## 📁 Folder Structure

```
src/
├── app/                  # Next.js App Router (Layouts, pages, route handlers)
│   ├── (auth)/           # Authentication screens (Login, Signup)
│   ├── admin/            # Admin console (Document uploading, review pipeline)
│   ├── dashboard/        # User analytics, stats, and historical attempts
│   ├── tests/            # Exam configurator, fullscreen mock test arena, results
│   └── api/              # Route handlers (PDF upload parsing, scoring, analytics)
├── components/           # Reusable ShadCN and common layout navigation panels
├── features/             # Feature-grouped services, types, hooks, and views
│   └── parser/           # PDF coordinate-aware grouping engines
├── lib/                  # Supabase clients (browser & server factories)
├── repositories/         # DB CRUD mapping interfaces (PDFs, Questions, Tests)
├── store/                # Zustand client state stores (Auth, active TestRunner)
├── schemas/              # Zod validation schemas
└── types/                # Domain models & database schema types
supabase/
└── migrations/           # Database migration SQL schema scripts
```

---

## 🛠️ Environment Variable Setup

Create a `.env.local` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

*Note: For local testing, we have pre-configured quick credentials buttons on the sign-in screen.*

---

## 🗄️ Database Setup

1. Copy the contents of the database migration file:
   `supabase/migrations/20260520000000_init_schema.sql`
2. Open your project on the [Supabase Dashboard](https://supabase.com).
3. Navigate to the **SQL Editor** in the left sidebar.
4. Click **New Query**, paste the SQL script, and click **Run**.
5. This script initializes all tables, triggers, indexes, and enables Row Level Security (RLS).

---

## 💻 Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

---

## 🚢 Production Deployment

### 1. Deploy Supabase Database Cloud
- The DB schema and RLS policies are standard and run out-of-the-box on Supabase Cloud.
- Ensure you enable the `auth` signup trigger (included in the migration file) to auto-create user profile details.

### 2. Deploy Frontend on Vercel
1. Import your repository into **Vercel**.
2. Set the environment variables listed in the `.env.local` section.
3. Deploy! Vercel will automatically build the Next.js production bundle.
