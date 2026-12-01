-- Kaarya AI core schema
-- NOTE: Seed data may be provided for environment setup. All tenant-sensitive tables include organization_id and RLS.

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  language_preference text not null default 'hinglish',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null default 'operator',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name public.user_role not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  equipment_code text not null,
  name text not null,
  department text,
  location text,
  status text not null default 'operational',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, equipment_code)
);

create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  part_number text not null,
  part_name text not null,
  available_quantity integer not null default 0 check (available_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  min_stock integer not null default 0 check (min_stock >= 0),
  equipment_codes text[] not null default '{}',
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, warehouse_id, part_number)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  document_type text not null,
  language text not null default 'en',
  department text,
  equipment_id uuid references public.equipment(id) on delete set null,
  access_classification text not null default 'internal',
  uploaded_by uuid references public.profiles(id) on delete set null,
  version integer not null default 1,
  storage_path text,
  source_filename text,
  mime_type text,
  status public.document_status not null default 'uploaded',
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  section text,
  page integer,
  token_count integer,
  embedding vector(768),
  fts tsvector generated always as (to_tsvector('english', coalesce(content, ''))) stored,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (document_id, chunk_index)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  language text not null default 'hinglish',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  modality text not null default 'text' check (modality in ('text','audio','tool')),
  content text,
  transcript text,
  citations jsonb not null default '[]'::jsonb,
  tool_name text,
  tool_payload jsonb,
  latency_ms integer,
  created_at timestamptz not null default now()
);

create table if not exists public.maintenance_tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  ticket_number text not null,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  requester_id uuid references public.profiles(id) on delete set null,
  department text,
  problem_description text not null,
  priority public.ticket_priority not null default 'medium',
  status public.ticket_status not null default 'open',
  evidence jsonb not null default '[]'::jsonb,
  confirmation_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, ticket_number)
);

create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_number text not null,
  ticket_id uuid references public.maintenance_tickets(id) on delete set null,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  maintenance_task text not null,
  priority public.ticket_priority not null default 'medium',
  assigned_team text,
  required_spare_parts jsonb not null default '[]'::jsonb,
  status public.work_order_status not null default 'draft',
  created_by uuid references public.profiles(id) on delete set null,
  confirmation_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, work_order_number)
);

create table if not exists public.machine_faults (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  fault_category text not null,
  description text not null,
  severity public.fault_severity not null default 'medium',
  occurred_at timestamptz not null default now(),
  reported_by uuid references public.profiles(id) on delete set null,
  confirmation_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  tool_name text,
  input jsonb,
  output jsonb,
  status text not null,
  error_message text,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.action_confirmations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  tool_name text not null,
  proposed_input jsonb not null,
  readback_text text,
  confirmation_phrase text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected','executed','expired','failed')),
  idempotency_key text,
  confirmed_at timestamptz,
  executed_at timestamptz,
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, idempotency_key)
);

create table if not exists public.agent_feedback (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  message_id uuid references public.conversation_messages(id) on delete set null,
  rating integer check (rating between 1 and 5),
  feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.usage_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  metric_type text not null,
  metric_value numeric not null,
  unit text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_org_members_org_user on public.organization_members(organization_id, user_id);
create index if not exists idx_documents_org_status on public.documents(organization_id, status);
create index if not exists idx_documents_org_equipment on public.documents(organization_id, equipment_id);
create index if not exists idx_chunks_org_doc on public.document_chunks(organization_id, document_id);
create index if not exists idx_chunks_fts on public.document_chunks using gin (fts);
create index if not exists idx_chunks_embedding on public.document_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);
create index if not exists idx_inventory_org_part on public.inventory_items(organization_id, part_number);
create index if not exists idx_tickets_org_status on public.maintenance_tickets(organization_id, status);
create index if not exists idx_tickets_org_equipment on public.maintenance_tickets(organization_id, equipment_id);
create index if not exists idx_work_orders_org_status on public.work_orders(organization_id, status);
create index if not exists idx_faults_org_equipment_time on public.machine_faults(organization_id, equipment_id, occurred_at desc);
create index if not exists idx_audit_org_created on public.audit_logs(organization_id, created_at desc);
create index if not exists idx_usage_org_type_created on public.usage_metrics(organization_id, metric_type, created_at desc);
