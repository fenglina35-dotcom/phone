-- PRIVATE_STARDEW_SERVICE_ACL_V1: private projects grant function access through default privileges.
-- Keep the lease probe service-only even when anon/authenticated received explicit default grants.
revoke all on function public.phone_stardew_active(text,text) from public, anon, authenticated;
grant execute on function public.phone_stardew_active(text,text) to service_role;
