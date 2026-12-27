-- Anbu core schema: profiles, care circles, practice attempts, spaced review, assessments,
-- wellbeing (private), NGO groups with consent, trainer review queue, usage quotas.
-- Every table: RLS on, explicit grants, one policy per operation.

create schema private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id               text primary key default auth.uid() references auth."user"(id) on delete cascade,
  display_name     text not null check (char_length(display_name) between 1 and 60),
  locale           text not null default 'ta' check (locale in ('ta','en')),
  recipient_name   text not null default 'Amma' check (char_length(recipient_name) between 1 and 40),
  relationship     text not null default 'parent' check (relationship in ('parent','spouse','grandparent','in_law','other')),
  focus_slugs      text[] not null default '{}',
  save_transcripts boolean not null default true,
  onboarded        boolean not null default false,
  created_at       timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete_own on public.profiles for delete to authenticated using (id = (select auth.uid()));
grant select, insert, update, delete on public.profiles to authenticated;

-- ---------------------------------------------------------------- care circles
create table public.circles (
  id         uuid primary key default gen_random_uuid(),
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  join_code  text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz not null default now()
);
create index circles_owner_idx on public.circles (owner_id);

create table public.circle_members (
  circle_id   uuid not null references public.circles(id) on delete cascade,
  user_id     text not null references auth."user"(id) on delete cascade,
  member_name text not null check (char_length(member_name) between 1 and 60),
  role        text not null default 'member' check (role in ('owner','member')),
  joined_at   timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_members_user_idx on public.circle_members (user_id);

create function private.my_circle_ids() returns setof uuid
  language sql stable security definer set search_path = ''
  as $$ select circle_id from public.circle_members where user_id = (select auth.uid()) $$;
grant execute on function private.my_circle_ids() to authenticated;

alter table public.circles enable row level security;
create policy circles_select_member on public.circles for select to authenticated
  using (owner_id = (select auth.uid()) or id in (select private.my_circle_ids()));
create policy circles_insert_own on public.circles for insert to authenticated with check (owner_id = (select auth.uid()));
create policy circles_update_owner on public.circles for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy circles_delete_owner on public.circles for delete to authenticated using (owner_id = (select auth.uid()));
grant select, insert (name), update (name), delete on public.circles to authenticated;

alter table public.circle_members enable row level security;
create policy cm_select_same_circle on public.circle_members for select to authenticated
  using (circle_id in (select private.my_circle_ids()));
-- Joining happens only through public.join_circle(code); the owner row through create_circle().
create policy cm_delete_self_or_owner on public.circle_members for delete to authenticated
  using (user_id = (select auth.uid())
         or circle_id in (select id from public.circles where owner_id = (select auth.uid())));
grant select, delete on public.circle_members to authenticated;

create function public.create_circle(p_name text, p_member_name text) returns uuid
  language plpgsql security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_id uuid;
  begin
    if v_uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
    insert into public.circles (owner_id, name) values (v_uid, p_name) returning id into v_id;
    insert into public.circle_members (circle_id, user_id, member_name, role) values (v_id, v_uid, p_member_name, 'owner');
    return v_id;
  end $$;
revoke execute on function public.create_circle(text, text) from public, anon;
grant execute on function public.create_circle(text, text) to authenticated;

create function public.join_circle(p_code text, p_member_name text) returns uuid
  language plpgsql security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_id uuid;
  begin
    if v_uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
    select id into v_id from public.circles where join_code = upper(trim(p_code));
    if v_id is null then return null; end if;
    insert into public.circle_members (circle_id, user_id, member_name)
      values (v_id, v_uid, p_member_name) on conflict do nothing;
    return v_id;
  end $$;
revoke execute on function public.join_circle(text, text) from public, anon;
grant execute on function public.join_circle(text, text) to authenticated;

create table public.circle_notes (
  id          bigint generated always as identity primary key,
  circle_id   uuid not null references public.circles(id) on delete cascade,
  author_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 60),
  kind        text not null default 'worked' check (kind in ('worked','didnt','info')),
  body        text not null check (char_length(body) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index circle_notes_circle_idx on public.circle_notes (circle_id, created_at desc);
create index circle_notes_author_idx on public.circle_notes (author_id);
alter table public.circle_notes enable row level security;
create policy notes_select_circle on public.circle_notes for select to authenticated
  using (circle_id in (select private.my_circle_ids()));
create policy notes_insert_member on public.circle_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and circle_id in (select private.my_circle_ids()));
create policy notes_delete_author on public.circle_notes for delete to authenticated
  using (author_id = (select auth.uid()));
grant select, insert (circle_id, author_name, kind, body), delete on public.circle_notes to authenticated;

-- ---------------------------------------------------------------- NGO groups and consent
create table public.orgs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  join_code  text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz not null default now()
);
create table public.org_members (
  org_id    uuid not null references public.orgs(id) on delete cascade,
  user_id   text not null references auth."user"(id) on delete cascade,
  role      text not null default 'member' check (role in ('trainer','member')),
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index org_members_user_idx on public.org_members (user_id);

create table public.org_consents (
  org_id                uuid not null references public.orgs(id) on delete cascade,
  user_id               text not null default auth.uid() references auth."user"(id) on delete cascade,
  share_progress        boolean not null default false,
  share_unclear_answers boolean not null default false,
  granted_at            timestamptz not null default now(),
  revoked_at            timestamptz,
  primary key (org_id, user_id)
);
create index org_consents_user_idx on public.org_consents (user_id);

create function private.my_org_ids() returns setof uuid
  language sql stable security definer set search_path = ''
  as $$ select org_id from public.org_members where user_id = (select auth.uid()) $$;
create function private.my_trainer_org_ids() returns setof uuid
  language sql stable security definer set search_path = ''
  as $$ select org_id from public.org_members where user_id = (select auth.uid()) and role = 'trainer' $$;
grant execute on function private.my_org_ids() to authenticated;
grant execute on function private.my_trainer_org_ids() to authenticated;

alter table public.orgs enable row level security;
create policy orgs_select_member on public.orgs for select to authenticated using (id in (select private.my_org_ids()));
grant select on public.orgs to authenticated;

alter table public.org_members enable row level security;
create policy om_select on public.org_members for select to authenticated
  using (user_id = (select auth.uid()) or org_id in (select private.my_trainer_org_ids()));
create policy om_delete_self on public.org_members for delete to authenticated using (user_id = (select auth.uid()) and role = 'member');
grant select, delete on public.org_members to authenticated;

alter table public.org_consents enable row level security;
create policy oc_select on public.org_consents for select to authenticated
  using (user_id = (select auth.uid()) or org_id in (select private.my_trainer_org_ids()));
create policy oc_insert_own on public.org_consents for insert to authenticated
  with check (user_id = (select auth.uid()) and org_id in (select private.my_org_ids()));
create policy oc_update_own on public.org_consents for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert (org_id, share_progress, share_unclear_answers), update (share_progress, share_unclear_answers, revoked_at, granted_at)
  on public.org_consents to authenticated;

create function public.join_org(p_code text) returns uuid
  language plpgsql security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_id uuid;
  begin
    if v_uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
    select id into v_id from public.orgs where join_code = upper(trim(p_code));
    if v_id is null then return null; end if;
    insert into public.org_members (org_id, user_id, role) values (v_id, v_uid, 'member') on conflict do nothing;
    return v_id;
  end $$;
revoke execute on function public.join_org(text) from public, anon;
grant execute on function public.join_org(text) to authenticated;

-- Active consent for (org, member) of a given kind; used by policies below.
create function private.consented(p_org uuid, p_user text, p_kind text) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (
    select 1 from public.org_consents c
    where c.org_id = p_org and c.user_id = p_user and c.revoked_at is null
      and ((p_kind = 'progress' and c.share_progress) or (p_kind = 'unclear' and c.share_unclear_answers))) $$;
grant execute on function private.consented(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- practice attempts
create table public.attempts (
  id               bigint generated always as identity primary key,
  owner_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  scenario_slug    text not null check (scenario_slug ~ '^[a-z0-9-]{2,60}$'),
  lang             text not null check (lang in ('ta','en')),
  mode             text not null check (mode in ('voice','tap','text')),
  transcript       text check (transcript is null or char_length(transcript) <= 1000),
  verdict          text not null check (verdict in ('good','nearly','try_again','unsure')),
  codes            text[] not null default '{}',
  confidence       real check (confidence between 0 and 1),
  abstained        boolean not null default false,
  grader           text not null check (grader in ('rules','nova','tap','rules+nova')),
  model_id         text,
  share_for_review boolean not null default false,
  created_at       timestamptz not null default now()
);
create index attempts_owner_idx on public.attempts (owner_id, created_at desc);
alter table public.attempts enable row level security;
create policy attempts_select_own on public.attempts for select to authenticated using (owner_id = (select auth.uid()));
create policy attempts_select_trainer on public.attempts for select to authenticated using (
  share_for_review and abstained and exists (
    select 1 from private.my_trainer_org_ids() t(org_id)
    where private.consented(t.org_id, attempts.owner_id, 'unclear')));
create policy attempts_insert_own on public.attempts for insert to authenticated with check (owner_id = (select auth.uid()));
create policy attempts_delete_own on public.attempts for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.attempts to authenticated;
grant insert (scenario_slug, lang, mode, transcript, verdict, codes, confidence, abstained, grader, model_id, share_for_review)
  on public.attempts to authenticated;

create table public.trainer_reviews (
  id          bigint generated always as identity primary key,
  attempt_id  bigint not null references public.attempts(id) on delete cascade,
  trainer_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  verdict     text not null check (verdict in ('good','nearly','try_again')),
  codes       text[] not null default '{}',
  note        text check (note is null or char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  unique (attempt_id, trainer_id)
);
create index trainer_reviews_trainer_idx on public.trainer_reviews (trainer_id);
alter table public.trainer_reviews enable row level security;
create policy tr_select on public.trainer_reviews for select to authenticated using (
  trainer_id = (select auth.uid())
  or exists (select 1 from public.attempts a where a.id = attempt_id and a.owner_id = (select auth.uid())));
-- A trainer may review only attempts they can see (RLS on attempts applies inside this check).
create policy tr_insert on public.trainer_reviews for insert to authenticated with check (
  trainer_id = (select auth.uid()) and exists (select 1 from public.attempts a where a.id = attempt_id));
grant select, insert (attempt_id, verdict, codes, note) on public.trainer_reviews to authenticated;

-- ---------------------------------------------------------------- spaced review
create table public.review_schedule (
  owner_id      text not null default auth.uid() references auth."user"(id) on delete cascade,
  scenario_slug text not null check (scenario_slug ~ '^[a-z0-9-]{2,60}$'),
  interval_days int not null default 1 check (interval_days between 1 and 60),
  due_at        timestamptz not null default now(),
  passes        int not null default 0,
  updated_at    timestamptz not null default now(),
  primary key (owner_id, scenario_slug)
);
alter table public.review_schedule enable row level security;
create policy rs_select on public.review_schedule for select to authenticated using (owner_id = (select auth.uid()));
create policy rs_insert on public.review_schedule for insert to authenticated with check (owner_id = (select auth.uid()));
create policy rs_update on public.review_schedule for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy rs_delete on public.review_schedule for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.review_schedule to authenticated;
grant insert (scenario_slug, interval_days, due_at, passes, updated_at), update (interval_days, due_at, passes, updated_at)
  on public.review_schedule to authenticated;

-- ---------------------------------------------------------------- assessments (before / after)
create table public.assessments (
  id               bigint generated always as identity primary key,
  owner_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind             text not null check (kind in ('pre','post')),
  knowledge_score  int not null check (knowledge_score between 0 and 6),
  confidence_score int not null check (confidence_score between 5 and 25),
  answers          jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now()
);
create index assessments_owner_idx on public.assessments (owner_id, created_at);
alter table public.assessments enable row level security;
create policy as_select on public.assessments for select to authenticated using (owner_id = (select auth.uid()));
create policy as_insert on public.assessments for insert to authenticated with check (owner_id = (select auth.uid()));
create policy as_delete on public.assessments for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.assessments to authenticated;
grant insert (kind, knowledge_score, confidence_score, answers) on public.assessments to authenticated;

-- ---------------------------------------------------------------- wellbeing (never shared)
create table public.wellbeing_checkins (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  who5_raw   int not null check (who5_raw between 0 and 25),
  created_at timestamptz not null default now()
);
create index wellbeing_owner_idx on public.wellbeing_checkins (owner_id, created_at desc);
alter table public.wellbeing_checkins enable row level security;
create policy wb_select on public.wellbeing_checkins for select to authenticated using (owner_id = (select auth.uid()));
create policy wb_insert on public.wellbeing_checkins for insert to authenticated with check (owner_id = (select auth.uid()));
create policy wb_delete on public.wellbeing_checkins for delete to authenticated using (owner_id = (select auth.uid()));
grant select, delete on public.wellbeing_checkins to authenticated;
grant insert (who5_raw) on public.wellbeing_checkins to authenticated;

-- ---------------------------------------------------------------- usage quotas (abuse and cost control)
create table private.usage_counters (
  user_id text not null,
  day     date not null default current_date,
  kind    text not null,
  n       int not null default 0,
  primary key (user_id, day, kind)
);
create function public.consume_quota(p_kind text, p_max int) returns boolean
  language plpgsql security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_n int;
  begin
    if v_uid is null then return false; end if;
    if p_kind not in ('grade','transcribe') or p_max < 1 or p_max > 500 then return false; end if;
    insert into private.usage_counters (user_id, day, kind, n) values (v_uid, current_date, p_kind, 1)
      on conflict (user_id, day, kind) do update set n = private.usage_counters.n + 1
      returning n into v_n;
    return v_n <= p_max;
  end $$;
revoke execute on function public.consume_quota(text, int) from public, anon;
grant execute on function public.consume_quota(text, int) to authenticated;

-- ---------------------------------------------------------------- NGO aggregate (no individual rows, n >= 3)
create function public.org_summary(p_org uuid) returns jsonb
  language plpgsql stable security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_members int; v_result jsonb;
  begin
    if not exists (select 1 from public.org_members where org_id = p_org and user_id = v_uid and role = 'trainer') then
      raise exception 'not a trainer of this group' using errcode = '42501';
    end if;
    select count(*) into v_members from public.org_members m
    where m.org_id = p_org and m.role = 'member'
      and exists (select 1 from public.org_consents c where c.org_id = p_org and c.user_id = m.user_id
                  and c.revoked_at is null and c.share_progress);
    if v_members < 3 then
      return jsonb_build_object('members', v_members, 'suppressed', true);
    end if;
    with consenting as (
      select m.user_id from public.org_members m
      where m.org_id = p_org and m.role = 'member'
        and exists (select 1 from public.org_consents c where c.org_id = p_org and c.user_id = m.user_id
                    and c.revoked_at is null and c.share_progress)),
    pre as (select distinct on (owner_id) owner_id, knowledge_score k, confidence_score c
            from public.assessments where kind = 'pre' and owner_id in (select user_id from consenting) order by owner_id, created_at),
    post as (select distinct on (owner_id) owner_id, knowledge_score k, confidence_score c
             from public.assessments where kind = 'post' and owner_id in (select user_id from consenting) order by owner_id, created_at desc),
    paired as (select pre.k pk, pre.c pc, post.k qk, post.c qc from pre join post using (owner_id)),
    att as (select * from public.attempts where owner_id in (select user_id from consenting))
    select jsonb_build_object(
      'members', v_members,
      'suppressed', false,
      'active_7d', (select count(distinct owner_id) from att where created_at > now() - interval '7 days'),
      'attempts', (select count(*) from att),
      'good_rate', (select round(avg((verdict = 'good')::int)::numeric, 2) from att where verdict <> 'unsure'),
      'paired_n', (select count(*) from paired),
      'knowledge_pre', (select round(avg(pk)::numeric, 2) from paired),
      'knowledge_post', (select round(avg(qk)::numeric, 2) from paired),
      'confidence_pre', (select round(avg(pc)::numeric, 2) from paired),
      'confidence_post', (select round(avg(qc)::numeric, 2) from paired),
      'weak_scenarios', coalesce((select jsonb_agg(jsonb_build_object('slug', scenario_slug, 'fails', fails, 'total', total) order by fails desc)
                         from (select scenario_slug, count(*) filter (where verdict = 'try_again') fails, count(*) total
                               from att group by scenario_slug having count(*) >= 3) w), '[]'::jsonb)
    ) into v_result;
    return v_result;
  end $$;
revoke execute on function public.org_summary(uuid) from public, anon;
grant execute on function public.org_summary(uuid) to authenticated;
