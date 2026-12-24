-- 0022: Follow-up CRM — catatan & jadwal follow-up per customer. Idempotent.
alter table customers add column if not exists last_follow_up timestamptz;
alter table customers add column if not exists next_follow_up date;
alter table customers add column if not exists follow_up_note text;
