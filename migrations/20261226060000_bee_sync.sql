-- Where the Bee connector got to, so the app can show "last checked", how many conversations are
-- still being captured, and say so when the connector has gone quiet. Counts and a short fixed
-- message only: no conversation text, no lines, nothing from Bee. One row per caregiver.
create table public.bee_sync (
  owner_id           text primary key default auth.uid() references auth."user"(id) on delete cascade,
  last_checked_at    timestamptz not null default now(),
  last_status        text not null check (last_status in ('ok', 'no_agreement', 'error')),
  last_message       text check (last_message is null or char_length(last_message) <= 200),
  last_conversations int not null default 0 check (last_conversations >= 0),
  last_moments       int not null default 0 check (last_moments >= 0),
  last_notes         int not null default 0 check (last_notes >= 0),
  waiting            int not null default 0 check (waiting >= 0),
  last_new_at        timestamptz,
  -- Set when the connector runs with --watch: how often it checks, so the app can tell "quiet" from "stopped".
  watch_interval_sec int check (watch_interval_sec is null or watch_interval_sec between 30 and 86400)
);
alter table public.bee_sync enable row level security;
create policy bs_select on public.bee_sync for select to authenticated using (owner_id = (select auth.uid()));
create policy bs_insert on public.bee_sync for insert to authenticated with check (owner_id = (select auth.uid()));
create policy bs_update on public.bee_sync for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy bs_delete on public.bee_sync for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.bee_sync to authenticated;
grant insert (last_checked_at, last_status, last_message, last_conversations, last_moments, last_notes, waiting, last_new_at, watch_interval_sec),
      update (last_checked_at, last_status, last_message, last_conversations, last_moments, last_notes, waiting, last_new_at, watch_interval_sec)
  on public.bee_sync to authenticated;
