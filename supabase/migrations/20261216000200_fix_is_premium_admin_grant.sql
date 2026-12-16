-- Fix: image uploads (news/chat) failed with "permission denied for function is_premium_admin"
-- because storage INSERT policies on bucket 'nabd' call private.is_premium_admin()
-- but authenticated/anon had no EXECUTE grant. Function is SECURITY DEFINER and only
-- returns whether the caller is an active admin/editor.
grant execute on function private.is_premium_admin() to authenticated, anon;
