-- Real moments from the caregiver's day, found by the local Bee connector (on the caregiver's own
-- computer, under their own Bee login). Only the two lines that matter are stored, never the
-- conversation. Owner-only; never visible to family, trainers or anyone else.
create table public.bee_moments (
  id                 bigint generated always as identity primary key,
  owner_id           text not null default auth.uid() references auth."user"(id) on delete cascade,
  bee_conversation_id bigint not null check (bee_conversation_id > 0),
  happened_at        timestamptz not null,
  person_line        text not null check (char_length(person_line) between 1 and 280),
  caregiver_line     text not null check (char_length(caregiver_line) between 1 and 280),
  lang               text not null check (lang in ('ta','en')),
  scenario_slug      text not null check (scenario_slug ~ '^[a-z0-9-]{2,60}$'),
  verdict            text not null check (verdict in ('good','nearly','try_again','unsure')),
  codes              text[] not null default '{}',
  confidence         real check (confidence between 0 and 1),
  status             text not null default 'new' check (status in ('new','practised','dismissed')),
  created_at         timestamptz not null default now(),
  unique (owner_id, bee_conversation_id, person_line)
);
create index bee_moments_owner_idx on public.bee_moments (owner_id, happened_at desc);
alter table public.bee_moments enable row level security;
create policy bm_select on public.bee_moments for select to authenticated using (owner_id = (select auth.uid()));
create policy bm_insert on public.bee_moments for insert to authenticated with check (owner_id = (select auth.uid()));
create policy bm_update on public.bee_moments for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy bm_delete on public.bee_moments for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.bee_moments to authenticated;
grant insert (bee_conversation_id, happened_at, person_line, caregiver_line, lang, scenario_slug, verdict, codes, confidence)
  on public.bee_moments to authenticated;
grant update (status) on public.bee_moments to authenticated;
