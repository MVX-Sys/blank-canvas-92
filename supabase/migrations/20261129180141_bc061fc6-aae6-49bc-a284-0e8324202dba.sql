DROP POLICY IF EXISTS "read product images" ON storage.objects;
CREATE POLICY "staff read images" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id IN ('product-images','atendentes-v1-private') AND public.is_staff(auth.uid()));