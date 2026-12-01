-- PRIVATE_STARDEW_ITINERARY_V1: one current game-day snapshot, isolated from chat/diary ingestion.
begin;
create table public.phone_stardew_itineraries (
  link_id uuid primary key references public.phone_stardew_links(id) on delete cascade,
  credential_hash text not null,
  revision bigint not null,
  snapshot jsonb not null,
  received_at timestamptz not null default now()
);
alter table public.phone_stardew_itineraries enable row level security;
revoke all on public.phone_stardew_itineraries from public,anon,authenticated;

create function public.phone_stardew_itinerary_game_v1(
  p_link uuid,p_token text,p_session uuid,p_snapshot jsonb
) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare
  linked public.phone_stardew_links;
  prior public.phone_stardew_itineraries;
  item jsonb;
  incoming_revision bigint;
begin
  if length(coalesce(p_token,''))<>64 or p_session is null then raise exception 'invalid request'; end if;
  select * into linked from public.phone_stardew_links
    where id=p_link and device_hash<>'' and device_hash=public.phone_companion_hash(p_token) for update;
  if not found then raise exception 'unauthorized' using errcode='42501'; end if;
  if linked.session_id is distinct from p_session or coalesce(linked.lease_until<=now(),true)
    then raise exception 'stale session' using errcode='42501'; end if;
  if jsonb_typeof(p_snapshot) is distinct from 'object' or octet_length(p_snapshot::text)>1048576
    or p_snapshot - 'v' - 'batch' - 'id' - 'revision' - 'goldSpent' - 'omitted' - 'entries' <> '{}'::jsonb
    or p_snapshot->'v' is distinct from '1'::jsonb
    or jsonb_typeof(p_snapshot->'batch') is distinct from 'string'
    or coalesce(p_snapshot->>'batch','') !~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
    or jsonb_typeof(p_snapshot->'id') is distinct from 'string'
    or coalesce(p_snapshot->>'id','') !~ '^[a-f0-9]{64}$'
    or jsonb_typeof(p_snapshot->'revision') is distinct from 'number'
    or coalesce(p_snapshot->>'revision','') !~ '^[0-9]{1,16}$'
    or jsonb_typeof(p_snapshot->'goldSpent') is distinct from 'number'
    or coalesce(p_snapshot->>'goldSpent','') !~ '^[0-9]{1,16}$'
    or jsonb_typeof(p_snapshot->'omitted') is distinct from 'number'
    or coalesce(p_snapshot->>'omitted','') !~ '^[0-9]{1,16}$'
    or jsonb_typeof(p_snapshot->'entries') is distinct from 'array' then raise exception 'invalid itinerary'; end if;
  incoming_revision := (p_snapshot->>'revision')::bigint;
  if incoming_revision<1 or incoming_revision>9007199254740991
    or (p_snapshot->>'goldSpent')::bigint>9007199254740991
    or (p_snapshot->>'omitted')::bigint>9007199254740991
    or jsonb_array_length(p_snapshot->'entries')>4096 then raise exception 'invalid itinerary'; end if;
  for item in select value from jsonb_array_elements(p_snapshot->'entries') loop
    if jsonb_typeof(item) is distinct from 'object' or item - 'id' - 'kind' - 'text' <> '{}'::jsonb
      or jsonb_typeof(item->'id') is distinct from 'string' or coalesce(item->>'id','') !~ '^[a-f0-9]{64}$'
      or jsonb_typeof(item->'kind') is distinct from 'string'
      or coalesce(item->>'kind','') not in ('place','activity','talk','purchase_or_meal','review')
      or jsonb_typeof(item->'text') is distinct from 'string'
      or length(coalesce(item->>'text','')) not between 1 and 4096
      or length(btrim(item->>'text'))=0 then raise exception 'invalid itinerary entry'; end if;
  end loop;
  if (select count(*)<>count(distinct value->>'id') from jsonb_array_elements(p_snapshot->'entries'))
    then raise exception 'duplicate itinerary entry'; end if;
  select * into prior from public.phone_stardew_itineraries where link_id=p_link;
  if found and prior.credential_hash=linked.device_hash then
    if prior.snapshot->>'id'=p_snapshot->>'id' and (prior.snapshot - 'revision') is distinct from (p_snapshot - 'revision')
      then raise exception 'itinerary identity conflict'; end if;
    -- Older snapshots are processed as ignored and acknowledged, never retried forever or allowed to roll back.
    if incoming_revision<=prior.revision then return jsonb_build_object('accepted',p_snapshot->>'id'); end if;
  end if;
  insert into public.phone_stardew_itineraries(link_id,credential_hash,revision,snapshot)
    values(p_link,linked.device_hash,incoming_revision,p_snapshot)
    on conflict(link_id) do update set credential_hash=excluded.credential_hash,
      revision=excluded.revision,snapshot=excluded.snapshot,received_at=now();
  return jsonb_build_object('accepted',p_snapshot->>'id');
end $$;

create function public.phone_stardew_itinerary_owner_v1(
  p_target text,p_owner_secret text,p_account text,p_role text
) returns jsonb language plpgsql security definer set search_path=public as $$
declare linked public.phone_stardew_links; latest jsonb;
begin
  if not public.phone_companion_owner_ok(p_target,p_owner_secret) then raise exception 'unauthorized' using errcode='42501'; end if;
  if length(coalesce(p_account,'')) not between 1 and 128 or length(coalesce(p_role,'')) not between 1 and 128
    then raise exception 'invalid scope'; end if;
  select * into linked from public.phone_stardew_links
    where target=p_target and account_id=p_account and role_id=p_role and device_hash<>'';
  if not found then return jsonb_build_object('linked',false,'itineraryVersion',1); end if;
  select snapshot into latest from public.phone_stardew_itineraries
    where link_id=linked.id and credential_hash=linked.device_hash;
  return jsonb_build_object('linked',true,'link',linked.id,'leaseUntil',linked.lease_until,'itineraryVersion',1,'itinerary',latest);
end $$;

-- Add the optional snapshot to the existing owner receipt without changing its auth, packet, events or cursors.
do $patch$
declare body text := pg_get_functiondef('public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text)'::regprocedure);
  anchor text := $$return result || jsonb_build_object('audit',$$;
begin
  if position(anchor in body)=0 then raise exception 'Unrecognized Stardew receipt implementation'; end if;
  execute replace(body,anchor,$$return result || jsonb_build_object('itineraryVersion',1,'itinerary',
    (select snapshot from public.phone_stardew_itineraries where link_id=linked.id and credential_hash=linked.device_hash))
    || jsonb_build_object('audit',$$);
end $patch$;
revoke all on function public.phone_stardew_itinerary_game_v1(uuid,text,uuid,jsonb),
  public.phone_stardew_itinerary_owner_v1(text,text,text,text) from public,anon,authenticated;
grant execute on function public.phone_stardew_itinerary_game_v1(uuid,text,uuid,jsonb),
  public.phone_stardew_itinerary_owner_v1(text,text,text,text) to anon,authenticated,service_role;
commit;
