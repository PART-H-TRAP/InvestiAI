-- Run in Supabase SQL editor. Enable RLS; each workspace member sees only their workspace.
create extension if not exists pgcrypto;
create table public.workspaces (
 id uuid primary key default gen_random_uuid(), name text not null,
 created_at timestamptz not null default now()
);
create table public.members (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, full_name text, role text not null default 'investigator' check (role in ('admin','investigator','reviewer')),
 created_at timestamptz not null default now(), unique(workspace_id,user_id)
);
create table public.cases (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 claim_number text not null, customer_name text not null, customer_phone text, customer_email text, insurer text not null,
 claim_type text, status text not null default 'new', priority text not null default 'medium',
 assigned_to uuid references public.members(id), created_by uuid references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.case_events (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 case_id uuid not null references public.cases(id) on delete cascade, actor_id uuid references auth.users(id),
 event_type text not null, summary text not null, metadata jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create table public.documents (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 case_id uuid not null references public.cases(id) on delete cascade, file_name text not null,
 storage_path text, document_type text, verification_status text not null default 'pending',
 uploaded_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table public.call_sessions (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 case_id uuid not null references public.cases(id) on delete cascade, mode text not null default 'demo',
 status text not null default 'queued', transcript text, summary text, consent_status text not null default 'not_requested',
 started_at timestamptz, ended_at timestamptz, created_at timestamptz not null default now()
);
create table public.email_drafts (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 case_id uuid not null references public.cases(id) on delete cascade, recipient text, subject text not null, body text not null,
 status text not null default 'draft', created_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table public.investigation_reports (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 case_id uuid not null references public.cases(id) on delete cascade, version int not null default 1,
 content jsonb not null default '{}', status text not null default 'draft', reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
alter table public.workspaces enable row level security;
alter table public.members enable row level security;
alter table public.cases enable row level security;
alter table public.case_events enable row level security;
alter table public.documents enable row level security;
alter table public.call_sessions enable row level security;
alter table public.email_drafts enable row level security;
alter table public.investigation_reports enable row level security;
create or replace function public.is_workspace_member(wid uuid) returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from public.members m where m.workspace_id=wid and m.user_id=auth.uid())
$$;
create policy "members can read own workspaces" on public.workspaces for select using (public.is_workspace_member(id));
create policy "members can read workspace members" on public.members for select using (public.is_workspace_member(workspace_id));
create policy "members can read cases" on public.cases for select using (public.is_workspace_member(workspace_id));
create policy "members can create cases" on public.cases for insert with check (public.is_workspace_member(workspace_id));
create policy "members can update cases" on public.cases for update using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can read case events" on public.case_events for select using (public.is_workspace_member(workspace_id));
create policy "members can add case events" on public.case_events for insert with check (public.is_workspace_member(workspace_id));
create policy "members can manage documents" on public.documents for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage calls" on public.call_sessions for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage email drafts" on public.email_drafts for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy "members can manage reports" on public.investigation_reports for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
-- Storage: create a private bucket named case-documents in Supabase and apply workspace-scoped policies before production.
