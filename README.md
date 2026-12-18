# Voice Diary: Simple To-Do List

**Team:** NeuroVoice Solutions

A small to-do list with user accounts, built for people recovering from aphasia. It is the warm-up build for the larger **Voice Diary** speech-rehabilitation project.

## What we have built
- Sign up, log in and log out (JWT, passwords hashed with bcrypt)
- Each person sees only their own tasks
- Add, edit, complete / un-complete and delete tasks
- Open tasks and finished tasks shown in separate lists
- One-tap starter ideas (e.g. "Practise 5 words")
- "Listen" button that reads a task aloud using the browser's speech feature
- Progress bar, loading spinners, empty state and clear pop-up messages (toasts) after every action
- Aphasia-friendly design: large text and buttons, high contrast, plain words, icons with labels, one action per button, visible keyboard focus

## Stack
MongoDB (Mongoose) · Express · React (Vite) · Node.js · Tailwind CSS · react-hot-toast. Express serves the built React app, so one service gives one public HTTPS URL.

## Hosting
- App: Render (web service), HTTPS provided by Render
- Database: MongoDB Atlas (free tier)

## Run locally
1. Install Node 18+ and create a free MongoDB Atlas cluster (or use a local MongoDB).
2. `cp .env.example .env` and fill in `MONGODB_URI` and `JWT_SECRET`.
3. `npm install && npm run build`
4. `npm start`, then open http://localhost:5000

For hot reload: run `npm run dev:server` and `npm run dev:client` in two terminals, then open http://localhost:5173.

## Deploy on Render
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables: `MONGODB_URI`, `JWT_SECRET`
- In Atlas, allow network access from anywhere (0.0.0.0/0) for the free tier.

## Known issues
- Render's free plan sleeps when idle, so the first load can take up to a minute.
- No password reset or email verification yet.
- "Listen" depends on the browser's built-in voices, which vary by device.
- Tokens are kept in browser local storage for simplicity.
- No automated tests yet.
