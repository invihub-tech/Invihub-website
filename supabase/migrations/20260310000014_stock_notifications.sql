-- INVIHUB Out-of-Stock / Back-in-Stock Customer Notifications
CREATE TABLE IF NOT EXISTS public.stock_notifications (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  product_name text NOT NULL DEFAULT '',
  product_slug text NOT NULL DEFAULT '',
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT '',
  customer_email text NOT NULL,
  filament_id uuid REFERENCES public.filaments(id) ON DELETE SET NULL,
  variation_label text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'NOTIFIED')),
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS stock_notifications_product_id_idx
  ON public.stock_notifications (product_id);

CREATE INDEX IF NOT EXISTS stock_notifications_status_idx
  ON public.stock_notifications (status);

CREATE INDEX IF NOT EXISTS stock_notifications_email_idx
  ON public.stock_notifications (lower(customer_email));

CREATE UNIQUE INDEX IF NOT EXISTS uq_stock_notifications_pending
  ON public.stock_notifications (product_id, lower(customer_email), coalesce(filament_id::text, ''))
  WHERE status = 'PENDING';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'stock_notifications_updated_at'
  ) THEN
    CREATE TRIGGER stock_notifications_updated_at
    BEFORE UPDATE ON public.stock_notifications
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

ALTER TABLE public.stock_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can subscribe to stock notifications" ON public.stock_notifications;
CREATE POLICY "Public can subscribe to stock notifications"
  ON public.stock_notifications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(customer_email)) > 3);

DROP POLICY IF EXISTS "Admins can manage stock notifications" ON public.stock_notifications;
CREATE POLICY "Admins can manage stock notifications"
  ON public.stock_notifications
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_roles ar WHERE ar.user_id = auth.uid()
    )
  );

NOTIFY pgrst, 'reload schema';
