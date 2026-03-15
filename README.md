# 📸 Snappshoot

A full-stack photography booking platform similar to Flashoot — connecting clients with professional photographers.

## Tech Stack

### Backend
- **Node.js + Express** — REST API
- **MongoDB + Mongoose** — Database
- **Socket.io** — Real-time messaging
- **Stripe** — Payment processing
- **Cloudinary** — Image storage & optimization
- **Nodemailer** — Email notifications
- **JWT** — Authentication

### Frontend
- **React 18 + Vite** — UI framework
- **Tailwind CSS** — Styling (dark theme)
- **React Router v7** — Routing
- **Stripe React** — Payments
- **Socket.io-client** — Real-time chat
- **React Hot Toast** — Notifications

## Features

- 🔐 **Authentication** — JWT with refresh tokens, email verification, password reset
- 👤 **User Roles** — Client, Photographer, Admin
- 📷 **Photographer Profiles** — Portfolio, packages, availability, verified badges
- 🔍 **Advanced Search** — Filter by city, specialization, price, rating, location radius
- 📅 **Booking System** — Package selection, date/time picker, location
- 💳 **Payments** — Stripe integration with webhooks, refunds
- 💬 **Real-time Chat** — Socket.io powered messaging
- ⭐ **Reviews** — Ratings, replies, helpful votes
- 🛡️ **Admin Dashboard** — User/photographer management, analytics
- 📧 **Email Notifications** — Booking confirmations, reminders

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Stripe account
- Cloudinary account

### Setup

1. **Clone and install:**
```bash
npm run install:all
```

2. **Configure environment:**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit both .env files with your credentials
```

3. **Start development:**
```bash
npm run dev
# Backend: http://localhost:5000
# Frontend: http://localhost:3000
```

### Docker
```bash
docker-compose up -d
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/photographers` | List photographers |
| GET | `/api/photographers/:id` | Photographer profile |
| POST | `/api/bookings` | Create booking |
| POST | `/api/payments/create-intent` | Stripe payment intent |
| GET | `/api/reviews/photographer/:id` | Get reviews |
| GET | `/api/messages/conversations` | Get conversations |
| GET | `/api/admin/stats` | Admin dashboard stats |

## Project Structure

```
snappshoot/
├── backend/
│   └── src/
│       ├── config/          # DB, Cloudinary config
│       ├── controllers/     # Route handlers
│       ├── middleware/      # Auth, error handling
│       ├── models/          # Mongoose schemas
│       ├── routes/          # Express routes
│       ├── socket/          # Socket.io events
│       └── utils/           # Email, API features
├── frontend/
│   └── src/
│       ├── assets/          # CSS styles
│       ├── components/      # Reusable components
│       ├── context/         # Auth & Socket context
│       ├── pages/           # Route pages
│       └── services/        # API calls
└── docker-compose.yml
```