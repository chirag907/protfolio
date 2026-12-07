-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.

create table if not exists public.links (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null, url text not null, created_at timestamptz not null default now());
create table if not exists public.contacts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null, phone text, email text, note text,
  starred boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.notes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null, body text,
  pinned boolean not null default false, created_at timestamptz not null default now());

alter table public.links enable row level security;
alter table public.contacts enable row level security;
alter table public.notes enable row level security;

drop policy if exists "owner manages links" on public.links;
create policy "owner manages links" on public.links for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "owner manages contacts" on public.contacts;
create policy "owner manages contacts" on public.contacts for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "owner manages notes" on public.notes;
create policy "owner manages notes" on public.notes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into storage.buckets (id, name, public) values ('files', 'files', false) on conflict (id) do nothing;
drop policy if exists "owner reads files" on storage.objects;
create policy "owner reads files" on storage.objects for select to authenticated using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owner uploads files" on storage.objects;
create policy "owner uploads files" on storage.objects for insert to authenticated with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owner deletes files" on storage.objects;
create policy "owner deletes files" on storage.objects for delete to authenticated using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);


-- ===== Portfolio (public to read, editable only by you) =====
create table if not exists public.site_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.site_admins enable row level security;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.site_admins where user_id = auth.uid()) $$;

create table if not exists public.portfolio (
  id bigint generated always as identity primary key,
  kind text not null default 'project' check (kind in ('project','profile')),
  title text not null, summary text, url text, tags text, image text,
  sort_order int not null default 0, published boolean not null default true,
  created_at timestamptz not null default now());
alter table public.portfolio enable row level security;
drop policy if exists "public reads portfolio" on public.portfolio;
create policy "public reads portfolio" on public.portfolio for select to anon, authenticated using (published or public.is_admin());
drop policy if exists "admin edits portfolio" on public.portfolio;
create policy "admin edits portfolio" on public.portfolio for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('portfolio', 'portfolio', true) on conflict (id) do nothing;
drop policy if exists "admin uploads portfolio images" on storage.objects;
create policy "admin uploads portfolio images" on storage.objects for insert to authenticated with check (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "admin changes portfolio images" on storage.objects;
create policy "admin changes portfolio images" on storage.objects for update to authenticated using (bucket_id = 'portfolio' and public.is_admin());
drop policy if exists "admin deletes portfolio images" on storage.objects;
create policy "admin deletes portfolio images" on storage.objects for delete to authenticated using (bucket_id = 'portfolio' and public.is_admin());

-- Make YOUR account the owner. Create/sign in to your account on the site first, then run this line
-- (it is safe to run again; it does nothing if the account does not exist yet):
insert into public.site_admins (user_id) select id from auth.users where email = 'chiraglakhera3@gmail.com' on conflict do nothing;

-- ===== Version 3 additions (safe to run again) =====
alter table public.contacts add column if not exists deleted_at timestamptz;
alter table public.links add column if not exists deleted_at timestamptz;
alter table public.notes add column if not exists deleted_at timestamptz;

create table if not exists public.file_pins (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path text not null, primary key (user_id, path));
alter table public.file_pins enable row level security;
drop policy if exists "owner manages file pins" on public.file_pins;
create policy "owner manages file pins" on public.file_pins for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- let each person move their own files into / out of their recycle bin folder
drop policy if exists "owner moves files" on storage.objects;
create policy "owner moves files" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

-- editable website text (public read, owner write)
create table if not exists public.site_text (key text primary key, value text not null default '', updated_at timestamptz not null default now());
alter table public.site_text enable row level security;
drop policy if exists "public reads site text" on public.site_text;
create policy "public reads site text" on public.site_text for select to anon, authenticated using (true);
drop policy if exists "admin edits site text" on public.site_text;
create policy "admin edits site text" on public.site_text for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- public pinboard (public read, owner write)
create table if not exists public.pinboard (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('link','note','image','video','yt','file')),
  title text, body text, url text, media text,
  x numeric not null default 0, y numeric not null default 0, w numeric not null default 260, h numeric not null default 180, z int not null default 0,
  created_at timestamptz not null default now());
