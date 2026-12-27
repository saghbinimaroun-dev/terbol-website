-- Run this AFTER you sign up on your website (account.html).
-- Change the email below to the email of that user, then click Run.

do $$
declare
  admin_email text := 'PUT-YOUR-EMAIL-HERE';
begin
  insert into public.admins (user_id)
  select id from auth.users where lower(email) = lower(trim(admin_email))
  on conflict do nothing;

  if not exists (
    select 1 from public.admins a join auth.users u on u.id = a.user_id
    where lower(u.email) = lower(trim(admin_email))
  ) then
    raise exception 'No user has the email %. Create the user first, or check the spelling.', admin_email;
  end if;
end $$;
