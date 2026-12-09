# Testify — Online Assessment Platform (MERN)

Testify is a full-stack MERN (MongoDB, Express.js, React, Node.js) online MCQ assessment platform featuring role-based authentication, a server-controlled 10-minute timer, automatic submission on expiry, server-side scoring, post-submission answer explanations, attempt history, and an admin question bank.

## Live Demo

- **Frontend (Vercel):** `https://<your-vercel-app>.vercel.app` *(update after deployment)*
- **Backend API (Render):** `https://<your-render-service>.onrender.com/api/health` *(update after deployment)*

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@testify.com` | `Student@123` |
| **Admin** | `admin@testify.com` | `Admin@123` |

*(You can also register a new student account via `/signup`.)*

---

## Key Features

- **Authentication & Authorization:** Email/password signup and login with `bcryptjs` password hashing, JWT tokens, and role-based access control (`student` vs. `admin`).
- **Admin Panel:** Protected CRUD interface to add, edit, and delete MCQs (with category and post-submission explanations).
- **Online Test Engine:** Fetches 10 MCQs from MongoDB, displays one question per screen with Previous/Next navigation, a Question Navigator (answered/unanswered status), and instant answer persistence.
- **Server-Enforced 10-Minute Timer:** Start and expiry timestamps (`startedAt`, `expiresAt`) are stored in MongoDB. Refreshing or reopening the browser resumes the exact remaining time and auto-submits when expired.
- **Security & Integrity:**
  - Correct answers and explanations are stripped from all API responses until an attempt is submitted.
  - Scores are calculated exclusively on the server.
  - Duplicate submissions are prevented via an atomic status transition (`in_progress` → `submitted`).
- **Results & Attempt History:** Detailed score breakdown with explanations after submission, plus a history table showing scores, dates, and time taken.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router, CSS
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `cors`
- **Database:** MongoDB Atlas

---

## Local Setup

### Prerequisites
- Node.js `v18+` (tested on `v22.21.0`)
- A MongoDB Atlas cluster (free M0 tier)

### 1. Clone & Configure Backend
```powershell
git clone https://github.com/Satyarth-singh03/Testify.git
cd Testify/server
npm install
```

Create `server/.env` from `server/.env.example`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/testify?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_secret
CLIENT_URL=http://localhost:5173
```

Seed the demo accounts and 10 sample MCQs:
```powershell
npm run seed:demo
npm run seed:questions
npm run dev
```

### 2. Configure & Run Frontend
Open a second terminal:
```powershell
cd Testify/client
npm install
npm run dev
```
The app will run at `http://localhost:5173`.

---

## Deployment Notes (Free Tier)

- **MongoDB Atlas (M0 Free Tier):** Allow network access from `0.0.0.0/0` so Render can connect.
- **Backend on Render (Free Web Service):**
  - Root Directory: `server`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Env Vars: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL)
  - *Note:* Render's free tier spins down after 15 minutes of inactivity; the first request after idle may take ~30–50 seconds.
- **Frontend on Vercel (Free Hobby Tier):**
  - Root Directory: `client`
  - Framework Preset: `Vite`
  - Env Var: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
  - Includes `client/vercel.json` for SPA route rewrites.
