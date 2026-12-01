-- RLS, helper functions, triggers

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- updated_at triggers
do $$ begin
  create trigger trg_organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_org_members_updated_at before update on public.organization_members for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_equipment_updated_at before update on public.equipment for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_warehouses_updated_at before update on public.warehouses for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_inventory_updated_at before update on public.inventory_items for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_documents_updated_at before update on public.documents for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_conversations_updated_at before update on public.conversations for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_tickets_updated_at before update on public.maintenance_tickets for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_work_orders_updated_at before update on public.work_orders for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger trg_action_confirmations_updated_at before update on public.action_confirmations for each row execute function public.set_updated_at();
exception when duplicate_object then null; end $$;

-- Helper: current user's active org membership
create or replace function public.is_org_member(org_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.is_active = true
  );
$$;

create or replace function public.has_org_role(org_id uuid, allowed_roles public.user_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.is_active = true
      and m.role = any(allowed_roles)
  );
$$;

-- Enable RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.equipment enable row level security;
alter table public.warehouses enable row level security;
alter table public.inventory_items enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.maintenance_tickets enable row level security;
alter table public.work_orders enable row level security;
alter table public.machine_faults enable row level security;
alter table public.audit_logs enable row level security;
alter table public.action_confirmations enable row level security;
alter table public.agent_feedback enable row level security;
alter table public.usage_metrics enable row level security;

-- Profiles: user can read/update own profile; admins can read profiles in org via membership join not directly modeled here (service/API handles).
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select using (id = auth.uid());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert with check (id = auth.uid());

-- Organizations: members can read their org
drop policy if exists organizations_select_member on public.organizations;
create policy organizations_select_member on public.organizations for select
using (exists (select 1 from public.organization_members m where m.organization_id = id and m.user_id = auth.uid() and m.is_active));

-- Organization members: user can read own memberships; admins manage within org
drop policy if exists org_members_select_own_or_admin on public.organization_members;
create policy org_members_select_own_or_admin on public.organization_members for select
using (user_id = auth.uid() or public.has_org_role(organization_id, array['administrator']::public.user_role[]));
drop policy if exists org_members_admin_insert on public.organization_members;
create policy org_members_admin_insert on public.organization_members for insert
with check (public.has_org_role(organization_id, array['administrator']::public.user_role[]));
drop policy if exists org_members_admin_update on public.organization_members;
create policy org_members_admin_update on public.organization_members for update
using (public.has_org_role(organization_id, array['administrator']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator']::public.user_role[]));

-- Roles/permissions: readable by authenticated users (non-sensitive metadata)
drop policy if exists roles_read_auth on public.roles;
create policy roles_read_auth on public.roles for select to authenticated using (true);
drop policy if exists permissions_read_auth on public.permissions;
create policy permissions_read_auth on public.permissions for select to authenticated using (true);
drop policy if exists role_permissions_read_auth on public.role_permissions;
create policy role_permissions_read_auth on public.role_permissions for select to authenticated using (true);

-- Generic org-scoped read policy macro pattern
drop policy if exists equipment_select_org on public.equipment;
create policy equipment_select_org on public.equipment for select using (public.is_org_member(organization_id));
drop policy if exists equipment_admin_write on public.equipment;
create policy equipment_admin_write on public.equipment for all
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));

drop policy if exists warehouses_select_org on public.warehouses;
create policy warehouses_select_org on public.warehouses for select using (public.is_org_member(organization_id));
drop policy if exists warehouses_admin_write on public.warehouses;
create policy warehouses_admin_write on public.warehouses for all
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));

drop policy if exists inventory_select_org on public.inventory_items;
create policy inventory_select_org on public.inventory_items for select using (public.is_org_member(organization_id));
drop policy if exists inventory_write_roles on public.inventory_items;
create policy inventory_write_roles on public.inventory_items for all
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));

drop policy if exists documents_select_org on public.documents;
create policy documents_select_org on public.documents for select using (public.is_org_member(organization_id));
drop policy if exists documents_manage_roles on public.documents;
create policy documents_manage_roles on public.documents for all
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));

drop policy if exists chunks_select_org on public.document_chunks;
create policy chunks_select_org on public.document_chunks for select using (public.is_org_member(organization_id));
drop policy if exists chunks_manage_roles on public.document_chunks;
create policy chunks_manage_roles on public.document_chunks for all
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));

drop policy if exists conversations_select_org on public.conversations;
create policy conversations_select_org on public.conversations for select
using (public.is_org_member(organization_id) and (user_id = auth.uid() or public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[])));
drop policy if exists conversations_insert_self on public.conversations;
create policy conversations_insert_self on public.conversations for insert
with check (public.is_org_member(organization_id) and user_id = auth.uid());
drop policy if exists conversations_update_self on public.conversations;
create policy conversations_update_self on public.conversations for update
using (public.is_org_member(organization_id) and user_id = auth.uid())
with check (public.is_org_member(organization_id) and user_id = auth.uid());

drop policy if exists messages_select_org on public.conversation_messages;
create policy messages_select_org on public.conversation_messages for select
using (public.is_org_member(organization_id));
drop policy if exists messages_insert_org on public.conversation_messages;
create policy messages_insert_org on public.conversation_messages for insert
with check (public.is_org_member(organization_id));

