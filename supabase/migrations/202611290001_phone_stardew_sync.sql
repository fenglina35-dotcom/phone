-- North Stardew is a role-scoped inbox and game lease. The game credential cannot read account storage.
create table if not exists public.phone_stardew_links (
  id uuid primary key default gen_random_uuid(),
  target text not null references public.phone_companion_links(target) on delete cascade,
  account_id text not null,
  role_id text not null,
  device_hash text not null,
  session_id uuid,
  lease_until timestamptz,
  phone_until timestamptz,
  context_rounds integer not null default 12 check (context_rounds between 0 and 30),
  packet jsonb not null default '{"wechatMemories":[],"cohabSummaries":[]}'::jsonb,
  packet_revision bigint not null default 0,
  phone_zone text,
  status jsonb not null default '{}'::jsonb,
  unique (target, account_id, role_id)
);
create table if not exists public.phone_stardew_events (
  seq bigint generated always as identity primary key,
  link_id uuid not null references public.phone_stardew_links(id) on delete cascade,
  event_id text not null,
  event jsonb not null,
  received_at timestamptz not null default now(),
  unique (link_id, event_id)
);
create index if not exists phone_stardew_events_link_seq on public.phone_stardew_events(link_id, seq);

alter table public.phone_stardew_links enable row level security;
alter table public.phone_stardew_events enable row level security;
revoke all on public.phone_stardew_links, public.phone_stardew_events from public, anon, authenticated;

create or replace function public.phone_stardew_owner(
  p_target text, p_owner_secret text, p_account text, p_role text,
  p_action text, p_after bigint default 0, p_packet jsonb default null, p_phone_zone text default null
) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  linked public.phone_stardew_links;
  issued text;
  events jsonb;
  latest bigint := greatest(0, coalesce(p_after, 0));
