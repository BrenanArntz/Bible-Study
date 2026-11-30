create table if not exists public.push_subscriptions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    endpoint text not null unique,
    p256dh text not null,
    auth text not null,
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx
    on public.push_subscriptions (user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users read their own push subscriptions" on public.push_subscriptions;
create policy "Users read their own push subscriptions"
    on public.push_subscriptions for select to authenticated
    using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own push subscriptions" on public.push_subscriptions;
create policy "Users add their own push subscriptions"
    on public.push_subscriptions for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own push subscriptions" on public.push_subscriptions;
create policy "Users update their own push subscriptions"
    on public.push_subscriptions for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own push subscriptions" on public.push_subscriptions;
create policy "Users delete their own push subscriptions"
    on public.push_subscriptions for delete to authenticated
    using ((select auth.uid()) = user_id);

create or replace function public.set_push_subscription_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists push_subscriptions_updated_at on public.push_subscriptions;
create trigger push_subscriptions_updated_at
    before update on public.push_subscriptions
    for each row execute function public.set_push_subscription_updated_at();

-- Example scheduling (store project_url and service_role_key in Supabase Vault first):
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
-- select vault.create_secret('<service-role-key>', 'service_role_key');
--
-- select cron.schedule(
--     'send-reading-reminders',
--     '0 1,2 * * *',
--     $$
--     select net.http_post(
--         url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
--             || '/functions/v1/send-reading-reminders',
--         headers := jsonb_build_object(
--             'Content-Type', 'application/json',
--             'Authorization', 'Bearer ' ||
--                 (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
--         ),
--         body := '{}'::jsonb
--     );
--     $$
-- );
-- The 1:00 and 2:00 UTC runs cover the EDT/EST offset; the function only sends at 9 PM New York time.
