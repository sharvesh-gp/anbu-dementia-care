-- Household agreement required before any Bee moment can be saved. A person living with dementia
-- may not be able to consent alone, so the caregiver records that the person was told in their
-- language and that the family member responsible agrees. Revoking stops all new uploads.
create table public.bee_consents (
  owner_id         text primary key default auth.uid() references auth."user"(id) on delete cascade,
  person_told      boolean not null check (person_told),
  family_agreed    boolean not null check (family_agreed),
  private_excluded boolean not null check (private_excluded),
  understands_data boolean not null check (understands_data),
  responsible_name text not null check (char_length(responsible_name) between 1 and 80),
  agreed_at        timestamptz not null default now(),
  revoked_at       timestamptz
);
alter table public.bee_consents enable row level security;
create policy bc_select on public.bee_consents for select to authenticated using (owner_id = (select auth.uid()));
create policy bc_insert on public.bee_consents for insert to authenticated with check (owner_id = (select auth.uid()));
create policy bc_update on public.bee_consents for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy bc_delete on public.bee_consents for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.bee_consents to authenticated;
grant insert (person_told, family_agreed, private_excluded, understands_data, responsible_name),
      update (person_told, family_agreed, private_excluded, understands_data, responsible_name, agreed_at, revoked_at)
  on public.bee_consents to authenticated;

create function private.bee_consented(p_user text) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.bee_consents where owner_id = p_user and revoked_at is null) $$;
grant execute on function private.bee_consented(text) to authenticated;

-- Enforced in the database, not only in the connector: no active agreement, no new moment.
drop policy bm_insert on public.bee_moments;
create policy bm_insert on public.bee_moments for insert to authenticated
  with check (owner_id = (select auth.uid()) and private.bee_consented((select auth.uid())));
