-- Migration: close OFFLINE booking per session (online stays open).
-- Before this the only switch was the global OFFLINE_CLOSED constant in
-- components/BookingForm.tsx, which closed offline for every session at once.

alter table test_sessions add column if not exists offline_closed boolean not null default false;

comment on column test_sessions.offline_closed is
  'true = parents can book this session only online. Admin can still move a registration to offline by hand.';

-- Guard on the database side too: the form inserts straight into registrations,
-- so a new offline booking for a closed session is rejected here.
create or replace function registrations_offline_closed_guard()
returns trigger
language plpgsql
as $$
begin
  if new.format = 'offline'
     and exists (select 1 from test_sessions where id = new.test_session_id and offline_closed) then
    raise exception 'offline booking is closed for this session' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_offline_closed_guard on registrations;
create trigger registrations_offline_closed_guard
  before insert on registrations
  for each row execute function registrations_offline_closed_guard();

-- 2-Желтоқсан 2026 (19 желтоқсан) — тек онлайн.
update test_sessions set offline_closed = true where id = 'c79ba17e-8a19-4cb3-8ce6-46500b8d3197';
