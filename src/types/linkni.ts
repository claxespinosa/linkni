export type LinkniTemplateType =
  | "contacto-perfil"
  | "menu-servicios"
  | "tienda-pedidos"
  | "agenda-citas";

export type PlanStatus = "active" | "trial" | "paused" | "cancelled";

export interface Product {
  id: string;
  category?: string;
  name: string;
  tag?: string;
  description: string;
  keyAssets: string[];
  benefits: string;
  imgUrl?: string;
  price?: string;
  options?: string;
  customLink?: string;
}

export interface InfoSectionBullet {
  bold?: string;
  text: string;
}

export interface InfoSection {
  id: string;
  badge?: string;
  title: string;
  description: string;
  bullets: InfoSectionBullet[];
  ctaText: string;
  whatsappMessage: string;
  customLink?: string;
}

export interface SocialConfig {
  showWhatsapp?: boolean;
  whatsappMessage?: string;
  showInstagram?: boolean;
  showFacebook?: boolean;
  showTiktok?: boolean;
  tiktok?: string;
  showCustomLink?: boolean;
  customLinkLabel?: string;
  customLinkUrl?: string;
  showGoogleReviews?: boolean;
  googleReviewsUrl?: string;
  googleRating?: string;
}

export interface StoreConfig {
  isOpen?: boolean;
  closedMessage?: string;
  shippingCost?: number;
  minOrder?: number;
}

export interface BusinessTheme {
  primary: string;
  secondary: string;
  bgLight: string;
}

export interface CustomLabels {
  club_module?: string;
  [key: string]: string | undefined;
}

/**
 * Representación exacta (snake_case) de una fila en `public.businesses` de PostgreSQL.
 */
export interface BusinessRow {
  id: string;
  created_at?: string | null;
  updated_at?: string | null;
  user_id?: string | null;
  email: string | null;
  slug: string;
  template_type: LinkniTemplateType | string;
  plan_status?: PlanStatus | string | null;
  onboarding_completed?: boolean | null;
  name: string;
  tagline: string | null;
  bio: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  logo_url: string | null;
  social_config: SocialConfig | null;
  store_config: StoreConfig | null;
  theme: Partial<BusinessTheme> | null;
  categories: string[] | null;
  products: Partial<Product>[] | null;
  info_sections: Partial<InfoSection>[] | null;
  custom_labels: CustomLabels | null;
}

/**
 * Modelo de dominio limpio (camelCase) consumido por componentes React / Next.js.
 */
export interface BusinessProfile {
  id?: string;
  email?: string;
  slug: string;
  templateType: LinkniTemplateType;
  planStatus?: PlanStatus | string;
  onboardingCompleted?: boolean;
  name: string;
  tagline: string;
  bio: string;
  whatsapp: string;
  instagram?: string;
  facebook?: string;
  logoUrl?: string;
  socialConfig?: SocialConfig;
  storeConfig?: StoreConfig;
  customLabels?: CustomLabels;
  customClubLabel?: string;
  theme: BusinessTheme;
  categories: string[];
  products: Product[];
  infoSections?: InfoSection[];
}

export type AnalyticsEventType =
  | "page_view"
  | "whatsapp_click"
  | "product_click"
  | "checkout_intent";

/**
 * Representación exacta de una fila en `public.analytics_events`.
 */
export interface AnalyticsEventRow {
  id?: string;
  business_id: string;
  event_type: AnalyticsEventType;
  item_name: string | null;
  value: number | null;
  created_at?: string;
}

export type AnalyticsEventMetric = Pick<
  AnalyticsEventRow,
  "event_type" | "item_name" | "value"
>;
