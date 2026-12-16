create table public.signal_workspaces (
 id uuid primary key,
 owner_hash text not null,
 payload jsonb not null,
 updated_at timestamptz default now()
);
alter table public.signal_workspaces enable row level security;
revoke all on public.signal_workspaces from anon, authenticated;
