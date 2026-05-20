-- Create the initial tables for UPSC MCQ Platform

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- PROFILES
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  role text default 'user' check (role in ('admin', 'user')),
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- SECTIONS (Subjects)
create table public.sections (
  id uuid default gen_random_uuid() primary key,
  name text unique not null,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- PDFs
create table public.pdfs (
  id uuid default gen_random_uuid() primary key,
  filename text not null,
  storage_path text not null,
  status text default 'pending' check (status in ('pending', 'processing', 'parsed', 'failed')),
  total_questions integer default 0,
  failed_questions integer default 0,
  accuracy_score numeric(5, 2) default 0.00,
  uploaded_by uuid references public.profiles(id) on delete set null,
  error_log text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- QUESTIONS
create table public.questions (
  id uuid default gen_random_uuid() primary key,
  pdf_id uuid references public.pdfs(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  question_number integer not null,
  question_text text not null,
  correct_answer text check (correct_answer in ('A', 'B', 'C', 'D')),
  explanation text,
  difficulty text default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  nature text default 'factual' check (nature in ('factual', 'conceptual', 'analytical')),
  source_type text default 'test_series' check (source_type in ('test_series', 'PYQ')),
  parse_confidence numeric(3, 2) default 1.00,
  validation_status text default 'pending' check (validation_status in ('pending', 'approved', 'rejected')),
  needs_manual_review boolean default false,
  tags text[] default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- QUESTION OPTIONS
create table public.question_options (
  id uuid default gen_random_uuid() primary key,
  question_id uuid references public.questions(id) on delete cascade not null,
  option_letter text not null check (option_letter in ('A', 'B', 'C', 'D')),
  option_text text not null,
  unique (question_id, option_letter)
);

-- TESTS (Templates/Schedules)
create table public.tests (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  duration_minutes integer not null,
  total_marks integer default 200,
  is_practice boolean default false,
  section_id uuid references public.sections(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- TEST QUESTIONS
create table public.test_questions (
  test_id uuid references public.tests(id) on delete cascade not null,
  question_id uuid references public.questions(id) on delete cascade not null,
  sort_order integer not null,
  primary key (test_id, question_id)
);

-- TEST ATTEMPTS
create table public.test_attempts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  test_id uuid references public.tests(id) on delete cascade not null,
  started_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completed_at timestamp with time zone,
  status text default 'in_progress' check (status in ('in_progress', 'submitted', 'abandoned')),
  score numeric(5, 2) default 0.00,
  total_correct integer default 0,
  total_incorrect integer default 0,
  total_unanswered integer default 0,
  time_spent_seconds integer default 0
);

-- TEST ANSWERS
create table public.test_answers (
  id uuid default gen_random_uuid() primary key,
  attempt_id uuid references public.test_attempts(id) on delete cascade not null,
  question_id uuid references public.questions(id) on delete cascade not null,
  selected_option_letter text check (selected_option_letter in ('A', 'B', 'C', 'D')),
  is_correct boolean,
  time_spent_seconds integer default 0,
  marked_for_review boolean default false,
  unique (attempt_id, question_id)
);

-- REVIEW QUEUE
create table public.review_queue (
  id uuid default gen_random_uuid() primary key,
  question_id uuid references public.questions(id) on delete cascade not null,
  flag_reason text,
  reviewer_id uuid references public.profiles(id) on delete set null,
  status text default 'pending' check (status in ('pending', 'resolved')),
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- PARSER LOGS
create table public.parser_logs (
  id uuid default gen_random_uuid() primary key,
  pdf_id uuid references public.pdfs(id) on delete cascade not null,
  level text not null check (level in ('info', 'warn', 'error')),
  stage text not null,
  message text not null,
  details jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on all tables
alter table public.profiles enable row level security;
alter table public.sections enable row level security;
alter table public.pdfs enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.tests enable row level security;
alter table public.test_questions enable row level security;
alter table public.test_attempts enable row level security;
alter table public.test_answers enable row level security;
alter table public.review_queue enable row level security;
alter table public.parser_logs enable row level security;

-- Setup RLS Policies

-- Profiles Policies
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Sections Policies
create policy "Sections are viewable by everyone" on public.sections
  for select using (true);

create policy "Admin can manage sections" on public.sections
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- PDFs Policies
create policy "PDFs are viewable by authenticated users" on public.pdfs
  for select using (auth.uid() is not null);

create policy "Admin can manage PDFs" on public.pdfs
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Questions Policies
create policy "Questions are viewable by authenticated users" on public.questions
  for select using (auth.uid() is not null);

create policy "Admin can manage questions" on public.questions
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Question Options Policies
create policy "Question options are viewable by authenticated users" on public.question_options
  for select using (auth.uid() is not null);

create policy "Admin can manage question options" on public.question_options
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Tests Policies
create policy "Tests are viewable by authenticated users" on public.tests
  for select using (auth.uid() is not null);

create policy "Admin can manage tests" on public.tests
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Test Questions Policies
create policy "Test questions are viewable by authenticated users" on public.test_questions
  for select using (auth.uid() is not null);

create policy "Admin can manage test questions" on public.test_questions
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Test Attempts Policies
create policy "Users can view own test attempts" on public.test_attempts
  for select using (auth.uid() = user_id or exists (
    select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin'
  ));

create policy "Users can create own test attempts" on public.test_attempts
  for insert with check (auth.uid() = user_id);

create policy "Users can update own test attempts" on public.test_attempts
  for update using (auth.uid() = user_id or exists (
    select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin'
  ));

-- Test Answers Policies
create policy "Users can view own test answers" on public.test_answers
  for select using (
    exists (
      select 1 from public.test_attempts
      where test_attempts.id = test_answers.attempt_id
      and (test_attempts.user_id = auth.uid() or exists (
        select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'admin'
      ))
    )
  );

create policy "Users can insert own test answers" on public.test_answers
  for insert with check (
    exists (
      select 1 from public.test_attempts
      where test_attempts.id = attempt_id
      and test_attempts.user_id = auth.uid()
    )
  );

create policy "Users can update own test answers" on public.test_answers
  for update using (
    exists (
      select 1 from public.test_attempts
      where test_attempts.id = attempt_id
      and test_attempts.user_id = auth.uid()
    )
  );

-- Review Queue Policies
create policy "Admin can manage review queue" on public.review_queue
  for all using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Parser Logs Policies
create policy "Admin can view parser logs" on public.parser_logs
  for select using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

create policy "Parser system can insert logs" on public.parser_logs
  for insert with check (true);

-- PROFILE TRIGGER FOR AUTH SIGNUPS
-- Create trigger to automatically insert a profile when a new user signs up in Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'avatar_url',
    case
      -- Check if we want to default a specific email to admin (e.g., admin@upscprep.com)
      when new.email = 'admin@upscprep.com' then 'admin'
      else 'user'
    end
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