alter table public.pinboard enable row level security;
drop policy if exists "public reads pinboard" on public.pinboard;
create policy "public reads pinboard" on public.pinboard for select to anon, authenticated using (true);
drop policy if exists "admin edits pinboard" on public.pinboard;
create policy "admin edits pinboard" on public.pinboard for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('pinboard', 'pinboard', true) on conflict (id) do nothing;
drop policy if exists "admin adds pinboard media" on storage.objects;
create policy "admin adds pinboard media" on storage.objects for insert to authenticated with check (bucket_id = 'pinboard' and public.is_admin());
drop policy if exists "admin removes pinboard media" on storage.objects;
create policy "admin removes pinboard media" on storage.objects for delete to authenticated using (bucket_id = 'pinboard' and public.is_admin());

-- owner-only user list: names, emails and dates. Passwords are never stored or shown by this site.
create or replace function public.admin_list_users()
returns table (id uuid, email text, name text, created_at timestamptz, last_sign_in_at timestamptz)
language sql stable security definer set search_path = public, auth
as $$ select u.id, u.email::text, coalesce(u.raw_user_meta_data->>'display_name','')::text, u.created_at, u.last_sign_in_at
      from auth.users u where public.is_admin() order by u.created_at desc $$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- ===== Version 4: private board for every account =====
create table if not exists public.board_items (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('link','note','image','video','yt','file','contact')),
  title text, body text, url text, media text,
  x numeric not null default 0, y numeric not null default 0, w numeric not null default 260, h numeric not null default 180, z int not null default 0,
  created_at timestamptz not null default now());
alter table public.board_items enable row level security;
drop policy if exists "owner manages board items" on public.board_items;
create policy "owner manages board items" on public.board_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== Version 4: private board for every account (safe to run again) =====
create table if not exists public.my_board (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('link','note','image','video','yt','file')),
  title text, body text, url text, media text,
  x numeric not null default 0, y numeric not null default 0, w numeric not null default 260, h numeric not null default 180, z int not null default 0,
  created_at timestamptz not null default now());
alter table public.my_board enable row level security;
drop policy if exists "owner manages board" on public.my_board;
create policy "owner manages board" on public.my_board for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== Version 5: extra pages, backup and restore (safe to run again) =====
create table if not exists public.pages (
  id bigint generated always as identity primary key,
  slug text not null unique, title text not null, body text not null default '',
  published boolean not null default true, show_in_nav boolean not null default false,
  sort_order int not null default 0, created_at timestamptz not null default now());
alter table public.pages enable row level security;
drop policy if exists "public reads pages" on public.pages;
create policy "public reads pages" on public.pages for select to anon, authenticated using (published or public.is_admin());
drop policy if exists "admin edits pages" on public.pages;
create policy "admin edits pages" on public.pages for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Owner-only export of all site data (every account's rows, plus the user list used to re-link accounts by email).
create or replace function public.admin_export() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare r jsonb; tbl text; rws jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  r := jsonb_build_object('app','chirag-site','version',1,'exported_at',now(),
    'users',(select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'name',u.raw_user_meta_data->>'display_name')),'[]'::jsonb) from auth.users u));
  foreach tbl in array array['contacts','links','notes','file_pins','my_board','portfolio','pinboard','site_text','pages','tasks','logs','fin_groups','fin_members','fin_expenses','fin_splits'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(t)),''[]''::jsonb) from public.%I t', tbl) into rws;
    r := r || jsonb_build_object(tbl, rws);
  end loop;
  return r;
end $$;

