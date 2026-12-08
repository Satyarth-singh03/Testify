import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Question from "../models/Question.js";

const SAMPLE_QUESTIONS = [
  {
    questionText: "Which HTTP status code indicates that a resource was successfully created?",
    options: ["200 OK", "201 Created", "204 No Content", "400 Bad Request"],
    correctOptionIndex: 1,
    category: "Web & HTTP",
    explanation: "201 Created is returned after a POST request creates a new resource on the server.",
  },
  {
    questionText: "In React, which hook is used to perform side effects such as fetching data?",
    options: ["useState", "useEffect", "useRef", "useMemo"],
    correctOptionIndex: 1,
    category: "React",
    explanation: "useEffect runs after render and handles side effects like API calls, subscriptions, and timers.",
  },
  {
    questionText: "Why should passwords be hashed with bcrypt before storing them in MongoDB?",
    options: [
      "To compress the database size",
      "To allow faster sorting by password",
      "To protect user credentials even if the database is leaked",
      "Because MongoDB rejects plain-text strings",
    ],
    correctOptionIndex: 2,
    category: "Security",
    explanation: "bcrypt is a one-way salted hash, so original passwords cannot be read back if the DB is compromised.",
  },
  {
    questionText: "In Express.js, what is the purpose of middleware functions?",
    options: [
      "To replace the database driver",
      "To inspect or modify req/res objects before reaching the final route handler",
      "To compile JSX into HTML",
      "To automatically generate CSS styles",
    ],
    correctOptionIndex: 1,
    category: "Express",
    explanation: "Middleware runs in the request-response cycle for tasks like auth checks, JSON parsing, and logging.",
  },
  {
    questionText: "Which Mongoose method hides a schema field (like password) from default query results?",
    options: ["hidden: true", "private: true", "select: false", "exclude: true"],
    correctOptionIndex: 2,
    category: "MongoDB",
    explanation: "Setting select: false in a Mongoose schema prevents the field from being returned unless .select('+field') is used.",
  },
  {
    questionText: "Where should a JWT secret key be stored in a Node.js application?",
    options: [
      "Hardcoded inside React components",
      "In an environment variable (.env) excluded from Git",
      "Inside package.json scripts",
      "In browser localStorage",
    ],
    correctOptionIndex: 1,
    category: "Security",
    explanation: "Secrets belong in server-side environment variables and must never be committed to Git or sent to the browser.",
  },
  {
    questionText: "In a timed online test, what should be the source of truth for remaining time?",
    options: [
      "A JavaScript setInterval counter in React state only",
      "A timestamp stored in browser sessionStorage",
      "Start and expiry timestamps stored on the server/database",
      "The user's system clock",
    ],
    correctOptionIndex: 2,
    category: "Architecture",
    explanation: "Client timers can be paused or reset on refresh; storing start/expiry on the server keeps the timer tamper-proof.",
  },
  {
    questionText: "Which HTTP method is conventionally used to update an existing resource in a REST API?",
    options: ["GET", "POST", "PUT", "HEAD"],
    correctOptionIndex: 2,
    category: "Web & HTTP",
    explanation: "PUT (or PATCH for partial updates) is used to update an existing resource.",
  },
  {
    questionText: "What does CORS stand for in web development?",
    options: [
      "Cross-Origin Resource Sharing",
      "Client-Oriented Request Service",
      "Centralized Object Routing System",
      "Cross-Origin Response Security",
    ],
    correctOptionIndex: 0,
    category: "Web & HTTP",
    explanation: "Cross-Origin Resource Sharing controls which frontend origins are allowed to call your backend API.",
  },
  {
    questionText: "In React Router, what is the role of a ProtectedRoute wrapper component?",
    options: [
      "To minify JavaScript bundles",
      "To block or redirect unauthenticated or unauthorized users from a route",
      "To cache API responses in memory",
      "To style navigation links",
    ],
    correctOptionIndex: 1,
    category: "React",
    explanation: "ProtectedRoute checks auth state and user role before rendering a private page.",
  },
];

async function seedQuestions() {
  const connected = await connectDB();
  if (!connected) {
    console.error("Cannot seed questions without MONGODB_URI in server/.env");
    process.exit(1);
  }

  const existingCount = await Question.countDocuments();
  if (existingCount >= 10) {
    console.log(`Database already has ${existingCount} questions. Skipping seed.`);
  } else {
    await Question.deleteMany({});
    await Question.insertMany(SAMPLE_QUESTIONS);
    console.log(`Seeded ${SAMPLE_QUESTIONS.length} sample MCQs.`);
  }

  await mongoose.disconnect();
}

seedQuestions().catch((err) => {
  console.error("Question seed failed:", err.message);
  process.exit(1);
});
