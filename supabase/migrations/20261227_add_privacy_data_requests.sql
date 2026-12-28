-- Privacy & Data Requests register for InvestiAI workspaces. Apply once in Supabase SQL Editor.
create table if not exists public.privacy_data_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  requestor_name text not null,
  requestor_email text,
  phone text,
  request_type text not null check (request_type in ('Access','Correction','Deletion','Objection','Restriction','Portability','Other')),
  notes text not null default '',
  status text not null default 'Received' check (status in ('Received','In Review','Completed','Rejected')) ,
  created_by uuid not null references auth.users(id),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.privacy_data_requests enable row level security;
drop policy if exists privacy_requests_read on public.privacy_data_requests;
create policy privacy_requests_read on public.privacy_data_requests for select using (public.has_workspace_role(workspace_id, array['firm_admin','manager']));
drop policy if exists privacy_requests_insert on public.privacy_data_requests;
create policy privacy_requests_insert on public.privacy_data_requests for insert with check (public.has_workspace_role(workspace_id, array['firm_admin','manager']) and created_by = auth.uid());
drop policy if exists privacy_requests_update on public.privacy_data_requests;
create policy privacy_requests_update on public.privacy_data_requests for update using (public.has_workspace_role(workspace_id, array['firm_admin','manager'])) with check (public.has_workspace_role(workspace_id, array['firm_admin','manager']));