-- Owner-only restore: merges a backup into the live data (same id = overwritten, nothing is deleted).
-- Rows that belong to accounts are re-linked to the account with the same email; rows whose account no longer exists are skipped.
create or replace function public.admin_restore(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare tbl text; cols text; sel text; joins text; wh text; sets text; pk text; ident boolean; n bigint; res jsonb := '{}'::jsonb; a record;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  create temp table _map (old_id uuid, new_id uuid) on commit drop;
  insert into _map select (x->>'id')::uuid, au.id
    from jsonb_array_elements(coalesce(p->'users','[]'::jsonb)) x join auth.users au on lower(au.email) = lower(x->>'email');
  foreach tbl in array array['contacts','links','notes','file_pins','my_board','portfolio','pinboard','site_text','pages','tasks','logs','fin_groups','fin_members','fin_expenses','fin_splits'] loop
    if p->tbl is null then continue; end if;
    cols := ''; sel := ''; joins := ''; wh := 'true'; ident := false;
    for a in select attname::text as nm, attidentity::text as idn from pg_attribute
              where attrelid = ('public.' || tbl)::regclass and attnum > 0 and not attisdropped and attgenerated = '' order by attnum loop
      cols := cols || case when cols = '' then '' else ',' end || quote_ident(a.nm);
      if a.nm in ('user_id','created_by') then
        sel := sel || case when sel = '' then '' else ',' end || 'm_' || a.nm || '.new_id';
        joins := joins || ' left join _map m_' || a.nm || ' on m_' || a.nm || '.old_id = r.' || quote_ident(a.nm);
        wh := wh || ' and (r.' || quote_ident(a.nm) || ' is null or m_' || a.nm || '.new_id is not null)';
      else
        sel := sel || case when sel = '' then '' else ',' end || 'r.' || quote_ident(a.nm);
      end if;
      if a.idn in ('a','d') then ident := true; end if;
      if a.nm = 'group_id' then wh := wh || ' and exists (select 1 from public.fin_groups g where g.id = r.group_id)';
      elsif a.nm = 'expense_id' then wh := wh || ' and exists (select 1 from public.fin_expenses e where e.id = r.expense_id)';
      elsif a.nm in ('member_id','paid_by') then wh := wh || ' and exists (select 1 from public.fin_members fm where fm.id = r.' || quote_ident(a.nm) || ')';
      elsif a.nm = 'log_id' then wh := wh || ' and (r.log_id is null or exists (select 1 from public.logs lg where lg.id = r.log_id))';
      end if;
    end loop;
    select string_agg(quote_ident(a2.attname), ',') into pk
      from pg_index i join pg_attribute a2 on a2.attrelid = i.indrelid and a2.attnum = any(i.indkey)
     where i.indrelid = ('public.' || tbl)::regclass and i.indisprimary;
    select string_agg(quote_ident(a2.attname) || '=excluded.' || quote_ident(a2.attname), ',') into sets
      from pg_attribute a2
     where a2.attrelid = ('public.' || tbl)::regclass and a2.attnum > 0 and not a2.attisdropped and a2.attgenerated = ''
       and a2.attname::text <> all (string_to_array(pk, ','));
    execute format('insert into public.%I (%s) %s select %s from jsonb_populate_recordset(null::public.%I, $1) r %s where %s on conflict (%s) %s',
      tbl, cols, case when ident then 'overriding system value' else '' end, sel, tbl, joins, wh, pk,
      case when sets is null then 'do nothing' else 'do update set ' || sets end) using p->tbl;
    get diagnostics n = row_count;
    res := res || jsonb_build_object(tbl, n);
    if ident then execute format('select setval(pg_get_serial_sequence(%L, ''id''), greatest((select coalesce(max(id),1) from public.%I),1))', 'public.' || tbl, tbl); end if;
  end loop;
  update public.file_pins f set path = m.new_id::text || substr(f.path, 37) from _map m where m.old_id <> m.new_id and f.path like m.old_id::text || '/%';
  update public.my_board b set media = m.new_id::text || substr(b.media, 37) from _map m where m.old_id <> m.new_id and b.media like m.old_id::text || '/%';
  res := res || jsonb_build_object('_map', coalesce((select jsonb_object_agg(old_id::text, new_id::text) from _map), '{}'::jsonb));
  return res;
end $$;
revoke all on function public.admin_export() from public, anon;
revoke all on function public.admin_restore(jsonb) from public, anon;
grant execute on function public.admin_export() to authenticated;
grant execute on function public.admin_restore(jsonb) to authenticated;


-- ===== Version 6: full backups include uploaded files (safe to run again) =====
-- The owner account can read, add and replace files in every bucket. This is what lets a backup copy every account's uploads.
drop policy if exists "admin reads all storage" on storage.objects;
create policy "admin reads all storage" on storage.objects for select to authenticated
  using (public.is_admin() and bucket_id in ('files','pinboard','portfolio'));
drop policy if exists "admin writes all storage" on storage.objects;
create policy "admin writes all storage" on storage.objects for insert to authenticated
  with check (public.is_admin() and bucket_id in ('files','pinboard','portfolio'));
drop policy if exists "admin replaces all storage" on storage.objects;
create policy "admin replaces all storage" on storage.objects for update to authenticated
  using (public.is_admin() and bucket_id in ('files','pinboard','portfolio'))
  with check (public.is_admin() and bucket_id in ('files','pinboard','portfolio'));


-- ===== Version 7: to-do list, timeline and task board (safe to run again) =====
create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'task' check (kind in ('task','shape')),
  title text not null default '', notes text, tags text[] not null default '{}',
  start_date date, due_date date, done boolean not null default false, done_at timestamptz,
  shape text not null default 'rect' check (shape in ('rect','ellipse','round')), color text,
  x numeric not null default 0, y numeric not null default 0, w numeric not null default 240, h numeric not null default 140, z int not null default 0,
  deleted_at timestamptz, created_at timestamptz not null default now());
