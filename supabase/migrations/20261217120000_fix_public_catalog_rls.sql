-- Public catalog reads must not invoke has_role: anon intentionally has no
-- EXECUTE permission on that RPC. Admins retain full access through the
-- separate authenticated "Admins can manage ..." policies.
DROP POLICY IF EXISTS "Public can view active services" ON public.services;
CREATE POLICY "Public can view active services"
ON public.services
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public can view active branches" ON public.branches;
CREATE POLICY "Public can view active branches"
ON public.branches
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);
