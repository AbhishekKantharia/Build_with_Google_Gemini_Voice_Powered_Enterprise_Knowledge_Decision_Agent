-- Kaarya AI simulated demo seed data
-- Run after migrations. Requires at least one auth user to exist for profile-linked rows in real use;
-- this seed focuses on org/business data and demo content.

insert into public.organizations (id, name, slug)
values ('00000000-0000-0000-0000-000000000001', 'Kaarya Demo Manufacturing', 'kaarya-demo')
on conflict (id) do update set name = excluded.name;

insert into public.roles (name, description) values
  ('operator', 'Plant operator - read/search, inventory check, create tickets/faults'),
  ('maintenance_engineer', 'Maintenance engineer - tickets, work orders, faults'),
  ('supervisor', 'Supervisor - approvals, management, audit visibility'),
  ('administrator', 'Administrator - full access')
on conflict (name) do nothing;

insert into public.permissions (key, description) values
  ('documents:read', 'Read documents'),
  ('knowledge:search', 'Search knowledge'),
  ('inventory:read', 'Read inventory'),
  ('tickets:create', 'Create maintenance tickets'),
  ('work_orders:create', 'Create work orders'),
  ('inventory:update', 'Update inventory'),
  ('documents:manage', 'Manage documents'),
  ('users:manage', 'Manage users'),
  ('audit:read', 'Read audit logs')
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on (
  (r.name = 'operator' and p.key in ('documents:read','knowledge:search','inventory:read','tickets:create')) or
  (r.name = 'maintenance_engineer' and p.key in ('documents:read','knowledge:search','inventory:read','tickets:create','work_orders:create')) or
  (r.name = 'supervisor' and p.key in ('documents:read','knowledge:search','inventory:read','tickets:create','work_orders:create','inventory:update','documents:manage','audit:read')) or
  (r.name = 'administrator')
)
on conflict do nothing;

-- Equipment
insert into public.equipment (id, organization_id, equipment_code, name, department, location, status, metadata) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'M-001', 'Conveyor Motor', 'Production', 'Line A', 'operational', '{"type":"motor","criticality":"high"}'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'M-002', 'Hydraulic Press', 'Production', 'Line B', 'operational', '{"type":"press","criticality":"high"}'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'M-003', 'Packaging Unit', 'Packaging', 'Line C', 'operational', '{"type":"packaging","criticality":"medium"}'),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'M-004', 'Industrial Cooling System', 'Utilities', 'Plant Room', 'degraded', '{"type":"cooling","criticality":"critical"}')
on conflict (organization_id, equipment_code) do update set name = excluded.name, status = excluded.status, metadata = excluded.metadata;

-- Warehouses
insert into public.warehouses (id, organization_id, name, location) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Main Warehouse', 'Building 1'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Maintenance Stores', 'Building 2')
on conflict (organization_id, name) do nothing;

-- Inventory
insert into public.inventory_items (organization_id, warehouse_id, part_number, part_name, available_quantity, reserved_quantity, min_stock, equipment_codes) values
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'CF-404', 'Cooling Fan', 12, 2, 5, ARRAY['M-004']),
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'MB-220', 'Motor Bearing', 34, 4, 10, ARRAY['M-001','M-003']),
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'HF-110', 'Hydraulic Filter', 8, 1, 4, ARRAY['M-002']),
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'TS-550', 'Temperature Sensor', 6, 0, 3, ARRAY['M-004','M-002']),
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'LUB-IND-68', 'Lubricant', 20, 3, 8, ARRAY['M-001','M-002','M-003'])
on conflict (organization_id, warehouse_id, part_number) do update
set part_name = excluded.part_name, available_quantity = excluded.available_quantity, reserved_quantity = excluded.reserved_quantity, min_stock = excluded.min_stock, equipment_codes = excluded.equipment_codes, last_updated_at = now();

-- Simulated documents (metadata; content/chunks can be indexed by ingestion pipeline or seed script)
insert into public.documents (id, organization_id, name, document_type, language, department, equipment_id, access_classification, version, status, metadata) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'M-004 Industrial Cooling System Manual', 'manual', 'en', 'Utilities', '10000000-0000-0000-0000-000000000004', 'internal', 1, 'indexed', '{"simulated":true}'),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Cooling System Overheating SOP', 'sop', 'en', 'Utilities', '10000000-0000-0000-0000-000000000004', 'internal', 1, 'indexed', '{"simulated":true}'),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Conveyor Motor Maintenance SOP', 'sop', 'en', 'Production', '10000000-0000-0000-0000-000000000001', 'internal', 1, 'indexed', '{"simulated":true}')
on conflict (id) do update set name = excluded.name, status = excluded.status;

-- Simulated chunks (embeddings null; text search still works, embedding pipeline can fill later)
insert into public.document_chunks (organization_id, document_id, chunk_index, content, section, page, metadata) values
  ('00000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001',0,'M-004 Industrial Cooling System: If coolant temperature exceeds 85C, check cooling fan CF-404, inspect coolant level, clean heat exchanger fins, and verify temperature sensor TS-550 calibration. Shut down if temperature exceeds 95C.','Troubleshooting',12,'{"simulated":true}'),
  ('00000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002',0,'Overheating procedure: 1) Confirm alarm on control panel. 2) Inspect cooling fan operation. 3) Check for blocked airflow. 4) Verify coolant flow. 5) Replace faulty temperature sensor if readings inconsistent. 6) Escalate to maintenance supervisor if unresolved within 15 minutes.','Overheating Response',3,'{"simulated":true}'),
  ('00000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002',1,'Previous incident note: M-004 overheated due to cooling fan bearing wear and dust buildup. Replacing CF-404 cooling fan and cleaning vents resolved the issue.','Historical Notes',5,'{"simulated":true}'),
  ('00000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000003',0,'M-001 Conveyor Motor SOP: Inspect motor bearing MB-220 for noise/vibration every 500 hours. Use LUB-IND-68 lubricant per schedule. Lockout/tagout before maintenance.','Maintenance',2,'{"simulated":true}')
on conflict (document_id, chunk_index) do update set content = excluded.content, section = excluded.section, page = excluded.page;

-- Simulated maintenance tickets
insert into public.maintenance_tickets (id, organization_id, ticket_number, equipment_id, department, problem_description, priority, status, evidence) values
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'MT-1001', '10000000-0000-0000-0000-000000000004', 'Utilities', 'Cooling fan vibration and overheating alarm', 'high', 'resolved', '[{"type":"note","text":"Replaced CF-404"}]'::jsonb),
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'MT-1002', '10000000-0000-0000-0000-000000000001', 'Production', 'Conveyor motor abnormal noise', 'medium', 'in_progress', '[]'::jsonb)
on conflict (organization_id, ticket_number) do update set problem_description = excluded.problem_description, status = excluded.status;
