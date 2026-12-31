-- Run after setup.sql. Keep this bucket private, with no browser policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-videos', 'report-videos', false, 52428800, array['video/mp4','video/webm'])
on conflict (id) do nothing;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'report-videos';
