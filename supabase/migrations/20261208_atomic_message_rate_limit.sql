create or replace function public.consume_message_rate_limit(p_conversation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  conversation_row public.conversations%rowtype;
  v_now timestamptz;
  hour_count integer;
  day_count integer;
  month_count integer;
begin
  select * into conversation_row
  from public.conversations
  where id = p_conversation_id
  for update;

  if not found then
    return jsonb_build_object('allowed', false, 'limit_type', 'missing');
  end if;

  v_now := clock_timestamp();
  hour_count := case
    when conversation_row.hour_reset_at is null
      or conversation_row.hour_reset_at <= v_now - interval '1 hour' then 0
    else coalesce(conversation_row.msg_count_hour, 0)
  end;
  day_count := case
    when conversation_row.day_reset_at is null
      or conversation_row.day_reset_at <= v_now - interval '24 hours' then 0
    else coalesce(conversation_row.msg_count_day, 0)
  end;
  month_count := case
    when conversation_row.month_reset_at is null
      or conversation_row.month_reset_at <= v_now - interval '30 days' then 0
    else coalesce(conversation_row.msg_count_month, 0)
  end;

  if hour_count >= 30 then
    return jsonb_build_object('allowed', false, 'limit_type', 'hour');
  elsif day_count >= 100 then
    return jsonb_build_object('allowed', false, 'limit_type', 'day');
  elsif month_count >= 1000 then
    return jsonb_build_object('allowed', false, 'limit_type', 'month');
  end if;

  update public.conversations
  set msg_count_hour = hour_count + 1,
      msg_count_day = day_count + 1,
      msg_count_month = month_count + 1,
      hour_reset_at = case when hour_count = 0 then v_now else conversation_row.hour_reset_at end,
      day_reset_at = case when day_count = 0 then v_now else conversation_row.day_reset_at end,
      month_reset_at = case when month_count = 0 then v_now else conversation_row.month_reset_at end
  where id = p_conversation_id;

  return jsonb_build_object('allowed', true);
end;
$$;

revoke all on function public.consume_message_rate_limit(uuid) from public, anon, authenticated;
grant execute on function public.consume_message_rate_limit(uuid) to service_role;
