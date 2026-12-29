-- Outbound AI customer-notification calls and audit trail.
-- Run once in Supabase SQL Editor before deploying the updated application.

alter table public.cases
  add column if not exists voice_call_consent boolean not null default false,
  add column if not exists voice_call_consent_at timestamptz,
  add column if not exists voice_call_consent_basis text;

create table if not exists public.ai_call_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  provider text not null default 'vapi',
  provider_call_id text unique,
  status text not null default 'queued' check (status in ('queued','ringing','in-progress','completed','failed','no-answer','busy','cancelled','ended')),
  to_number text not null,
  customer_name text,
  consent_basis text not null,
  call_summary text,
  transcript text,
  ended_reason text,
  recording_url text,
  error_message text,
  customer_whatsapp_opt_in boolean not null default false,
  followup_whatsapp_status text not null default 'not_started' check (followup_whatsapp_status in ('not_started','drafted','sent','failed','skipped')),
  insurer_email_status text not null default 'not_started' check (insurer_email_status in ('not_started','drafted','sent','failed','skipped')),
  metadata jsonb not null default '{}',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

create index if not exists ai_call_sessions_case_idx on public.ai_call_sessions(case_id, created_at desc);
create index if not exists ai_call_sessions_workspace_idx on public.ai_call_sessions(workspace_id, created_at desc);

alter table public.ai_call_sessions enable row level security;
alter table public.ai_call_sessions force row level security;

drop policy if exists ai_call_sessions_read on public.ai_call_sessions;
create policy ai_call_sessions_read on public.ai_call_sessions
  for select using (public.is_workspace_member(workspace_id));

drop policy if exists ai_call_sessions_insert on public.ai_call_sessions;
create policy ai_call_sessions_insert on public.ai_call_sessions
  for insert with check (public.has_workspace_role(workspace_id, array['firm_admin','manager']) and created_by = auth.uid());

drop policy if exists ai_call_sessions_update on public.ai_call_sessions;
create policy ai_call_sessions_update on public.ai_call_sessions
  for update using (public.has_workspace_role(workspace_id, array['firm_admin','manager']))
  with check (public.has_workspace_role(workspace_id, array['firm_admin','manager']));

comment on table public.ai_call_sessions is 'Audit records for outbound AI service-notification calls; call artifacts may contain personal data.';

-- Enforce that every call-session row references a case in the same workspace.
drop trigger if exists ai_call_sessions_workspace_guard on public.ai_call_sessions;
create trigger ai_call_sessions_workspace_guard before insert or update of workspace_id,case_id
  on public.ai_call_sessions for each row execute function public.enforce_case_workspace_match();
