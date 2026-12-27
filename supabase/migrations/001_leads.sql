-- Supabase leads & anonymized public reports table
create table if not exists public.leads (
  id uuid primary key,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  report_payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Index for quick public report lookups by id
create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- Enable Row Level Security (server route uses service role key)
alter table public.leads enable row level security;