drop policy if exists tickets_select_org on public.maintenance_tickets;
create policy tickets_select_org on public.maintenance_tickets for select using (public.is_org_member(organization_id));
drop policy if exists tickets_insert_roles on public.maintenance_tickets;
create policy tickets_insert_roles on public.maintenance_tickets for insert
with check (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer','operator']::public.user_role[]));
drop policy if exists tickets_update_roles on public.maintenance_tickets;
create policy tickets_update_roles on public.maintenance_tickets for update
using (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer']::public.user_role[]));

drop policy if exists work_orders_select_org on public.work_orders;
create policy work_orders_select_org on public.work_orders for select using (public.is_org_member(organization_id));
drop policy if exists work_orders_write_roles on public.work_orders;
create policy work_orders_write_roles on public.work_orders for all
using (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer']::public.user_role[]))
with check (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer']::public.user_role[]));

drop policy if exists faults_select_org on public.machine_faults;
create policy faults_select_org on public.machine_faults for select using (public.is_org_member(organization_id));
drop policy if exists faults_insert_roles on public.machine_faults;
create policy faults_insert_roles on public.machine_faults for insert
with check (public.has_org_role(organization_id, array['administrator','supervisor','maintenance_engineer','operator']::public.user_role[]));

drop policy if exists audit_select_admin on public.audit_logs;
create policy audit_select_admin on public.audit_logs for select
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));
drop policy if exists audit_insert_member on public.audit_logs;
create policy audit_insert_member on public.audit_logs for insert
with check (public.is_org_member(organization_id));

drop policy if exists confirmations_select_org on public.action_confirmations;
create policy confirmations_select_org on public.action_confirmations for select
using (public.is_org_member(organization_id) and (user_id = auth.uid() or public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[])));
drop policy if exists confirmations_insert_self on public.action_confirmations;
create policy confirmations_insert_self on public.action_confirmations for insert
with check (public.is_org_member(organization_id) and user_id = auth.uid());
drop policy if exists confirmations_update_self on public.action_confirmations;
create policy confirmations_update_self on public.action_confirmations for update
using (public.is_org_member(organization_id) and user_id = auth.uid())
with check (public.is_org_member(organization_id) and user_id = auth.uid());

drop policy if exists feedback_select_org on public.agent_feedback;
create policy feedback_select_org on public.agent_feedback for select using (public.is_org_member(organization_id));
drop policy if exists feedback_insert_self on public.agent_feedback;
create policy feedback_insert_self on public.agent_feedback for insert
with check (public.is_org_member(organization_id) and (user_id = auth.uid() or user_id is null));

drop policy if exists usage_select_admin on public.usage_metrics;
create policy usage_select_admin on public.usage_metrics for select
using (public.has_org_role(organization_id, array['administrator','supervisor']::public.user_role[]));
drop policy if exists usage_insert_member on public.usage_metrics;
create policy usage_insert_member on public.usage_metrics for insert
with check (public.is_org_member(organization_id));

-- Ticket/WO numbering helper
create sequence if not exists public.ticket_seq start 1001;
create sequence if not exists public.work_order_seq start 5001;

create or replace function public.next_ticket_number()
returns text language sql as $$ select 'MT-' || nextval('public.ticket_seq')::text; $$;

create or replace function public.next_work_order_number()
returns text language sql as $$ select 'WO-' || nextval('public.work_order_seq')::text; $$;

-- Hybrid search RPC
create or replace function public.search_document_chunks(
  p_org_id uuid,
  p_query text,
  p_embedding vector(768),
  p_equipment_id uuid default null,
  p_department text default null,
  p_document_type text default null,
  p_limit int default 8
)
returns table (
  chunk_id uuid,
  document_id uuid,
  document_name text,
  section text,
  page integer,
  content text,
  similarity float,
  text_rank float,
  score float
)
language sql stable security definer set search_path = public as $$
  with q as (
    select plainto_tsquery('english', coalesce(p_query, '')) as tsq
  )
  select
    c.id as chunk_id,
    d.id as document_id,
    d.name as document_name,
    c.section,
    c.page,
    c.content,
    case when p_embedding is null or c.embedding is null then 0
         else 1 - (c.embedding <=> p_embedding) end as similarity,
    ts_rank_cd(c.fts, q.tsq) as text_rank,
    (case when p_embedding is null or c.embedding is null then 0 else (1 - (c.embedding <=> p_embedding)) end) * 0.7
      + ts_rank_cd(c.fts, q.tsq) * 0.3 as score
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  cross join q
  where c.organization_id = p_org_id
    and d.organization_id = p_org_id
    and d.deleted_at is null
    and d.status = 'indexed'
    and public.is_org_member(p_org_id)
    and (p_equipment_id is null or d.equipment_id = p_equipment_id)
    and (p_department is null or d.department = p_department)
    and (p_document_type is null or d.document_type = p_document_type)
    and (
      (p_embedding is not null and c.embedding is not null and (c.embedding <=> p_embedding) < 0.6)
      or (q.tsq <> ''::tsquery and c.fts @@ q.tsq)
      or c.content ilike '%' || p_query || '%'
    )
  order by score desc
  limit greatest(1, least(coalesce(p_limit, 8), 20));
$$;
