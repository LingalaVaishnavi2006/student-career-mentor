# Student Career Mentor — Supabase Database Documentation

## Overview

All persistent student records live in PostgreSQL on Supabase with **Row Level Security (RLS)** enabled on every table. No student can read, insert, update, or delete another student's records.

## Tables & Relationships

1. **`public.student_profiles`**
   - Primary Key: `id` (`uuid`, FK -> `auth.users(id)` ON DELETE CASCADE)
   - Stores onboarding & profile fields (`full_name`, `email`, `college_name`, `academic_year`, `career_goal`, `skill_level`, `preferred_language`, `skills_to_improve`, `target_timeline`, `onboarding_completed`, `created_at`, `updated_at`).
   - Trigger `on_auth_user_created` automatically creates a starter profile row on user signup.

2. **`public.daily_study_sessions`**
   - Primary Key: `id` (`uuid`)
   - Foreign Key: `student_id` -> `auth.users(id)`
   - Tracks daily study time budget (`available_duration_minutes`), `total_planned_minutes`, `completed_duration_minutes`, `study_date`, `session_status` (`active`, `completed`, `archived`), and optional reflection `notes`.

3. **`public.study_plans`**
   - Primary Key: `id` (`uuid`)
   - Foreign Keys: `student_id` -> `auth.users(id)`, `session_id` -> `public.daily_study_sessions(id)`
   - Stores AI-generated or fallback plan metadata (`title`, `description`, `generation_date`, `ai_generation_status`, `ai_model`).

4. **`public.study_tasks`**
   - Primary Key: `id` (`uuid`)
   - Foreign Keys: `plan_id` -> `public.study_plans(id)`, `student_id` -> `auth.users(id)`
   - Stores individual tasks (`title`, `topic`, `description`, `category`, `estimated_duration_minutes`, `difficulty`, `learning_activity`, `practice_activity`, `resource_suggestion`, `completed`, `completed_at`, `position`).

5. **`public.roadmap_progress`**
   - Primary Key: `id` (`uuid`), Unique Constraint: `(student_id, topic_id)`
   - Tracks completion of each of the 34 topics across the 8 Software Development Internship stages.

6. **`public.quiz_attempts`**
   - Primary Key: `id` (`uuid`)
   - Stores AI-generated quiz questions (`questions_payload`), student's submitted answers (`user_answers`), and server-calculated `correct_answers` and `score_percentage`.

7. **`public.saved_resources`**
   - Primary Key: `id` (`uuid`), Unique Constraint: `(student_id, resource_id)`
   - Tracks bookmarked learning resources per student.

8. **`public.ai_recommendations`**
   - Primary Key: `id` (`uuid`)
   - Stores structured Gemini career & contextual learning recommendations (`next_to_learn`, `skills_to_improve`, `topics_to_revise`, `suitable_projects`, `career_goal_skills`, `assistant_insights`).

9. **`public.student_settings`**
   - Primary Key: `student_id` -> `auth.users(id)`
   - Persists study duration defaults and reminder preferences.

## Setup Instructions

1. Create a new project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Paste the contents of `supabase/migrations/001_initial_schema.sql` and click **Run**.
4. In **Authentication -> URL Configuration**, add:
   - Local development Site URL: `http://localhost:3000`
   - Local development Redirect URLs: `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password`
   - Production Vercel Site URL: `https://<your-vercel-domain>.vercel.app`
   - Production Vercel Redirect URLs: `https://<your-vercel-domain>.vercel.app/auth/callback` and `https://<your-vercel-domain>.vercel.app/reset-password`
5. Copy `.env.example` to `.env.local` for local dev (and configure the same environment variables in Vercel Project Settings -> Environment Variables for production).
