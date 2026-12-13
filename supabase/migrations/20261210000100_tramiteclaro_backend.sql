create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  nombres text not null default '',
  cedula text unique,
  telefono text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_cedula_format check (cedula is null or cedula ~ '^[0-9]{10}$')
);

create table public.inclusion_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile_data jsonb not null default '{}'::jsonb,
  a11y_preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.tramite_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tramite_code text not null,
  current_step smallint not null default 1 check (current_step between 1 and 4),
  status text not null default 'draft' check (status in ('draft', 'completed_demo', 'submitted', 'cancelled')),
  form_data jsonb not null default '{}'::jsonb,
  assistant_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index one_open_draft_per_user_and_tramite
  on public.tramite_drafts (user_id, tramite_code) where status = 'draft';
create unique index tramite_drafts_id_user_id_unique on public.tramite_drafts(id, user_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  draft_id uuid not null references public.tramite_drafts(id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes bigint not null check (size_bytes between 1 and 5242880),
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded', 'processing', 'processed', 'review_required', 'failed')),
  extracted_data jsonb not null default '{}'::jsonb,
  field_confidence jsonb not null default '{}'::jsonb,
  processing_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint document_owner_matches_draft foreign key (draft_id, user_id)
    references public.tramite_drafts(id, user_id) deferrable initially immediate
);
create table public.tramite_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  draft_id uuid references public.tramite_drafts(id) on delete set null,
  tramite_code text not null,
  title text not null,
  receipt_code text,
  submitted_data jsonb not null default '{}'::jsonb,
  status text not null default 'completed_demo' check (status in ('completed_demo', 'submitted')),
  completed_at timestamptz not null default now()
);
create unique index one_history_entry_per_draft on public.tramite_history(draft_id) where draft_id is not null;

alter table public.profiles enable row level security;
alter table public.inclusion_profiles enable row level security;
alter table public.tramite_drafts enable row level security;
alter table public.documents enable row level security;
alter table public.tramite_history enable row level security;

create policy "profile owner only" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "inclusion profile owner only" on public.inclusion_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "draft owner only" on public.tramite_drafts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "document owner reads" on public.documents for select to authenticated
  using (user_id = (select auth.uid()));
create policy "document owner inserts" on public.documents for insert to authenticated
  with check (
    user_id = (select auth.uid()) and processing_status = 'uploaded'
    and extracted_data = '{}'::jsonb and exists (
      select 1 from public.tramite_drafts d where d.id = draft_id and d.user_id = (select auth.uid())
    )
  );
create policy "document owner deletes" on public.documents for delete to authenticated
  using (user_id = (select auth.uid()));
create policy "history owner read" on public.tramite_history for select to authenticated
  using (user_id = (select auth.uid()));
create policy "history owner insert" on public.tramite_history for insert to authenticated
  with check (user_id = (select auth.uid()));

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.inclusion_profiles to authenticated;
grant select, insert, update on public.tramite_drafts to authenticated;
grant select, insert, delete on public.documents to authenticated;
grant select, insert on public.tramite_history to authenticated;

create or replace function public.complete_tramite_demo(
  p_draft_id uuid,
  p_tramite_code text,
  p_title text,
  p_receipt_code text,
  p_submitted_data jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.tramite_drafts
     where id = p_draft_id and user_id = auth.uid() and status in ('draft', 'completed_demo')
  ) then raise exception 'Draft not found or not owned by user'; end if;
  if not exists (
    select 1 from public.documents
     where draft_id = p_draft_id and user_id = auth.uid() and processing_status = 'processed'
  ) then raise exception 'At least one processed document is required'; end if;
  if exists (
    select 1 from public.documents
     where draft_id = p_draft_id and user_id = auth.uid()
       and processing_status in ('uploaded', 'processing', 'review_required', 'failed')
  ) then raise exception 'Remove or review all pending documents first'; end if;
  update public.tramite_drafts
     set status = 'completed_demo', current_step = 4, updated_at = now()
   where id = p_draft_id and user_id = auth.uid() and status = 'draft';
  insert into public.tramite_history(user_id, draft_id, tramite_code, title, receipt_code, submitted_data, status)
  values (auth.uid(), p_draft_id, p_tramite_code, p_title, p_receipt_code, coalesce(p_submitted_data, '{}'::jsonb), 'completed_demo')
  on conflict (draft_id) where draft_id is not null do nothing;
end;
$$;
revoke all on function public.complete_tramite_demo(uuid, text, text, text, jsonb) from public;
grant execute on function public.complete_tramite_demo(uuid, text, text, text, jsonb) to authenticated;

create or replace function public.confirm_reviewed_document(p_document_id uuid, p_extracted_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.documents set
    extracted_data = coalesce(p_extracted_data, '{}'::jsonb),
    processing_status = 'processed',
    processing_error = null,
    updated_at = now()
  where id = p_document_id and user_id = auth.uid() and processing_status = 'review_required';
  if not found then raise exception 'Document not found or not awaiting review'; end if;
end;
$$;
revoke all on function public.confirm_reviewed_document(uuid, jsonb) from public;
grant execute on function public.confirm_reviewed_document(uuid, jsonb) to authenticated;

create or replace function public.save_inclusion_profile(p_profile_data jsonb, p_a11y_preferences jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  insert into public.inclusion_profiles as target(user_id, profile_data, a11y_preferences, updated_at)
  values (auth.uid(), coalesce(p_profile_data, '{}'::jsonb), coalesce(p_a11y_preferences, '{}'::jsonb), now())
  on conflict (user_id) do update set
    profile_data = target.profile_data || excluded.profile_data,
    a11y_preferences = target.a11y_preferences || excluded.a11y_preferences,
    updated_at = now();
end;
$$;
revoke all on function public.save_inclusion_profile(jsonb, jsonb) from public;
grant execute on function public.save_inclusion_profile(jsonb, jsonb) to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, nombres, cedula, telefono)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'nombres', ''),
    nullif(new.raw_user_meta_data ->> 'cedula', ''),
    nullif(new.raw_user_meta_data ->> 'telefono', '')
  );
  return new;
end;
$$;
create trigger on_auth_user_created_profile
  after insert on auth.users for each row execute procedure public.create_profile_for_new_user();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tramite-documentos', 'tramite-documentos', false, 5242880,
        array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "user reads own tramite files" on storage.objects for select to authenticated
  using (bucket_id = 'tramite-documentos' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "user uploads own tramite files" on storage.objects for insert to authenticated
  with check (bucket_id = 'tramite-documentos' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "user deletes own tramite files" on storage.objects for delete to authenticated
  using (bucket_id = 'tramite-documentos' and (storage.foldername(name))[1] = (select auth.uid()::text));
