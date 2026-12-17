-- =============================================================================
-- Linkni — Migración 001: Reconciliación de Esquema, Índices y Políticas RLS
-- 100% idempotente (segura para ejecutar en Local, Staging y Live).
-- =============================================================================

-- Extensión requerida para gen_random_uuid() en caso de entornos antiguos
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tabla public.businesses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT,
  slug TEXT NOT NULL UNIQUE,
  template_type TEXT NOT NULL DEFAULT 'menu-servicios',
  plan_status TEXT NOT NULL DEFAULT 'active',
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  name TEXT NOT NULL DEFAULT '',
  tagline TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  whatsapp TEXT DEFAULT '',
  instagram TEXT DEFAULT '',
  facebook TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  social_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  store_config JSONB NOT NULL DEFAULT '{"isOpen":true,"closedMessage":"Cerrado por el momento.","shippingCost":0,"minOrder":0}'::jsonb,
  theme JSONB NOT NULL DEFAULT '{"primary":"#111827","secondary":"#4B5563","bgLight":"#F7F3F0"}'::jsonb,
  categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  products JSONB NOT NULL DEFAULT '[]'::jsonb,
  info_sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_labels JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Reconciliación segura de columnas faltantes en entornos existentes (Staging / Live)
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS template_type TEXT NOT NULL DEFAULT 'menu-servicios';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS plan_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS tagline TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS whatsapp TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS instagram TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS facebook TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '';
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS social_config JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS store_config JSONB NOT NULL DEFAULT '{"isOpen":true,"closedMessage":"Cerrado por el momento.","shippingCost":0,"minOrder":0}'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS theme JSONB NOT NULL DEFAULT '{"primary":"#111827","secondary":"#4B5563","bgLight":"#F7F3F0"}'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS categories JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS products JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS info_sections JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS custom_labels JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Constraint CHECK idempotente para template_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'businesses_template_type_check'
      AND conrelid = 'public.businesses'::regclass
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_template_type_check
      CHECK (
        template_type IN (
          'contacto-perfil',
          'menu-servicios',
          'tienda-pedidos',
          'agenda-citas'
        )
      );
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Tabla public.analytics_events
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  item_name TEXT,
  value NUMERIC(12, 2) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_type TEXT;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS item_name TEXT;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS value NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- -----------------------------------------------------------------------------
-- 3. Índices de rendimiento multi-tenant
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_businesses_slug
  ON public.businesses (slug);

CREATE INDEX IF NOT EXISTS idx_businesses_user_id
  ON public.businesses (user_id);

CREATE INDEX IF NOT EXISTS idx_businesses_email_lower
  ON public.businesses (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_analytics_events_business_created_at
  ON public.analytics_events (business_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- Nota: El rol `service_role` omite RLS automáticamente para operaciones
-- administrativas/Master ejecutadas desde el servidor.
-- -----------------------------------------------------------------------------
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Políticas para public.businesses
DROP POLICY IF EXISTS "businesses_public_read_active" ON public.businesses;
CREATE POLICY "businesses_public_read_active"
  ON public.businesses
  FOR SELECT
  TO anon, authenticated
  USING (
    COALESCE(plan_status, 'active') IN ('active', 'trial')
    OR auth.uid() = user_id
    OR (
      auth.jwt() IS NOT NULL
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(email, ''))
    )
  );

DROP POLICY IF EXISTS "businesses_owner_insert" ON public.businesses;
CREATE POLICY "businesses_owner_insert"
  ON public.businesses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    OR (
      auth.jwt() IS NOT NULL
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(email, ''))
    )
  );

DROP POLICY IF EXISTS "businesses_owner_update" ON public.businesses;
CREATE POLICY "businesses_owner_update"
  ON public.businesses
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR (
      auth.jwt() IS NOT NULL
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(email, ''))
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    OR (
      auth.jwt() IS NOT NULL
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(email, ''))
    )
  );

-- Políticas para public.analytics_events
DROP POLICY IF EXISTS "analytics_events_public_insert" ON public.analytics_events;
CREATE POLICY "analytics_events_public_insert"
  ON public.analytics_events
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    business_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = business_id
        AND COALESCE(b.plan_status, 'active') IN ('active', 'trial')
    )
  );

DROP POLICY IF EXISTS "analytics_events_owner_read" ON public.analytics_events;
CREATE POLICY "analytics_events_owner_read"
  ON public.analytics_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = analytics_events.business_id
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  );

-- -----------------------------------------------------------------------------
-- 5. Storage: Bucket privado business-assets y políticas en storage.objects
-- Las rutas subidas por clientes siguen el formato "<slug>/<archivo>".
-- El proxy /api/media/[...path] usa service_role y omite RLS para servir assets.
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('business-assets', 'business-assets', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "business_assets_owner_select" ON storage.objects;
CREATE POLICY "business_assets_owner_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'business-assets'
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.slug = (storage.foldername(name))[1]
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  );

DROP POLICY IF EXISTS "business_assets_owner_insert" ON storage.objects;
CREATE POLICY "business_assets_owner_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'business-assets'
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.slug = (storage.foldername(name))[1]
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  );

DROP POLICY IF EXISTS "business_assets_owner_update" ON storage.objects;
CREATE POLICY "business_assets_owner_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'business-assets'
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.slug = (storage.foldername(name))[1]
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  )
  WITH CHECK (
    bucket_id = 'business-assets'
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.slug = (storage.foldername(name))[1]
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  );

DROP POLICY IF EXISTS "business_assets_owner_delete" ON storage.objects;
CREATE POLICY "business_assets_owner_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'business-assets'
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.slug = (storage.foldername(name))[1]
        AND (
          b.user_id = auth.uid()
          OR (
            auth.jwt() IS NOT NULL
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) <> ''
            AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = LOWER(COALESCE(b.email, ''))
          )
        )
    )
  );
