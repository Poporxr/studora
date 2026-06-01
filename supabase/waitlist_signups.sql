create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  university_name text not null,
  matric_no text,
  department text not null,
  source text not null default 'waitlist_page',
  newsletter_opt_in boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists waitlist_signups_email_key
  on public.waitlist_signups (email);

alter table public.waitlist_signups
  add column if not exists university_name text;

alter table public.waitlist_signups
  alter column matric_no drop not null;

update public.waitlist_signups
  set university_name = 'Unknown'
  where university_name is null;

alter table public.waitlist_signups
  alter column university_name set not null;

drop index if exists waitlist_signups_matric_no_key;

create or replace function public.set_waitlist_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists waitlist_signups_set_updated_at on public.waitlist_signups;

create trigger waitlist_signups_set_updated_at
before update on public.waitlist_signups
for each row
execute function public.set_waitlist_updated_at();
