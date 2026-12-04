-- sql/oracle/02_sail_pno_index.sql
--
-- Oracle function-based index for case-insensitive SAIL Personal Number lookup.

CREATE INDEX idx_users_lower_sail_pno ON users (LOWER(sail_p_no));
