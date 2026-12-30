export const SCHEMA = `
create table if not exists agencies (id uuid primary key, name text not null, phone text not null default '', created_at timestamptz not null default now());
create table if not exists users (id uuid primary key, agency_id uuid not null references agencies(id) on delete cascade, email text not null unique, name text not null, pass_hash text not null, created_at timestamptz not null default now());
create table if not exists sessions (token_hash text primary key, user_id uuid not null references users(id) on delete cascade, expires_at timestamptz not null);
create table if not exists invites (code_hash text primary key, agency_id uuid not null references agencies(id) on delete cascade, expires_at timestamptz not null);
create table if not exists clients (
  id uuid primary key, agency_id uuid not null references agencies(id) on delete cascade,
  first_name text not null, last_name text not null, birth_year int not null, county text not null,
  lang text not null default 'en' check (lang in ('en','es')),
  plan_status text not null default 'unknown' check (plan_status in ('ending','staying','unknown')),
  phone text not null default '', email text not null default '',
  contacted_at timestamptz, created_at timestamptz not null default now());
create index if not exists clients_agency on clients(agency_id);
create table if not exists intakes (
  id uuid primary key, client_id uuid not null references clients(id) on delete cascade, agency_id uuid not null references agencies(id) on delete cascade,
  token_hash text not null unique, status text not null default 'sent' check (status in ('sent','started','done','revoked')),
  failed_checks int not null default 0, state text, version int not null default 0,
  consent_at timestamptz, completed_at timestamptz, expires_at timestamptz not null, created_at timestamptz not null default now());
create index if not exists intakes_client on intakes(client_id);
create table if not exists scopes (
  id uuid primary key, client_id uuid not null references clients(id) on delete cascade, agency_id uuid not null references agencies(id) on delete cascade,
  intake_id uuid not null unique references intakes(id) on delete cascade, products text[] not null, signer_name text not null, relationship text not null,
  form_version text not null, lang text not null, signed_at timestamptz not null default now());
create table if not exists leads (id uuid primary key, name text not null, agency text not null, email text not null, counties text not null default '', created_at timestamptz not null default now());
create table if not exists audit (id bigserial primary key, agency_id uuid references agencies(id) on delete cascade, user_id uuid, client_id uuid, action text not null, at timestamptz not null default now());
create table if not exists limits (key text primary key, count int not null, resets_at timestamptz not null);
`;
