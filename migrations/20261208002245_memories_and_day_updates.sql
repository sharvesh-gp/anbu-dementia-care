-- Memory companion: short notes the local Bee connector extracts from the elder's day (never
-- transcripts), shared with the care circle, plus an optional daily family update.

-- Family updates are off until the circle owner (elder or guardian) turns them on.
alter table public.circles add column share_day_updates boolean not null default false;
alter table public.circles add column family_phone text check (family_phone is null or family_phone ~ '^\+?[0-9 ]{6,20}$');
grant update (share_day_updates, family_phone) on public.circles to authenticated;

create table public.memories (
  id                  bigint generated always as identity primary key,
  circle_id           uuid not null references public.circles(id) on delete cascade,
  created_by          text not null default auth.uid() references auth."user"(id) on delete cascade,
  bee_conversation_id bigint check (bee_conversation_id is null or bee_conversation_id > 0),
  happened_at         timestamptz not null,
  kind                text not null check (kind in ('person','event','plan','meal','activity','mood','note')),
  text_ta             text not null check (char_length(text_ta) between 1 and 240),
  text_en             text not null check (char_length(text_en) between 1 and 240),
  created_at          timestamptz not null default now(),
  unique (circle_id, happened_at, text_en)
);
create index memories_circle_idx on public.memories (circle_id, happened_at desc);
create index memories_creator_idx on public.memories (created_by);
alter table public.memories enable row level security;
create policy mem_select on public.memories for select to authenticated
  using (circle_id in (select private.my_circle_ids()));
create policy mem_insert on public.memories for insert to authenticated
  with check (created_by = (select auth.uid()) and circle_id in (select private.my_circle_ids())
              and private.bee_consented((select auth.uid())));
create policy mem_delete on public.memories for delete to authenticated
  using (created_by = (select auth.uid())
         or circle_id in (select id from public.circles where owner_id = (select auth.uid())));
grant select, delete on public.memories to authenticated;
grant insert (circle_id, bee_conversation_id, happened_at, kind, text_ta, text_en) on public.memories to authenticated;

create table public.day_updates (
  id          bigint generated always as identity primary key,
  circle_id   uuid not null references public.circles(id) on delete cascade,
  created_by  text not null default auth.uid() references auth."user"(id) on delete cascade,
  day         date not null,
  summary_ta  text not null check (char_length(summary_ta) between 1 and 1200),
  summary_en  text not null check (char_length(summary_en) between 1 and 1200),
  created_at  timestamptz not null default now(),
  unique (circle_id, day)
);
create index day_updates_creator_idx on public.day_updates (created_by);
alter table public.day_updates enable row level security;
create policy du_select on public.day_updates for select to authenticated
  using (circle_id in (select private.my_circle_ids()));
create policy du_insert on public.day_updates for insert to authenticated
  with check (created_by = (select auth.uid()) and circle_id in (select private.my_circle_ids())
              and private.bee_consented((select auth.uid()))
              and exists (select 1 from public.circles c where c.id = circle_id and c.share_day_updates));
create policy du_update on public.day_updates for update to authenticated
  using (created_by = (select auth.uid())) with check (created_by = (select auth.uid())
              and exists (select 1 from public.circles c where c.id = circle_id and c.share_day_updates));
create policy du_delete on public.day_updates for delete to authenticated
  using (created_by = (select auth.uid())
         or circle_id in (select id from public.circles where owner_id = (select auth.uid())));
grant select, delete on public.day_updates to authenticated;
grant insert (circle_id, day, summary_ta, summary_en), update (summary_ta, summary_en) on public.day_updates to authenticated;
