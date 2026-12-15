-- 004: move every id sequence past the highest "small" id in its table.
-- Rows imported with explicit ids (seed data, demo imports) do not advance a BIGSERIAL sequence, so the
-- next INSERT without an id would reuse an existing one. Ids created by the React app are time-based
-- (around 10^15) and are left out, so sequence ids and app ids never meet. Safe to run again at any time.
BEGIN;
DO $$
DECLARE r RECORD; seq TEXT; top BIGINT;
BEGIN
  FOR r IN SELECT c.table_name FROM information_schema.columns c
           WHERE c.table_schema = 'public' AND c.column_name = 'id' AND c.column_default LIKE 'nextval(%'
  LOOP
    seq := pg_get_serial_sequence(format('%I', r.table_name), 'id');
    EXECUTE format('SELECT COALESCE(MAX(id), 0) FROM %I WHERE id < 1000000000000', r.table_name) INTO top;
    IF top > 0 THEN PERFORM setval(seq, top, true); END IF;
  END LOOP;
END $$;
COMMIT;