begin
  if length(coalesce(p_account,'')) not between 1 and 128 or length(coalesce(p_role,'')) not between 1 and 128
     or p_action is null or p_action not in ('pair','sync','leave','revoke') then
    raise exception 'invalid scope';
  end if;
  if p_action='pair' and p_target ~ '^yb_[a-z0-9]{20,96}$' and p_owner_secret ~ '^[a-f0-9]{64}$' then
    insert into public.phone_companion_links(target,owner_secret_hash)
      values (p_target,public.phone_companion_hash(p_owner_secret)) on conflict(target) do nothing;
  end if;
  if not public.phone_companion_owner_ok(p_target,p_owner_secret) then
    raise exception 'unauthorized' using errcode='42501';
  end if;
  if p_action='pair' then
    issued := encode(gen_random_bytes(32),'hex');
    insert into public.phone_stardew_links(target,account_id,role_id,device_hash)
      values(p_target,p_account,p_role,public.phone_companion_hash(issued))
    on conflict(target,account_id,role_id) do update
      set device_hash=excluded.device_hash, session_id=null, lease_until=null, status='{}'::jsonb;
  end if;
  select * into linked from public.phone_stardew_links
    where target=p_target and account_id=p_account and role_id=p_role for update;
  if not found then return jsonb_build_object('linked',false); end if;
  if p_action='revoke' then
    update public.phone_stardew_links
      set device_hash='', session_id=null, lease_until=null, phone_until=null, phone_zone=null,
          packet='{"wechatMemories":[],"cohabSummaries":[]}'::jsonb, packet_revision=packet_revision+1,
          status='{}'::jsonb
      where id=linked.id;
    return jsonb_build_object('linked',false);
  end if;
  if linked.device_hash='' then return jsonb_build_object('linked',false); end if;
  -- New pairing starts after retained history; it must not resurrect intentionally deleted local messages.
  if p_action='pair' then select coalesce(max(seq),0) into latest from public.phone_stardew_events where link_id=linked.id; end if;
  if p_packet is not null and (jsonb_typeof(p_packet)<>'object' or octet_length(p_packet::text)>524288
      or p_packet - 'wechatMemories' - 'cohabSummaries' <> '{}'::jsonb
      or jsonb_typeof(p_packet->'wechatMemories') is distinct from 'array'
      or jsonb_typeof(p_packet->'cohabSummaries') is distinct from 'array') then raise exception 'invalid packet'; end if;
  if p_packet is not null and (jsonb_array_length(p_packet->'wechatMemories')>80
      or jsonb_array_length(p_packet->'cohabSummaries')>24
      or exists (select 1 from jsonb_array_elements(p_packet->'wechatMemories') as entry(value)
        where jsonb_typeof(value)<>'string' or length(value #>> '{}') not between 1 and 1000)
      or exists (select 1 from jsonb_array_elements(p_packet->'cohabSummaries') as entry(value)
        where jsonb_typeof(value)<>'string' or length(value #>> '{}') not between 1 and 3000)) then
    raise exception 'invalid memory entry';
  end if;
  update public.phone_stardew_links set
    phone_until=case when p_action='leave' then null else now()+ interval '42 seconds' end,
    phone_zone=case when p_phone_zone is not null and length(p_phone_zone)<=80
      and exists (select 1 from pg_timezone_names where name=p_phone_zone) then p_phone_zone else phone_zone end,
    packet_revision=case when p_packet is distinct from packet and p_packet is not null then packet_revision+1 else packet_revision end,
    packet=coalesce(p_packet,packet) where id=linked.id returning * into linked;
  select coalesce(jsonb_agg(jsonb_build_object('seq',seq,'event',event,'receivedAt',received_at) order by seq),'[]'::jsonb),
      coalesce(max(seq),latest) into events,latest
    from (select seq,event,received_at from public.phone_stardew_events
          where link_id=linked.id and seq>latest order by seq limit 50) recent;
  return jsonb_build_object('linked',true,'link',linked.id,'token',issued,'events',events,'cursor',latest,
    'rounds',linked.context_rounds,'leaseUntil',linked.lease_until,'status',linked.status);
end $$;

create or replace function public.phone_stardew_game(
  p_link uuid, p_token text, p_action text, p_session uuid,
  p_rounds integer default 12, p_events jsonb default '[]'::jsonb, p_status jsonb default null, p_packet_revision bigint default -1
) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  linked public.phone_stardew_links;
  item jsonb;
  accepted jsonb := '[]'::jsonb;
begin
  if length(coalesce(p_token,''))<>64 or p_session is null or p_action is null
    or p_action not in ('start','sync','stop','drain') then
    raise exception 'invalid request';
  end if;
  select * into linked from public.phone_stardew_links where id=p_link and device_hash=public.phone_companion_hash(p_token) for update;
  if not found then raise exception 'unauthorized' using errcode='42501'; end if;
  if p_action='start' and coalesce(linked.lease_until>now(),false) and linked.session_id is distinct from p_session then
    raise exception 'another game is already connected';
  end if;
  if p_action='sync' and linked.session_id is distinct from p_session then raise exception 'stale session'; end if;
  if p_action='stop' and linked.session_id is distinct from p_session then
    return jsonb_build_object('accepted',accepted);
  end if;
  if jsonb_typeof(p_events) is distinct from 'array' or jsonb_array_length(p_events)>50
    or octet_length(p_events::text)>524288 then raise exception 'invalid events'; end if;
  if p_status is not null and (jsonb_typeof(p_status)<>'object' or octet_length(p_status::text)>1024)
     then raise exception 'invalid status'; end if;
  for item in select value from jsonb_array_elements(p_events) loop
    if jsonb_typeof(item) is distinct from 'object'
      or coalesce(item->>'id','') !~ '^[a-zA-Z0-9_-]{16,100}$'
      or coalesce(item->>'kind','') not in ('user','assistant','diary')
      or length(coalesce(item->>'text','')) not between 1 and 20000
      or length(coalesce(item->>'gameDate',''))>80
      or coalesce(item->>'time','') !~ '^[0-9]{13}$' then raise exception 'invalid event'; end if;
    insert into public.phone_stardew_events(link_id,event_id,event) values(p_link,item->>'id',
      jsonb_build_object('id',item->>'id','kind',item->>'kind','text',item->>'text','gameDate',item->>'gameDate','time',item->>'time'))
      on conflict(link_id,event_id) do nothing;
    accepted := accepted || jsonb_build_array(item->>'id');
  end loop;

  if p_action in ('start','sync','stop') then
    update public.phone_stardew_links set
      session_id=p_session,
      lease_until=case when p_action='stop' then null else now()+interval '65 seconds' end,
      context_rounds=least(30,greatest(0,coalesce(p_rounds,12))),
      status=case when p_action='stop' or coalesce(phone_until<=now(),true) then '{}'::jsonb
        else coalesce(p_status,status) end
    where id=p_link returning * into linked;
  end if;
  return jsonb_build_object('accepted',accepted,'phoneOpen',coalesce(linked.phone_until>now(),false),
    'phoneClock',case when linked.phone_until>now() and linked.phone_zone is not null then
      to_char(now() at time zone linked.phone_zone,'YYYY-MM-DD HH24:MI') end,
    'leaseUntil',linked.lease_until,'packetRevision',linked.packet_revision,
    'packet',case when p_action in ('start','sync') and linked.packet_revision is distinct from p_packet_revision then linked.packet else null end);
end $$;
revoke all on function public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text) from public;
revoke all on function public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint) from public;
grant execute on function public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text) to anon,authenticated;
grant execute on function public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint) to anon,authenticated;


create or replace function public.phone_stardew_active(p_target text,p_role text)
returns boolean language sql stable security definer set search_path=public as $$
  select exists (select 1 from public.phone_stardew_links
    where target=p_target and role_id=p_role and lease_until>now() and device_hash<>'');
$$;
revoke all on function public.phone_stardew_active(text,text) from public;
grant execute on function public.phone_stardew_active(text,text) to service_role;