alter table public.tasks enable row level security;
drop policy if exists "owner manages tasks" on public.tasks;
create policy "owner manages tasks" on public.tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());


-- ===== Version 8: logs with dated entries (safe to run again) =====
create table if not exists public.logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'entry' check (kind in ('log','entry')),
  log_id bigint references public.logs(id) on delete cascade,
  title text not null default '', body text, color text,
  entry_at timestamptz not null default now(),
  deleted_at timestamptz, created_at timestamptz not null default now());
alter table public.logs enable row level security;
drop policy if exists "owner manages logs" on public.logs;
create policy "owner manages logs" on public.logs for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and (log_id is null or exists (select 1 from public.logs p where p.id = log_id and p.user_id = auth.uid())));


-- ===== Version 9: money manager, shared between accounts with an invite code (safe to run again) =====
create table if not exists public.fin_groups (
  id bigint generated always as identity primary key,
  name text not null, code text not null unique, currency text not null default 'INR',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), deleted_at timestamptz);
create table if not exists public.fin_members (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.fin_groups(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null, created_at timestamptz not null default now(),
  unique (group_id, user_id));
create table if not exists public.fin_expenses (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.fin_groups(id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense','payment')),
  title text not null default '', category text, note text,
  amount numeric(12,2) not null check (amount > 0),
  paid_by bigint not null references public.fin_members(id),
  spent_on date not null default current_date,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now());
create table if not exists public.fin_splits (
  id bigint generated always as identity primary key,
  expense_id bigint not null references public.fin_expenses(id) on delete cascade,
  member_id bigint not null references public.fin_members(id),
  share numeric(12,2) not null check (share >= 0));

create or replace function public.fin_is_member(gid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.fin_members where group_id = gid and user_id = auth.uid()) $$;
revoke all on function public.fin_is_member(bigint) from public, anon;
grant execute on function public.fin_is_member(bigint) to authenticated;

alter table public.fin_groups enable row level security;
alter table public.fin_members enable row level security;
alter table public.fin_expenses enable row level security;
alter table public.fin_splits enable row level security;

drop policy if exists "members read groups" on public.fin_groups;
create policy "members read groups" on public.fin_groups for select to authenticated using (public.fin_is_member(id) or created_by = auth.uid());
drop policy if exists "creator edits groups" on public.fin_groups;
create policy "creator edits groups" on public.fin_groups for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

drop policy if exists "members read members" on public.fin_members;
create policy "members read members" on public.fin_members for select to authenticated using (public.fin_is_member(group_id));
drop policy if exists "members add guests" on public.fin_members;
create policy "members add guests" on public.fin_members for insert to authenticated with check (public.fin_is_member(group_id) and user_id is null);
drop policy if exists "members rename" on public.fin_members;
create policy "members rename" on public.fin_members for update to authenticated
  using (public.fin_is_member(group_id) and (user_id is null or user_id = auth.uid()))
  with check (public.fin_is_member(group_id) and (user_id is null or user_id = auth.uid()));
drop policy if exists "members remove guests" on public.fin_members;
create policy "members remove guests" on public.fin_members for delete to authenticated using (public.fin_is_member(group_id) and user_id is null);

drop policy if exists "members manage expenses" on public.fin_expenses;
create policy "members manage expenses" on public.fin_expenses for all to authenticated
  using (public.fin_is_member(group_id))
  with check (public.fin_is_member(group_id) and exists (select 1 from public.fin_members m where m.id = paid_by and m.group_id = fin_expenses.group_id));

drop policy if exists "members manage splits" on public.fin_splits;
create policy "members manage splits" on public.fin_splits for all to authenticated
  using (exists (select 1 from public.fin_expenses e where e.id = expense_id and public.fin_is_member(e.group_id)))
  with check (exists (select 1 from public.fin_expenses e join public.fin_members m on m.group_id = e.group_id
                       where e.id = expense_id and m.id = member_id and public.fin_is_member(e.group_id)));

create or replace function public.fin_create_group(gname text, cur text, myname text) returns bigint
language plpgsql security definer set search_path = public as $$
declare gid bigint; c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  loop
    c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    exit when not exists (select 1 from public.fin_groups where code = c);
  end loop;
  insert into public.fin_groups (name, code, currency, created_by) values (left(gname, 80), c, upper(left(cur, 3)), auth.uid()) returning id into gid;
  insert into public.fin_members (group_id, user_id, name) values (gid, auth.uid(), left(coalesce(nullif(trim(myname), ''), 'Me'), 60));
  return gid;
end $$;

create or replace function public.fin_peek(gcode text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', g.name,
    'guests', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name) order by m.id), '[]'::jsonb)
               from public.fin_members m where m.group_id = g.id and m.user_id is null))
  from public.fin_groups g where g.code = upper(trim(gcode)) and g.deleted_at is null and auth.uid() is not null $$;

create or replace function public.fin_join(gcode text, myname text, claim bigint default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare gid bigint;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select id into gid from public.fin_groups where code = upper(trim(gcode)) and deleted_at is null;
  if gid is null then raise exception 'That invite code was not found'; end if;
  if exists (select 1 from public.fin_members where group_id = gid and user_id = auth.uid()) then return gid; end if;
  if claim is not null then
    update public.fin_members set user_id = auth.uid() where id = claim and group_id = gid and user_id is null;
    if not found then raise exception 'That person was already claimed'; end if;
  else
    insert into public.fin_members (group_id, user_id, name) values (gid, auth.uid(), left(coalesce(nullif(trim(myname), ''), 'Me'), 60));
  end if;
  return gid;
end $$;
revoke all on function public.fin_create_group(text, text, text) from public, anon;
revoke all on function public.fin_peek(text) from public, anon;
revoke all on function public.fin_join(text, text, bigint) from public, anon;
grant execute on function public.fin_create_group(text, text, text) to authenticated;
grant execute on function public.fin_peek(text) to authenticated;
grant execute on function public.fin_join(text, text, bigint) to authenticated;
