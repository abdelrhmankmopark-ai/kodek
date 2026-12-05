# KodeK Backend API

Node.js + Express API using Supabase Auth and PostgreSQL. Frontend remains in the repository root; backend lives in `backend/`.

## Setup
1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env`; fill `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Project Settings → API.
4. From this folder run `npm install`, then `npm start`.
5. For deployment, set these same variables in the hosting provider's environment settings. Never commit `.env`.

## Endpoints
- GET `/api/health`
- POST `/api/auth/signup` { name, email, password }
- POST `/api/auth/login` { email, password }
- GET `/api/me` (Bearer access token)
- GET `/api/courses`
- GET `/api/courses/:courseId/lessons`
- GET `/api/me/progress` (Bearer access token)
- POST `/api/me/progress` { lesson_id, completed } (Bearer access token)

## Important
GitHub Pages serves only static frontend files; it does not run this Node server. Deploy the `backend/` directory to a Node.js host and then set the API base URL in the frontend. Keep the Supabase service-role key private; this starter uses the anon key and relies on RLS. Add stricter course/lesson write policies and admin authorization before production.