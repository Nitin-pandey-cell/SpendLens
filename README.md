<div align="center">

# 💰 SpendLens

**A full-stack personal finance tracker for smarter spending decisions**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

[Features](#-features) • [Tech Stack](#-tech-stack) • [Architecture](#-architecture) • [Getting Started](#-getting-started) • [API](#-api-overview)

</div>

---

## 📖 About

**SpendLens** is a full-stack personal finance tracker built to help users log, categorize, and analyze their spending in real time. It's designed with a production-grade backend architecture — range-partitioned tables, background job processing, and full-text search — rather than a typical CRUD toy project.

## ✨ Features

- 📊 **Expense tracking & categorization** — log transactions and organize them by custom categories
- 🔍 **Fast trigram search** — instantly search past transactions by merchant/description
- ⚡ **Background job processing** — async tasks (e.g. recurring transaction generation, report exports) handled via Redis/BullMQ
- 📈 **Time-based analytics** — spending trends powered by PostgreSQL range partitioning for efficient date-range queries
- 🔐 **Reliable data integrity** — PL/pgSQL triggers enforce business rules at the database level
- 🐳 **One-command deployment** — fully containerized with Docker & Nginx

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React, TypeScript, Vite |
| **Backend** | Node.js, Express, Prisma ORM |
| **Database** | PostgreSQL 15 (range partitioning, PL/pgSQL triggers, GIN indexes, trigram search) |
| **Jobs/Queue** | Redis, BullMQ |
| **Infra** | Docker, Nginx |

## 🏗 Architecture

```
┌─────────────┐      ┌──────────────┐      ┌──────────────┐
│   React +   │──────▶  Express API │──────▶  PostgreSQL  │
│  TypeScript │◀──────│   (Prisma)   │◀──────│  (Partitioned)│
│    (Vite)   │      └──────┬───────┘      └──────────────┘
└─────────────┘             │
                             ▼
                      ┌──────────────┐
                      │ Redis/BullMQ │
                      │ (Background  │
                      │    Jobs)     │
                      └──────────────┘
```

All services run behind **Nginx** as a reverse proxy, orchestrated via **Docker Compose**.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- Docker & Docker Compose
- PostgreSQL 15 (if running outside Docker)

### Installation

```bash
# Clone the repository
git clone https://github.com/Dyfintie/DBMS_Project.git
cd DBMS_Project/spendlens

# Install dependencies (frontend & backend)
npm install

# Set up environment variables
cp .env.example .env
# Fill in DATABASE_URL, REDIS_URL, etc.

# Run database migrations
npx prisma migrate dev

# Start with Docker Compose
docker-compose up --build
```

The app should now be running at `http://localhost:3000` (frontend) and the API at `http://localhost:5000`.

### Running locally without Docker

```bash
# Backend
cd server
npm install
npm run dev

# Frontend
cd client
npm install
npm run dev
```

## 📡 API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/transactions` | List transactions (paginated, searchable) |
| `POST` | `/api/transactions` | Create a new transaction |
| `GET` | `/api/categories` | List all categories |
| `GET` | `/api/analytics/summary` | Get spending summary by date range |

> Full API documentation coming soon.

## 📂 Project Structure

```
spendlens/
├── client/          # React + TypeScript frontend
├── server/          # Express + Prisma backend
├── prisma/          # Database schema & migrations
├── docker-compose.yml
└── nginx/           # Nginx reverse proxy config
```

## 🗺 Roadmap

- [ ] Budget goal setting & alerts
- [ ] CSV/bank statement import
- [ ] Multi-currency support
- [ ] Mobile-responsive dashboard

## 👥 Contributors

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/KunalKhandelwal1/">
        <img src="https://github.com/KunalKhandelwal1.png" width="80px;" alt="Kunal Khandelwal"/><br />
        <sub><b>Kunal Khandelwal</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Ep1cGaimer">
        <img src="https://github.com/Ep1cGaimer.png" width="80px;" alt="Vivek G"/><br />
        <sub><b>Vivek G</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Dyfintie">
        <img src="https://github.com/Dyfintie.png" width="80px;" alt="Varun Pandey"/><br />
        <sub><b>Varun Pandey</b></sub>
      </a>
    </td>
  </tr>
</table>

---

<div align="center">
Made with ❤️ by Kunal Khandelwal, Vivek G & Varun Pandey
</div>
