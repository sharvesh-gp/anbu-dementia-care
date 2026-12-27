create or replace function public.consume_quota(p_kind text, p_max int) returns boolean
  language plpgsql security definer set search_path = ''
  as $$
  declare v_uid text := (select auth.uid()); v_n int;
  begin
    if v_uid is null then return false; end if;
    if p_kind not in ('grade','transcribe','ask') or p_max < 1 or p_max > 500 then return false; end if;
    insert into private.usage_counters (user_id, day, kind, n) values (v_uid, current_date, p_kind, 1)
      on conflict (user_id, day, kind) do update set n = private.usage_counters.n + 1
      returning n into v_n;
    return v_n <= p_max;
  end $$;
revoke execute on function public.consume_quota(text, int) from public, anon;
grant execute on function public.consume_quota(text, int) to authenticated;
