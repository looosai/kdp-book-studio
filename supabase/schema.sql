-- Run this SQL in your Supabase project's SQL Editor to enable cross-device
-- cloud sync for KDP Book Studio projects (RLS-protected per user).

create table if not exists public.kdp_projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Book',
  trim_label text not null default '8.5x11',
  paper_stock text not null default 'white',
  status text not null default 'Needs Review',
  page_count integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.kdp_projects enable row level security;

create policy "Users can view their own projects"
  on public.kdp_projects for select
  using (auth.uid() = user_id);

create policy "Users can insert their own projects"
  on public.kdp_projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own projects"
  on public.kdp_projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own projects"
  on public.kdp_projects for delete
  using (auth.uid() = user_id);

create index if not exists idx_kdp_projects_user_updated
  on public.kdp_projects (user_id, updated_at desc);

-- Optional Storage bucket for exported PDFs & high-resolution illustrations
insert into storage.buckets (id, name, public)
values ('kdp-assets', 'kdp-assets', false)
on conflict (id) do nothing;

create policy "Users manage own kdp-assets"
  on storage.objects for all
  using (
    bucket_id = 'kdp-assets'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'kdp-assets'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
