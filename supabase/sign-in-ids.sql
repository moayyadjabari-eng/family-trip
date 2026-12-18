-- Sign in by picking your name and typing your 9-digit ID (90026 + 4 digits).
-- Safe to run more than once. Anyone without an ID gets a new random one.
-- The last line lists every account with its ID.

alter table public.members add column if not exists login_id text;
create unique index if not exists members_login_id_key on public.members(login_id);

create table if not exists public.login_fails (
  member_id uuid not null references public.members(id) on delete cascade,
  at timestamptz not null default now()
);
alter table public.login_fails enable row level security;
revoke all on public.login_fails from anon, authenticated;

create or replace function public._new_login_id()
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  loop
    c := '90026' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    exit when not exists (select 1 from members where login_id = c);
  end loop;
  return c;
end $$;
revoke all on function public._new_login_id() from public, anon, authenticated;

update public.members set login_id = public._new_login_id() where login_id is null;

-- New accounts made in the app get an ID straight away.
create or replace function public._members_login_id()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.login_id is null then new.login_id := public._new_login_id(); end if;
  return new;
end $$;
drop trigger if exists members_login_id on public.members;
create trigger members_login_id before insert on public.members
  for each row execute function public._members_login_id();

-- Names for the sign-in screen (no IDs, no usernames).
create or replace function public.roster()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'household', household, 'photo', avatar is not null) order by name), '[]'::jsonb)
  from members;
$$;

-- A person's profile photo for the sign-in screen.
create or replace function public.roster_photo(p_member uuid)
returns text language sql security definer set search_path = public as $$
  select p.data from members m join photos p on p.id = m.avatar and p.kind = 'avatar' where m.id = p_member;
$$;

-- Sign in with the person's ID. 8 wrong tries in 15 minutes locks that account for a while.
create or replace function public.id_login(p_member uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare m public.members; v_token text;
begin
  select * into m from members where id = p_member;
  if m.id is null then return jsonb_build_object('error', 'bad_id'); end if;
  if (select count(*) from login_fails where member_id = m.id and at > now() - interval '15 minutes') >= 8 then
    return jsonb_build_object('error', 'too_many_tries');
  end if;
  if m.login_id is null or m.login_id <> regexp_replace(coalesce(p_code, ''), '\D', '', 'g') then
    insert into login_fails(member_id) values (m.id);
    perform pg_sleep(0.5);
    return jsonb_build_object('error', 'bad_id');
  end if;
  delete from login_fails where member_id = m.id;
  v_token := encode(gen_random_bytes(32), 'hex');
  insert into sessions(token, member_id) values (v_token, m.id);
  return jsonb_build_object('token', v_token);
end $$;

-- Organizers: see everyone's ID, or give someone a new one.
create or replace function public.login_ids(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me public.members;
begin
  select m.* into me from sessions s join members m on m.id = s.member_id
    where s.token = p_token and s.last_seen > now() - interval '90 days';
  if me.id is null then raise exception 'not_logged_in'; end if;
  if me.role <> 'admin' then return jsonb_build_object(me.id::text, me.login_id); end if;
  return coalesce((select jsonb_object_agg(id::text, login_id) from members), '{}'::jsonb);
end $$;

create or replace function public.set_login_id(p_token text, p_member uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me public.members; c text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
begin
  select m.* into me from sessions s join members m on m.id = s.member_id
    where s.token = p_token and s.last_seen > now() - interval '90 days';
  if me.id is null then raise exception 'not_logged_in'; end if;
  if me.role <> 'admin' then raise exception 'admin_only'; end if;
  if c = '' then c := public._new_login_id(); end if;
  if c !~ '^90026[0-9]{4}$' then raise exception 'bad_id_format'; end if;
  if exists (select 1 from members where login_id = c and id <> p_member) then raise exception 'id_taken'; end if;
  update members set login_id = c where id = p_member;
  delete from login_fails where member_id = p_member;
  return jsonb_build_object('login_id', c);
end $$;

revoke all on function public.roster() from public;
revoke all on function public.roster_photo(uuid) from public;
revoke all on function public.id_login(uuid, text) from public;
revoke all on function public.login_ids(text) from public;
revoke all on function public.set_login_id(text, uuid, text) from public;
grant execute on function public.roster() to anon, authenticated;
grant execute on function public.roster_photo(uuid) to anon, authenticated;
grant execute on function public.id_login(uuid, text) to anon, authenticated;
grant execute on function public.login_ids(text) to anon, authenticated;
grant execute on function public.set_login_id(text, uuid, text) to anon, authenticated;

select name, login_id as sign_in_id from public.members order by name;
