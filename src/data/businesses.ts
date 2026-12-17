export type {
  AnalyticsEventMetric,
  AnalyticsEventRow,
  AnalyticsEventType,
  BusinessProfile,
  BusinessRow,
  BusinessTheme,
  CustomLabels,
  InfoSection,
  InfoSectionBullet,
  LinkniTemplateType,
  PlanStatus,
  Product,
  SocialConfig,
  StoreConfig,
} from "../types/linkni";

import type { BusinessProfile } from "../types/linkni";

export const DEFAULT_BUSINESS: BusinessProfile = {
  slug: "",
  templateType: "menu-servicios",
  name: "Cargando...",
  tagline: "",
  bio: "",
  whatsapp: "",
  theme: {
    primary: "#111827",
    secondary: "#4B5563",
    bgLight: "#F7F3F0",
  },
  socialConfig: {
    showWhatsapp: true,
    whatsappMessage: "Hola, me gustaría más información.",
  },
  storeConfig: {
    isOpen: true,
    closedMessage: "Cerrado por el momento.",
    shippingCost: 0,
    minOrder: 0,
  },
  customLabels: {},
  categories: [],
  products: [],
  infoSections: [],
};
