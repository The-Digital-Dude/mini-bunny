-- Scheduled jobs for Mini Bunny, run by Supabase (pg_cron + pg_net).
-- Run once in Supabase Dashboard > SQL Editor, after the site is deployed.
-- Before running: replace PASTE_CRON_SECRET with the CRON_SECRET set on the website.
-- These jobs send real emails/SMS to customers once their switches and keys are set.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('PASTE_CRON_SECRET', 'cron_secret');

-- every hour
select cron.schedule('abandoned-cart', '0 * * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/abandoned-cart',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- 8:00 AM Dhaka
select cron.schedule('daily-summary', '0 2 * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/daily-summary',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- 10:00 AM Dhaka
select cron.schedule('post-purchase-email', '0 4 * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/post-purchase-email',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- 7:00 AM Dhaka: create orders for due subscriptions
select cron.schedule('subscriptions', '0 1 * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/subscriptions',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- Every 10 minutes: collect admin alerts and email the important ones
select cron.schedule('admin-alerts', '*/10 * * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/admin-alerts',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- Check:  select jobname, schedule, active from cron.job;
--         select status_code, content, created from net._http_response order by created desc limit 10;
-- Remove: select cron.unschedule('abandoned-cart');

-- 11:00 AM Dhaka: reorder reminder emails (sends nothing until switched on in admin)
select cron.schedule('reorder-reminder', '0 5 * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/reorder-reminder',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);

-- Hourly: copy Carrybee parcel statuses onto orders, without messaging customers
select cron.schedule('carrybee-status', '20 * * * *', $$
  select net.http_get(
    url := 'https://www.minibunnybd.com/api/cron/carrybee-status',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    timeout_milliseconds := 60000
  );
$$);
