\set QUIET 1
insert into public.site_admins(email) values ('owner@qu.edu.qa');
create or replace function pg_temp.t(name text, q text, expect text) returns text language plpgsql as $$
declare r text; begin
  begin execute q into r; r := 'OK:' || coalesce(r,'null'); exception when others then r := 'ERR:' || sqlerrm; end;
  return case when r like expect then 'PASS ' else 'FAIL ' end || name || '  -> ' || left(r,70);
end $$;
grant execute on function pg_temp.t(text,text,text) to anon, authenticated;
-- ANON
set role anon; select set_config('request.jwt.claims','',false);
select pg_temp.t('anon reads published', 'select (content->''owner''->>''name'') from public.site_published', 'OK:Lamis Quisar');
select pg_temp.t('anon cannot read draft', 'select count(*)::text from public.site_draft', 'ERR:permission denied%');
select pg_temp.t('anon cannot read revisions', 'select count(*)::text from public.site_revisions', 'ERR:permission denied%');
select pg_temp.t('anon cannot read admins', 'select count(*)::text from public.site_admins', 'ERR:permission denied%');
select pg_temp.t('anon cannot update published', 'update public.site_published set content=content returning id', 'ERR:permission denied%');
select pg_temp.t('anon cannot call save_draft', 'select public.save_draft(''{}''::jsonb,null)::text', 'ERR:permission denied%');
select pg_temp.t('anon cannot publish', 'select public.publish_site()::text', 'ERR:permission denied%');
select pg_temp.t('anon cannot upload', 'insert into storage.objects(bucket_id,name) values (''site-files'',''x.png'') returning name', 'ERR:new row violates%');
reset role;
-- SIGNED-IN, NOT ON ALLOWLIST
set role authenticated; select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","email":"stranger@gmail.com","role":"authenticated"}',false);
select pg_temp.t('stranger sees no draft rows', 'select count(*)::text from public.site_draft', 'OK:0');
select pg_temp.t('stranger cannot save', 'select public.save_draft((select content from public.site_published),null)::text', 'ERR:forbidden');
select pg_temp.t('stranger cannot publish', 'select public.publish_site()::text', 'ERR:forbidden');
select pg_temp.t('stranger cannot upload', 'insert into storage.objects(bucket_id,name) values (''site-files'',''x.png'') returning name', 'ERR:new row violates%');
select pg_temp.t('stranger cannot add self to admins', 'insert into public.site_admins values (''stranger@gmail.com'') returning email', 'ERR:permission denied%');
select pg_temp.t('stranger sees no admin list', 'select count(*)::text from public.site_admins', 'OK:0');
-- ANONYMOUS SIGN-IN CLAIMING ADMIN EMAIL
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","email":"owner@qu.edu.qa","is_anonymous":true}',false);
select pg_temp.t('anonymous session rejected', 'select public.publish_site()::text', 'ERR:forbidden');
-- ADMIN
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","email":"OWNER@qu.edu.qa","role":"authenticated"}',false);
select pg_temp.t('admin reads draft', 'select count(*)::text from public.site_draft', 'OK:1');
select pg_temp.t('admin saves draft', 'select public.save_draft(jsonb_set(content,''{owner,headline}'',''"Edited"''), updated_at, ''test'')::text from public.site_draft', 'OK:2%');
select pg_temp.t('stale save rejected', 'select public.save_draft(content, ''2000-01-01''::timestamptz)::text from public.site_draft', 'ERR:stale_write');
select pg_temp.t('http link rejected', 'select public.save_draft(jsonb_set(content,''{courses,0,documents,0,url}'',''"http://evil.example"''), null)::text from public.site_draft', 'ERR:invalid_content');
select pg_temp.t('broken shape rejected', 'select public.save_draft(''{"version":1}''::jsonb, null)::text', 'ERR:invalid_content');
select pg_temp.t('public copy unchanged before publish', 'select content->''owner''->>''headline'' from public.site_published', 'OK:BBA%');
select pg_temp.t('admin publishes', 'select public.publish_site()::text', 'OK:2%');
select pg_temp.t('public copy updated', 'select content->''owner''->>''headline'' from public.site_published', 'OK:Edited');
select pg_temp.t('history kept', 'select count(*)::text from public.site_revisions', 'OK:1');
select pg_temp.t('restore works', 'select public.restore_revision((select max(id) from public.site_revisions))::text', 'OK:2%');
select pg_temp.t('restored draft', 'select content->''owner''->>''headline'' from public.site_draft', 'OK:BBA%');
select pg_temp.t('admin uploads', 'insert into storage.objects(bucket_id,name) values (''site-files'',''x.png'') returning name', 'OK:x.png');
select pg_temp.t('admin cannot write other bucket', 'insert into storage.objects(bucket_id,name) values (''other'',''x.png'') returning name', 'ERR:new row violates%');
select pg_temp.t('admin cannot edit table directly', 'update public.site_draft set content=content returning id', 'ERR:permission denied%');
reset role;
