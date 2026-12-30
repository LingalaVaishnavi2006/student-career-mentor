-- ============================================================================
-- Student Career Mentor — Phase 3 PostgreSQL Schema & Row Level Security
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- A. Student Profiles
-- ============================================================================
create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  college_name text not null default '',
  academic_year text not null default '2nd Year'
    check (academic_year in ('1st Year', '2nd Year', '3rd Year', '4th Year')),
  career_goal text not null default 'Software Development Internship',
  skill_level text not null default 'Beginner'
    check (skill_level in ('Beginner', 'Intermediate', 'Advanced')),
  preferred_language text not null default 'Python'
    check (preferred_language in ('Java', 'Python', 'C', 'C++', 'JavaScript')),
  skills_to_improve text[] not null default array['Data Structures & Algorithms']::text[],
  target_timeline text not null default 'Within 3–4 Months',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_student_profiles_updated_at on public.student_profiles;
create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_updated_at();

-- Automatically create a starter profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.student_profiles (id, full_name, email, onboarding_completed)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- B. Daily Study Sessions
-- ============================================================================
create table if not exists public.daily_study_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  study_date date not null default current_date,
  available_duration_minutes integer not null check (available_duration_minutes between 5 and 600),
  total_planned_minutes integer not null default 0 check (total_planned_minutes >= 0),
  completed_duration_minutes integer not null default 0 check (completed_duration_minutes >= 0),
  session_status text not null default 'active'
    check (session_status in ('active', 'completed', 'archived')),
  notes text,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_daily_sessions_student_date
  on public.daily_study_sessions (student_id, study_date desc);

drop trigger if exists trg_daily_study_sessions_updated_at on public.daily_study_sessions;
create trigger trg_daily_study_sessions_updated_at
  before update on public.daily_study_sessions
  for each row execute function public.set_updated_at();

-- ============================================================================
-- C. Study Plans
-- ============================================================================
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.daily_study_sessions(id) on delete cascade,
  title text not null,
  description text not null default '',
  generation_date date not null default current_date,
  ai_generation_status text not null default 'generated'
    check (ai_generation_status in ('generated', 'fallback', 'migrated')),
  ai_model text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_plans_student_date
  on public.study_plans (student_id, generation_date desc);
create index if not exists idx_study_plans_session
  on public.study_plans (session_id);

drop trigger if exists trg_study_plans_updated_at on public.study_plans;
create trigger trg_study_plans_updated_at
  before update on public.study_plans
  for each row execute function public.set_updated_at();

-- ============================================================================
-- D. Study Tasks
-- ============================================================================
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.study_plans(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  topic text not null,
  description text not null default '',
  category text not null default 'Concept Learning',
  estimated_duration_minutes integer not null check (estimated_duration_minutes > 0),
  difficulty text not null default 'Medium'
    check (difficulty in ('Easy', 'Medium', 'Hard')),
  learning_activity text not null default '',
  practice_activity text not null default '',
  resource_suggestion text not null default '',
  completed boolean not null default false,
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_tasks_plan_position
  on public.study_tasks (plan_id, position);
create index if not exists idx_study_tasks_student_completed
  on public.study_tasks (student_id, completed);

drop trigger if exists trg_study_tasks_updated_at on public.study_tasks;
create trigger trg_study_tasks_updated_at
  before update on public.study_tasks
  for each row execute function public.set_updated_at();

-- ============================================================================
-- E. Roadmap Progress
-- ============================================================================
create table if not exists public.roadmap_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  stage_number integer not null check (stage_number between 1 and 8),
  stage_title text not null,
  topic_id text not null,
  topic_title text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (student_id, topic_id)
);

create index if not exists idx_roadmap_progress_student
  on public.roadmap_progress (student_id, stage_number);

drop trigger if exists trg_roadmap_progress_updated_at on public.roadmap_progress;
create trigger trg_roadmap_progress_updated_at
  before update on public.roadmap_progress
  for each row execute function public.set_updated_at();

-- ============================================================================
-- F. Quiz Attempts
-- ============================================================================
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  quiz_topic text not null,
  programming_language text,
  difficulty text not null default 'Intermediate'
    check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  total_questions integer not null check (total_questions > 0),
  correct_answers integer,
  score_percentage integer check (score_percentage is null or (score_percentage between 0 and 100)),
  questions_payload jsonb not null default '[]'::jsonb,
  user_answers jsonb,
  attempted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_quiz_attempts_student_date
  on public.quiz_attempts (student_id, created_at desc);

-- ============================================================================
-- G. Saved Learning Resources & AI Recommendations
-- ============================================================================
create table if not exists public.saved_resources (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  resource_id text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (student_id, resource_id)
);

create index if not exists idx_saved_resources_student
  on public.saved_resources (student_id);

create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  next_to_learn jsonb not null default '[]'::jsonb,
  skills_to_improve jsonb not null default '[]'::jsonb,
  topics_to_revise jsonb not null default '[]'::jsonb,
  suitable_projects jsonb not null default '[]'::jsonb,
  career_goal_skills jsonb not null default '[]'::jsonb,
  assistant_insights jsonb not null default '[]'::jsonb,
  ai_model text,
  generated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ai_recommendations_student
  on public.ai_recommendations (student_id, generated_at desc);

create table if not exists public.student_settings (
  student_id uuid primary key references auth.users(id) on delete cascade,
  default_daily_minutes integer not null default 60,
  study_reminders boolean not null default true,
  milestone_digest boolean not null default true,
  streak_alerts boolean not null default false,
  focus_timer_sound boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_student_settings_updated_at on public.student_settings;
create trigger trg_student_settings_updated_at
  before update on public.student_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS) — Strictly Scope All Data to Owner (`auth.uid()`)
-- ============================================================================
alter table public.student_profiles enable row level security;
alter table public.daily_study_sessions enable row level security;
alter table public.study_plans enable row level security;
alter table public.study_tasks enable row level security;
alter table public.roadmap_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.saved_resources enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.student_settings enable row level security;

-- student_profiles
drop policy if exists "Students read own profile" on public.student_profiles;
create policy "Students read own profile"
  on public.student_profiles for select
  using (auth.uid() = id);

drop policy if exists "Students insert own profile" on public.student_profiles;
create policy "Students insert own profile"
  on public.student_profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Students update own profile" on public.student_profiles;
create policy "Students update own profile"
  on public.student_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- daily_study_sessions
drop policy if exists "Students manage own study sessions" on public.daily_study_sessions;
create policy "Students manage own study sessions"
  on public.daily_study_sessions for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- study_plans
drop policy if exists "Students manage own study plans" on public.study_plans;
create policy "Students manage own study plans"
  on public.study_plans for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- study_tasks
drop policy if exists "Students manage own study tasks" on public.study_tasks;
create policy "Students manage own study tasks"
  on public.study_tasks for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- roadmap_progress
drop policy if exists "Students manage own roadmap progress" on public.roadmap_progress;
create policy "Students manage own roadmap progress"
  on public.roadmap_progress for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- quiz_attempts
drop policy if exists "Students manage own quiz attempts" on public.quiz_attempts;
create policy "Students manage own quiz attempts"
  on public.quiz_attempts for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- saved_resources
drop policy if exists "Students manage own saved resources" on public.saved_resources;
create policy "Students manage own saved resources"
  on public.saved_resources for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- ai_recommendations
drop policy if exists "Students manage own ai recommendations" on public.ai_recommendations;
create policy "Students manage own ai recommendations"
  on public.ai_recommendations for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- student_settings
drop policy if exists "Students manage own settings" on public.student_settings;
create policy "Students manage own settings"
  on public.student_settings for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);
