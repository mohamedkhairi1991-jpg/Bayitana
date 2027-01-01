-- الإشعارات الفورية لتطبيق الأندرويد: نميّز اشتراك التطبيق عن اشتراك المتصفح
alter table public.push_subs add column if not exists kind text not null default 'web' check (kind in ('web','native'));
-- التذكير اليومي ٩:٠٥ بدل ٩:٠٠: حتى الموبايل اللي طلّع تذكيره وحده ما يتكرر عليه
select cron.alter_job((select jobid from cron.job where jobname='bayitana-daily-reminders'), schedule := '5 6 * * *');
