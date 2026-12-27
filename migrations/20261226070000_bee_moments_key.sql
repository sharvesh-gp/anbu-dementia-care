-- Two moments in one conversation can start with the same words ("What day is the doctor?" asked
-- twice, a moment apart). The old key (owner, conversation, person_line) kept only the first and
-- the connector silently ignored the second. The moment's own time is added to the key, so each
-- time the person says it counts, while re-running a conversation still adds nothing.
alter table public.bee_moments drop constraint bee_moments_owner_id_bee_conversation_id_person_line_key;
alter table public.bee_moments add constraint bee_moments_owner_conv_time_line_key unique (owner_id, bee_conversation_id, happened_at, person_line);
