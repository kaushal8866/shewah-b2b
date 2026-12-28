-- Record how a quote share was dispatched.
--
-- Until now the send route returned the dispatch result to the browser and kept
-- nothing, so a quote that reached the customer and one that never left could
-- not be told apart afterwards. These are additive, nullable columns written
-- best-effort by app/api/quotes/[id]/send; existing rows keep NULL, which reads
-- correctly as "dispatch outcome unknown".
--
-- Safe to run more than once.

alter table quotes add column if not exists share_notify_channel text;
alter table quotes add column if not exists share_notify_error   text;
alter table quotes add column if not exists share_notified_at    timestamptz;
