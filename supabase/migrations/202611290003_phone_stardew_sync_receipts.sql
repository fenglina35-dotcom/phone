-- PRIVATE_STARDEW_SYNC_RECEIPTS_V1: counts and read receipts; existing credentials and events remain intact.
alter table public.phone_stardew_links
  add column game_contact_at timestamptz,
  add column game_offered_revision bigint not null default -1,
  add column game_offered_at timestamptz,
  add column game_offered_memories integer not null default 0,
  add column game_offered_summaries integer not null default 0,
  add column game_ack_revision bigint not null default -1,
  add column game_ack_at timestamptz,
  add column game_ack_memories integer not null default 0,
  add column game_ack_summaries integer not null default 0;

-- Keep the already deployed v1 behavior intact behind narrow compatibility wrappers.
alter function public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text)
  rename to phone_stardew_owner_core_v1;
alter function public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint)
  rename to phone_stardew_game_core_v1;
revoke all on function public.phone_stardew_owner_core_v1(text,text,text,text,text,bigint,jsonb,text) from public,anon,authenticated;
revoke all on function public.phone_stardew_game_core_v1(uuid,text,text,uuid,integer,jsonb,jsonb,bigint) from public,anon,authenticated;

create function public.phone_stardew_owner(
  p_target text,p_owner_secret text,p_account text,p_role text,
  p_action text,p_after bigint default 0,p_packet jsonb default null,p_phone_zone text default null
) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  result jsonb;
  linked public.phone_stardew_links;
  totals jsonb;
begin
  result := public.phone_stardew_owner_core_v1(p_target,p_owner_secret,p_account,p_role,p_action,p_after,p_packet,p_phone_zone);
  if p_action in ('pair','revoke') then
    update public.phone_stardew_links set
      game_contact_at=null,game_offered_revision=-1,game_offered_at=null,
      game_offered_memories=0,game_offered_summaries=0,
      game_ack_revision=-1,game_ack_at=null,game_ack_memories=0,game_ack_summaries=0
    where target=p_target and account_id=p_account and role_id=p_role;
  end if;
  if result->>'linked' is distinct from 'true' then return result; end if;
  select * into linked from public.phone_stardew_links
    where target=p_target and account_id=p_account and role_id=p_role;
  select jsonb_build_object(
    'total',count(*),'dialogue',count(*) filter(where event->>'kind' in ('user','assistant')),
    'diary',count(*) filter(where event->>'kind'='diary'),'lastEventAt',max(received_at)
  ) into totals from public.phone_stardew_events where link_id=linked.id;
  return result || jsonb_build_object('audit',jsonb_build_object(
    'serverTime',now(),'packetRevision',linked.packet_revision,
    'availableMemories',jsonb_array_length(linked.packet->'wechatMemories'),
    'availableSummaries',jsonb_array_length(linked.packet->'cohabSummaries'),
    'gameContactAt',linked.game_contact_at,'events',totals,
    'offered',jsonb_build_object('revision',linked.game_offered_revision,'at',linked.game_offered_at,
      'memories',linked.game_offered_memories,'summaries',linked.game_offered_summaries),
    'acknowledged',jsonb_build_object('revision',linked.game_ack_revision,'at',linked.game_ack_at,
      'memories',linked.game_ack_memories,'summaries',linked.game_ack_summaries)
  ));
end $$;

create function public.phone_stardew_game(
  p_link uuid,p_token text,p_action text,p_session uuid,p_rounds integer default 12,
  p_events jsonb default '[]'::jsonb,p_status jsonb default null,p_packet_revision bigint default -1
) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  result jsonb;
  linked public.phone_stardew_links;
  offered boolean;
  acknowledged boolean;
begin
  result := public.phone_stardew_game_core_v1(p_link,p_token,p_action,p_session,p_rounds,p_events,p_status,p_packet_revision);
  select * into linked from public.phone_stardew_links where id=p_link for update;
  offered := p_action in ('start','sync') and jsonb_typeof(result->'packet')='object';
  acknowledged := p_action in ('start','sync') and p_packet_revision=linked.packet_revision
    and (linked.game_ack_revision<>p_packet_revision or linked.game_ack_at is null);
  update public.phone_stardew_links set
    game_contact_at=case when p_action<>'stop' or session_id=p_session then now() else game_contact_at end,
    game_offered_revision=case when offered then packet_revision else game_offered_revision end,
    game_offered_at=case when offered then now() else game_offered_at end,
    game_offered_memories=case when offered then jsonb_array_length(packet->'wechatMemories') else game_offered_memories end,
    game_offered_summaries=case when offered then jsonb_array_length(packet->'cohabSummaries') else game_offered_summaries end,
    game_ack_revision=case when acknowledged then p_packet_revision else game_ack_revision end,
    game_ack_at=case when acknowledged then now() else game_ack_at end,
    game_ack_memories=case when acknowledged then jsonb_array_length(packet->'wechatMemories') else game_ack_memories end,
    game_ack_summaries=case when acknowledged then jsonb_array_length(packet->'cohabSummaries') else game_ack_summaries end
  where id=p_link;
  return result;
end $$;
revoke all on function public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text) from public,anon,authenticated;
revoke all on function public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint) from public,anon,authenticated;
grant execute on function public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text) to anon,authenticated,service_role;
grant execute on function public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint) to anon,authenticated,service_role;
