-- Covering partial index for foreign key mcp_request_events_grant_id_fkey.

create index if not exists mcp_request_events_grant_idx
  on private.mcp_request_events (grant_id)
  where grant_id is not null;
