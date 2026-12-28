begin;

alter table public.members
  add column if not exists assigned_city text,
  add column if not exists whatsapp_number text,
  add column if not exists login_username text;

alter table public.workspace_invites
  add column if not exists invite_full_name text,
  add column if not exists assigned_city text,
  add column if not exists whatsapp_number text,
  add column if not exists login_username text;

create or replace function public.accept_workspace_invite(invite_token text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  inv public.workspace_invites%rowtype;
  uid uuid := auth.uid();
  uemail text := lower(coalesce(auth.jwt()->>'email',''));
  full_name_value text;
begin
  if uid is null then raise exception 'Authentication required'; end if;

  select * into inv
  from public.workspace_invites
  where token_hash = encode(digest(invite_token,'sha256'),'hex')
  for update;

  if not found or inv.accepted_at is not null or inv.expires_at < now() then
    raise exception 'Invite is invalid, expired or already used';
  end if;
  if lower(inv.email) <> uemail then
    raise exception 'Sign in with the email address this invitation was sent to';
  end if;

  full_name_value := coalesce(nullif(trim(inv.invite_full_name),''), auth.jwt()->'user_metadata'->>'full_name', '');

  insert into public.members(workspace_id,user_id,role,assigned_city,whatsapp_number,login_username)
  values(inv.workspace_id,uid,inv.role,inv.assigned_city,inv.whatsapp_number,inv.login_username)
  on conflict(workspace_id,user_id) do update
  set role=excluded.role,
      status='active',
      assigned_city=coalesce(excluded.assigned_city,public.members.assigned_city),
      whatsapp_number=coalesce(excluded.whatsapp_number,public.members.whatsapp_number),
      login_username=coalesce(excluded.login_username,public.members.login_username);

  update public.workspace_invites set accepted_at=now() where id=inv.id;

  insert into public.profiles(user_id,full_name,phone)
  values(uid,full_name_value,inv.whatsapp_number)
  on conflict(user_id) do update
  set full_name=case when excluded.full_name<>'' then excluded.full_name else public.profiles.full_name end,
      phone=coalesce(excluded.phone,public.profiles.phone),
      updated_at=now();

  return inv.workspace_id;
end;
$$;


insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('firm-branding-assets','firm-branding-assets',false,3145728,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=3145728,allowed_mime_types=array['image/png','image/jpeg','image/webp'];

drop policy if exists firm_branding_assets_read on storage.objects;
create policy firm_branding_assets_read on storage.objects for select to authenticated
using (bucket_id='firm-branding-assets' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));

drop policy if exists firm_branding_assets_insert on storage.objects;
create policy firm_branding_assets_insert on storage.objects for insert to authenticated
with check (bucket_id='firm-branding-assets' and public.has_workspace_role(((storage.foldername(name))[1])::uuid,array['firm_admin']));

drop policy if exists firm_branding_assets_update on storage.objects;
create policy firm_branding_assets_update on storage.objects for update to authenticated
using (bucket_id='firm-branding-assets' and public.has_workspace_role(((storage.foldername(name))[1])::uuid,array['firm_admin']))
with check (bucket_id='firm-branding-assets' and public.has_workspace_role(((storage.foldername(name))[1])::uuid,array['firm_admin']));

drop policy if exists firm_branding_assets_delete on storage.objects;
create policy firm_branding_assets_delete on storage.objects for delete to authenticated
using (bucket_id='firm-branding-assets' and public.has_workspace_role(((storage.foldername(name))[1])::uuid,array['firm_admin']));

commit;
