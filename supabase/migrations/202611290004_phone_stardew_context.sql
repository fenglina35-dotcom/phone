-- PRIVATE_STARDEW_CONTEXT_LIMITS_V1: supplied f9e515f overlay, private ledger 004 (002 is already the ACL migration).
begin;

create or replace function public.phone_stardew_context_limits(prior jsonb, incoming jsonb)
returns jsonb language sql immutable set search_path=pg_catalog as $$
  -- Invalid incoming settings must not re-enable a channel explicitly disabled by the game.
  select coalesce(jsonb_object_agg(field, value) filter(where value is not null), '{}'::jsonb)
  from (
    select field, case
      when jsonb_typeof(incoming->field)='number' and incoming->>field ~ '^(10|[0-9])$' then incoming->field
      when jsonb_typeof(prior->field)='number' and prior->>field ~ '^(10|[0-9])$' then prior->field
      else null end as value
    from unnest(array['wechatContextRounds','cohabContextRounds']) as names(field)
  ) valid;
$$;

create or replace function public.phone_stardew_limit_packet(input jsonb, limits jsonb)
returns jsonb language plpgsql immutable set search_path=pg_catalog as $$
declare
  slot text;
  field text;
  latest text;
  cap integer;
  result jsonb := input;
begin
  for slot,field,latest in select * from (values
      ('wechatTurns','wechatContextRounds','wechatLastUserAt'),
      ('cohabTurns','cohabContextRounds','cohabLastUserAt')) as slots(a,b,c)
  loop
    cap := coalesce((limits->>field)::integer,10);
    if result ? slot then
      result := jsonb_set(result, array[slot], (
        select coalesce(jsonb_agg(value order by ord),'[]'::jsonb)
        from jsonb_array_elements(result->slot) with ordinality as entries(value,ord)
        where ord > jsonb_array_length(result->slot)-cap));
    end if;
    if cap=0 then result := result - latest; end if;
  end loop;
  return result;
end;
$$;

create or replace function public.phone_stardew_validate_turns(input jsonb)
returns boolean language plpgsql immutable set search_path=pg_catalog as $$
declare
  name text;
  row jsonb;
  stamp text;
begin
  foreach name in array array['wechatTurns','cohabTurns'] loop
    if not (input ? name) then continue; end if;
    if jsonb_typeof(input->name) is distinct from 'array' then return false; end if;
    if jsonb_array_length(input->name)>10 then return false; end if;
    for row in select value from jsonb_array_elements(input->name) loop
      if jsonb_typeof(row) is distinct from 'object'
        or row - 'id' - 'at' - 'user' - 'assistant' - 'userAt' - 'assistantAt' <> '{}'::jsonb
        or jsonb_typeof(row->'id') is distinct from 'string'
        or length(coalesce(row->>'id','')) not between 1 and 128
        or jsonb_typeof(row->'user') is distinct from 'string'
        or length(coalesce(row->>'user','')) not between 1 and 4000
        or jsonb_typeof(row->'assistant') is distinct from 'string'
        or length(coalesce(row->>'assistant','')) not between 1 and 4000 then return false; end if;
      foreach stamp in array array['at','userAt','assistantAt'] loop
        if jsonb_typeof(row->stamp) is distinct from 'number'
          or coalesce(row->>stamp,'') !~ '^[0-9]{12,13}$' then return false; end if;
      end loop;
      if (row->>'assistantAt')::bigint < (row->>'userAt')::bigint then return false; end if;
    end loop;
  end loop;
  foreach name in array array['wechatLastUserAt','cohabLastUserAt'] loop
    if input ? name and (jsonb_typeof(input->name) is distinct from 'number'
      or coalesce(input->>name,'') !~ '^[0-9]{12,13}$') then return false; end if;
  end loop;
  return true;
end;
$$;

revoke all on function public.phone_stardew_context_limits(jsonb,jsonb),
  public.phone_stardew_limit_packet(jsonb,jsonb), public.phone_stardew_validate_turns(jsonb)
  from public, anon, authenticated;

-- Patch only the documented seams to retain the installed pairing/auth and event implementation.
do $migration$
declare
  owner_sql text := replace(pg_get_functiondef(coalesce(
    to_regprocedure('public.phone_stardew_owner_core_v1(text,text,text,text,text,bigint,jsonb,text)'),
    'public.phone_stardew_owner(text,text,text,text,text,bigint,jsonb,text)'::regprocedure)),chr(13),'');
  game_sql text := replace(pg_get_functiondef(coalesce(
    to_regprocedure('public.phone_stardew_game_core_v1(uuid,text,text,uuid,integer,jsonb,jsonb,bigint)'),
    'public.phone_stardew_game(uuid,text,text,uuid,integer,jsonb,jsonb,bigint)'::regprocedure)),chr(13),'');
  anchor text;
begin
  if position('stardewContextVersion' in owner_sql)=0 then
    anchor := $$p_packet - 'wechatMemories' - 'cohabSummaries' <> '{}'::jsonb$$;
    if position(anchor in owner_sql)=0 then raise exception 'Unrecognized Stardew owner packet validation'; end if;
    owner_sql := replace(owner_sql,anchor,
      $$p_packet - 'wechatMemories' - 'cohabSummaries' - 'wechatTurns' - 'cohabTurns'
         - 'wechatLastUserAt' - 'cohabLastUserAt' <> '{}'::jsonb
         or not public.phone_stardew_validate_turns(p_packet)$$);
    anchor := '  update public.phone_stardew_links set
    phone_until=';
    anchor := replace(anchor,chr(13),'');
    if position(anchor in owner_sql)=0 then raise exception 'Unrecognized Stardew owner update'; end if;
    owner_sql := replace(owner_sql,anchor,
      $$  if p_packet is not null then
    p_packet := public.phone_stardew_limit_packet(p_packet, public.phone_stardew_context_limits(linked.status,null));
  end if;
  update public.phone_stardew_links set
    phone_until=$$);
    anchor := $$'rounds',linked.context_rounds,'leaseUntil'$$;
    if position(anchor in owner_sql)=0 then raise exception 'Unrecognized Stardew owner result'; end if;
    execute replace(owner_sql,anchor,$$'stardewContextVersion',1,'rounds',linked.context_rounds,'leaseUntil'$$);
  end if;

  if position('phone_stardew_context_limits' in game_sql)=0 then
    anchor := $$status=case when p_action='stop' or coalesce(phone_until<=now(),true) then '{}'::jsonb
        else coalesce(p_status,status) end$$;
    anchor := replace(anchor,chr(13),'');
    if position(anchor in game_sql)=0 then raise exception 'Unrecognized Stardew game status'; end if;
    execute replace(game_sql,anchor,$$status=public.phone_stardew_context_limits(status,p_status) ||
        case when p_action='stop' or coalesce(phone_until<=now(),true) then '{}'::jsonb
             else coalesce(p_status,status) - 'wechatContextRounds' - 'cohabContextRounds' end,
      packet_revision=case when packet is distinct from
        public.phone_stardew_limit_packet(packet,public.phone_stardew_context_limits(status,p_status))
        then packet_revision+1 else packet_revision end,
      packet=public.phone_stardew_limit_packet(packet,public.phone_stardew_context_limits(status,p_status))$$);
  end if;
end;
$migration$;

commit;
