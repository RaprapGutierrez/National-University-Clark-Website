-- Must be its own migration: new enum values cannot be used in the same
-- transaction that adds them on some Postgres versions.
alter type public.app_role add value if not exists 'developer';
