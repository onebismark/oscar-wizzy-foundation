revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_allowlist_insert() from public, anon, authenticated;
revoke execute on function public.handle_allowlist_delete() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
-- is_admin() only returns a boolean for the caller and is needed inside RLS policies.
-- confirm_donation() is guarded by a server-only token; donation_summary() exposes totals only.
comment on function public.is_admin() is 'Used by RLS policies; returns whether the caller is a confirmed admin.';
comment on function public.confirm_donation(text, numeric, text, text, text) is 'Called by the website server after verifying a Paystack webhook; requires the private webhook token.';
