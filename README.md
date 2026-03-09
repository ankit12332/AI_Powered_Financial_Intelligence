# AI-Powered Financial Intelligence

A SaaS-style financial analysis platform that allows users to upload transaction data (CSV), view spending insights on a dashboard, and interact with an AI assistant to understand their finances.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | Turborepo + pnpm |
| Frontend | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui |
| Backend | NestJS 11, TypeScript, Passport JWT |
| Database | PostgreSQL (via Prisma ORM v7) |
| AI | OpenRouter API (Llama 3.1 8B) |
| Charts | Recharts |

## System Architecture

```
┌─────────────────┐       ┌──────────────────┐       ┌────────────┐
│   Next.js App   │──────▶│  NestJS API      │──────▶│ PostgreSQL │
│   (port 3000)   │  REST │  (port 3001)     │Prisma │            │
└─────────────────┘       └──────┬───────────┘       └────────────┘
                                 │
                                 │ HTTP
                                 ▼
                          ┌──────────────┐
                          │  OpenRouter  │
                          │  (Llama 3.1) │
                          └──────────────┘
```

**Frontend** → Auth pages (login/signup), Dashboard (summary cards, bar chart, pie chart, recent transactions table), CSV Upload page, AI Chat page.

**Backend** → Modular NestJS architecture:
- `auth` — JWT-based signup/login with bcrypt password hashing
- `transactions` — CSV upload, parsing, validation, storage
- `analytics` — Aggregated spending summaries (by category, by month)
- `ai` — OpenRouter integration; sends user's financial context to Llama model
- `prisma` — Global database service using Prisma ORM with PG adapter

## Database Schema

```
┌──────────────┐     ┌──────────────┐     ┌─────────────────┐
│    users     │     │   uploads    │     │  transactions   │
├──────────────┤     ├──────────────┤     ├─────────────────┤
│ id (uuid)    │◀──┐ │ id (uuid)    │◀──┐ │ id (uuid)       │
│ email        │   │ │ user_id (fk) │   │ │ user_id (fk)    │
│ name         │   └─│ filename     │   └─│ upload_id (fk)  │
│ password_hash│     │ status       │     │ date            │
│ created_at   │     │ row_count    │     │ description     │
└──────────────┘     │ uploaded_at  │     │ amount          │
                     └──────────────┘     │ category        │
                                          │ type (CR/DR)    │
                                          │ created_at      │
                                          └─────────────────┘
```

- `users` → `uploads` (1:N) → `transactions` (1:N)
- `users` → `transactions` (1:N)
- Enums: `UploadStatus` (PENDING, PROCESSING, COMPLETED, FAILED), `TransactionType` (CREDIT, DEBIT)

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register (email, name, password) |
| POST | `/api/auth/login` | No | Login, returns JWT |
| POST | `/api/transactions/upload` | JWT | Upload CSV file (multipart) |
| GET | `/api/transactions` | JWT | List transactions (paginated) |
| GET | `/api/transactions/uploads` | JWT | List upload history |
| GET | `/api/analytics/summary` | JWT | Spending summary + charts data |
| POST | `/api/ai/chat` | JWT | AI chat about finances |

## Setup Instructions

### Prerequisites

- Node.js >= 18
- pnpm 9+
- PostgreSQL database (or use Prisma Postgres)

### 1. Clone and Install

```bash
git clone https://github.com/<your-username>/AI_Powered_Financial_Intelligence.git
cd AI_Powered_Financial_Intelligence
pnpm install
```

### 2. Configure Environment

Create `apps/backend/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
JWT_SECRET="your-secret-key"
OPENROUTER_API_KEY="your-openrouter-api-key"
OPENROUTER_MODEL="meta-llama/llama-3.1-8b-instruct"
```

Get an OpenRouter API key from [openrouter.ai](https://openrouter.ai).

### 3. Run Database Migrations

```bash
cd apps/backend
npx prisma migrate dev
```

### 4. Start Development

```bash
# From project root — starts both frontend and backend
pnpm dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

### 5. Test with Sample Data

A `sample-transactions.csv` file is included in the project root. After signing up, upload it from the Upload page to populate the dashboard.

## AI Integration

The AI layer uses **OpenRouter** with **Meta Llama 3.1 8B Instruct** model. When a user asks a question:

1. Backend fetches the user's financial summary (totals, categories, monthly breakdown, recent transactions)
2. This data is injected as context into a system prompt
3. The user's question + financial context is sent to OpenRouter
4. The AI responds with specific, data-backed financial insights

**Domain validation**: CSV uploads are validated for financial columns (amount, description). Non-financial files are rejected with a clear error message.

## Project Structure

```
├── apps/
│   ├── backend/           # NestJS API
│   │   ├── src/
│   │   │   ├── auth/      # JWT authentication
│   │   │   ├── transactions/ # CSV upload & parsing
│   │   │   ├── analytics/ # Spending aggregations
│   │   │   ├── ai/        # OpenRouter AI integration
│   │   │   └── prisma/    # Database service
│   │   └── prisma/        # Schema & migrations
│   └── frontend/          # Next.js app
│       ├── app/           # Pages (dashboard, upload, ai, auth)
│       ├── components/ui/ # shadcn/ui components
│       └── lib/           # API client, auth context
├── packages/
│   ├── ui/                # Shared React components
│   ├── eslint-config/     # Shared ESLint configs
│   └── typescript-config/ # Shared TS configs
└── sample-transactions.csv
```
