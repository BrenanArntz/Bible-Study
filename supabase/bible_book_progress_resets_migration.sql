create table if not exists public.bible_book_progress_resets (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
    profile_id uuid references public.reader_profiles(id) on delete cascade,
    book_key text not null check (length(book_key) between 1 and 32),
    reset_at timestamptz not null default now()
);

create index if not exists bible_book_progress_resets_personal_idx
    on public.bible_book_progress_resets (user_id, reset_at)
    where profile_id is null;
create index if not exists bible_book_progress_resets_profile_idx
    on public.bible_book_progress_resets (profile_id, reset_at)
    where profile_id is not null;

alter table public.bible_book_progress_resets enable row level security;

drop policy if exists "Users read accessible Bible book progress resets"
    on public.bible_book_progress_resets;
create policy "Users read accessible Bible book progress resets"
    on public.bible_book_progress_resets for select to authenticated
    using (
        (profile_id is null and user_id = (select auth.uid()))
        or public.profile_is_accessible(profile_id)
    );

drop policy if exists "Users insert accessible Bible book progress resets"
    on public.bible_book_progress_resets;
create policy "Users insert accessible Bible book progress resets"
    on public.bible_book_progress_resets for insert to authenticated
    with check (
        user_id = (select auth.uid())
        and (profile_id is null or public.profile_is_accessible(profile_id))
    );

grant select, insert on public.bible_book_progress_resets to authenticated;
