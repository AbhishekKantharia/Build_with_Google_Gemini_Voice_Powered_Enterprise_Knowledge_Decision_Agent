-- Kaarya AI - extensions and enums
create extension if not exists pgcrypto;
create extension if not exists vector;
create extension if not exists pg_trgm;

do $$ begin
  create type public.user_role as enum ('operator', 'maintenance_engineer', 'supervisor', 'administrator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_priority as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.work_order_status as enum ('draft', 'scheduled', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.fault_severity as enum ('low', 'medium', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.document_status as enum ('uploaded', 'processing', 'indexed', 'failed', 'archived');
exception when duplicate_object then null; end $$;
