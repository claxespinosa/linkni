import type {
  BusinessProfile,
  BusinessRow,
  BusinessTheme,
  CustomLabels,
  InfoSection,
  LinkniTemplateType,
  Product,
  SocialConfig,
  StoreConfig,
} from "../../types/linkni";

export const DEFAULT_BUSINESS_THEME: BusinessTheme = {
  primary: "#111827",
  secondary: "#4B5563",
  bgLight: "#F7F3F0",
};

export const DEFAULT_SOCIAL_CONFIG: SocialConfig = {
  showWhatsapp: true,
  whatsappMessage: "Hola, me gustaría recibir más información.",
  showInstagram: true,
  showFacebook: false,
  showTiktok: false,
  tiktok: "",
  showCustomLink: false,
  customLinkLabel: "",
  customLinkUrl: "",
  showGoogleReviews: false,
  googleReviewsUrl: "",
  googleRating: "5.0",
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  isOpen: true,
  closedMessage: "Cerrado por el momento. Abrimos a las 9:00 AM",
  shippingCost: 0,
  minOrder: 0,
};

const VALID_TEMPLATE_TYPES: ReadonlySet<LinkniTemplateType> = new Set([
  "contacto-perfil",
  "menu-servicios",
  "tienda-pedidos",
  "agenda-citas",
]);

function normalizeTemplateType(
  raw: string | null | undefined
): LinkniTemplateType {
  if (raw && VALID_TEMPLATE_TYPES.has(raw as LinkniTemplateType)) {
    return raw as LinkniTemplateType;
  }
  return "menu-servicios";
}

function normalizeProducts(
  rawProducts: BusinessRow["products"]
): Product[] {
  if (!Array.isArray(rawProducts)) return [];
  return rawProducts.map((item, idx) => ({
    id: item?.id || `prod-${idx}`,
    category: item?.category || "",
    name: item?.name || "",
    tag: item?.tag || "",
    description: item?.description || "",
    keyAssets: Array.isArray(item?.keyAssets)
      ? item.keyAssets.filter((a): a is string => typeof a === "string")
      : [],
    benefits: item?.benefits || "",
    imgUrl: item?.imgUrl || "",
    price: item?.price || "",
    options: item?.options || "",
    customLink: item?.customLink || "",
  }));
}

function normalizeInfoSections(
  rawSections: BusinessRow["info_sections"]
): InfoSection[] {
  if (!Array.isArray(rawSections)) return [];
  return rawSections.map((sec, idx) => ({
    id: sec?.id || `sec-${idx}`,
    badge: sec?.badge || "",
    title: sec?.title || "",
    description: sec?.description || "",
    bullets: Array.isArray(sec?.bullets)
      ? sec.bullets.map((b) => ({
          bold: b?.bold || undefined,
          text: b?.text || "",
        }))
      : [],
    ctaText: sec?.ctaText || "Más información",
    whatsappMessage: sec?.whatsappMessage || "",
    customLink: sec?.customLink || "",
  }));
}

function normalizeCustomLabels(
  rawLabels: BusinessRow["custom_labels"]
): CustomLabels {
  if (!rawLabels || typeof rawLabels !== "object" || Array.isArray(rawLabels)) {
    return {};
  }
  return { ...rawLabels };
}

export interface MapRowOptions {
  defaultClubLabel?: string;
}

/**
 * Convierte una fila `snake_case` de `public.businesses` a `BusinessProfile` (`camelCase`),
 * normalizando columnas JSONB nulas o incompletas con defaults seguros.
 */
export function mapBusinessRowToProfile(
  row: BusinessRow,
  options?: MapRowOptions
): BusinessProfile {
  const customLabels = normalizeCustomLabels(row.custom_labels);
  const clubModule = customLabels.club_module?.trim();
  const customClubLabel =
    clubModule && clubModule.length > 0
      ? clubModule
      : options?.defaultClubLabel ?? "";

  return {
    id: row.id,
    email: row.email ?? undefined,
    slug: row.slug,
    templateType: normalizeTemplateType(row.template_type),
    planStatus: row.plan_status ?? "active",
    onboardingCompleted: row.onboarding_completed ?? false,
    name: row.name || "",
    tagline: row.tagline || "",
    bio: row.bio || "",
    whatsapp: row.whatsapp || "",
    instagram: row.instagram || "",
    facebook: row.facebook || "",
    logoUrl: row.logo_url || "",
    socialConfig: {
      ...DEFAULT_SOCIAL_CONFIG,
      showInstagram: Boolean(row.instagram),
      showFacebook: Boolean(row.facebook),
      ...(row.social_config || {}),
    },
    storeConfig: {
      ...DEFAULT_STORE_CONFIG,
      ...(row.store_config || {}),
    },
    customLabels,
    customClubLabel,
    theme: {
      primary: row.theme?.primary || DEFAULT_BUSINESS_THEME.primary,
      secondary: row.theme?.secondary || DEFAULT_BUSINESS_THEME.secondary,
      bgLight: row.theme?.bgLight || DEFAULT_BUSINESS_THEME.bgLight,
    },
    categories: Array.isArray(row.categories)
      ? row.categories.filter((c): c is string => typeof c === "string")
      : [],
    products: normalizeProducts(row.products),
    infoSections: normalizeInfoSections(row.info_sections),
  };
}

/**
 * Prepara el payload `snake_case` limpio para actualizar `public.businesses` desde el dashboard.
 */
export function mapProfileToBusinessUpdate(
  profile: Partial<BusinessProfile>
): Partial<BusinessRow> {
  const update: Partial<BusinessRow> = {};

  if (profile.name !== undefined) update.name = profile.name;
  if (profile.tagline !== undefined) update.tagline = profile.tagline;
  if (profile.bio !== undefined) update.bio = profile.bio;
  if (profile.whatsapp !== undefined) update.whatsapp = profile.whatsapp;
  if (profile.instagram !== undefined) update.instagram = profile.instagram;
  if (profile.facebook !== undefined) update.facebook = profile.facebook;
  if (profile.logoUrl !== undefined) update.logo_url = profile.logoUrl;
  if (profile.socialConfig !== undefined) update.social_config = profile.socialConfig;
  if (profile.storeConfig !== undefined) update.store_config = profile.storeConfig;
  if (profile.theme !== undefined) update.theme = profile.theme;
  if (profile.categories !== undefined) update.categories = profile.categories;
  if (profile.products !== undefined) update.products = profile.products;
  if (profile.infoSections !== undefined) update.info_sections = profile.infoSections;

  if (profile.customLabels !== undefined || profile.customClubLabel !== undefined) {
    const clubLabel =
      profile.customClubLabel?.trim() ||
      profile.customLabels?.club_module?.trim() ||
      "Club & Socios";

    update.custom_labels = {
      ...(profile.customLabels || {}),
      club_module: clubLabel,
    };
  }

  return update;
}

export type BusinessMetadataRow = Pick<
  BusinessRow,
  "name" | "tagline" | "bio" | "logo_url"
>;

export function mapBusinessRowToMetadata(
  row: BusinessMetadataRow,
  siteUrl: string
) {
  const title = row.name || "Linkni";
  const description =
    row.tagline || row.bio || `Sitio oficial de ${title} impulsado por Linkni`;

  let imageUrl = row.logo_url || "";
  if (imageUrl.startsWith("/")) {
    imageUrl = `${siteUrl}${imageUrl}`;
  }

  return { title, description, imageUrl };
}
