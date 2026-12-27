-- Run this SQL in your Supabase SQL Editor to enable Server-Side AI Free Credits
-- (users get 10 free credits on signup; only the server can deduct/refund credits).

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  ai_credits integer not null default 10 check (ai_credits >= 0),
  ai_credits_used integer not null default 0 check (ai_credits_used >= 0),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

-- Users can ONLY read their own plan & credit balance (cannot edit credits client-side)
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

-- Auto-create profile with 10 free AI credits when a new user signs up
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, plan, ai_credits)
  values (new.id, 'free', 10)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

-- Backfill existing users with 10 free credits
insert into public.user_profiles (id, plan, ai_credits)
select id, 'free', 10 from auth.users
on conflict (id) do nothing;

-- Atomic credit consumption (called strictly by server with service_role key)
create or replace function public.consume_ai_credit(p_user_id uuid)
returns table(allowed boolean, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining integer;
begin
  update public.user_profiles
  set
    ai_credits = ai_credits - 1,
    ai_credits_used = ai_credits_used + 1,
    updated_at = now()
  where id = p_user_id and ai_credits > 0
  returning ai_credits into v_remaining;

  if found then
    return query select true, v_remaining;
  else
    select coalesce(ai_credits, 0) into v_remaining
    from public.user_profiles
    where id = p_user_id;
    return query select false, coalesce(v_remaining, 0);
  end if;
end;
$$;

-- Refund 1 credit if upstream Gemini API call fails or hits free-tier rate limit
create or replace function public.refund_ai_credit(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining integer;
begin
  update public.user_profiles
  set
    ai_credits = ai_credits + 1,
    ai_credits_used = greatest(0, ai_credits_used - 1),
    updated_at = now()
  where id = p_user_id
  returning ai_credits into v_remaining;

  return coalesce(v_remaining, 0);
end;
$$;

-- Lock RPC execution to server-side service_role only
revoke all on function public.consume_ai_credit(uuid) from public, anon, authenticated;
revoke all on function public.refund_ai_credit(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_credit(uuid) to service_role;
grant execute on function public.refund_ai_credit(uuid) to service_role;
