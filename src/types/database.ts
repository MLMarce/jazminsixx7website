export type CurrencyCode = "USD" | "ARS" | "EUR" | "MXN" | "CLP" | "COP" | "BRL" | string;

export type SocialPlatform =
  | "instagram"
  | "telegram"
  | "whatsapp"
  | "x"
  | "tiktok"
  | "onlyfans"
  | "custom";

export type PaymentMethodType = "paypal" | "mercadopago" | "crypto";

export type ButtonStyleOption = "glow" | "solid" | "outline" | "popular";

export interface Profile {
  id: string;
  user_id: string | null;
  name: string;
  description: string;
  avatar_url: string | null;
  avatar_public_id: string | null;
  slug: string | null;
  availability_text: string;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceVariant {
  id: string;
  service_id: string;
  name: string;
  duration: string | null;
  price_usd: number; // precio en dólares estadounidenses
  price_ars: number; // precio en pesos argentinos
  currency: CurrencyCode; // moneda de referencia para la vista "Desde" / mensajes
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  image_url: string | null;
  image_public_id: string | null;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceWithVariants extends Service {
  service_variants: ServiceVariant[];
}

export interface GalleryItem {
  id: string;
  profile_id: string;
  image_url: string;
  public_id: string;
  category: string | null;
  alt_text: string | null;
  is_cover: boolean;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  id: string;
  profile_id: string;
  platform: SocialPlatform | string;
  label: string | null;
  url: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PayPalConfig {
  email?: string;
  payment_url?: string;
}

export interface MercadoPagoConfig {
  alias: string;
  identifier?: string;
}

export interface CryptoConfig {
  coin_name: string;
  network: string;
  wallet_address: string;
}

export type PaymentConfiguration = PayPalConfig | MercadoPagoConfig | CryptoConfig | Record<string, string | undefined>;

export interface PaymentMethod {
  id: string;
  profile_id: string;
  type: PaymentMethodType;
  label: string;
  is_active: boolean;
  sort_order: number;
  configuration: PaymentConfiguration;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethodImage {
  id: string;
  payment_method_id: string;
  image_url: string;
  public_id: string;
  created_at: string;
}

export interface PaymentMethodWithImages extends PaymentMethod {
  payment_method_images: PaymentMethodImage[];
}

export interface SiteSettingsExtra {
  button_style?: ButtonStyleOption;
  show_availability?: boolean;
  show_gallery?: boolean;
  show_payments?: boolean;
  hero_tagline?: string;
  footer_note?: string;
}

export interface SiteSettings {
  id: string;
  profile_id: string;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  settings: SiteSettingsExtra;
  created_at: string;
  updated_at: string;
}

export interface CloudinaryPendingDeletion {
  id: string;
  profile_id: string;
  public_id: string;
  resource_type: string;
  last_error: string | null;
  attempts: number;
  created_at: string;
  updated_at: string;
}

export interface PublicLandingData {
  profile: Profile | null;
  services: ServiceWithVariants[];
  gallery: GalleryItem[];
  socialLinks: SocialLink[];
  paymentMethods: PaymentMethodWithImages[];
  siteSettings: SiteSettings | null;
}

export interface VisitorStat {
  id: string;
  profile_id: string | null;
  visited_at: string;
  country_code: string;
  country_name: string;
  currency: string;
  ip_address: string | null;
  user_agent: string | null;
  path: string;
  session_id: string | null;
  created_at: string;
}

export interface VisitorCountryBreakdown {
  countryCode: string;
  countryName: string;
  visits: number;
}

export interface VisitorStatsSummary {
  visitsToday: number;
  visitsMonth: number;
  visitsYear: number;
  visitsTotal: number;
  visitsByCountry: VisitorCountryBreakdown[];
}

export interface DashboardStats {
  activeServicesCount: number;
  totalServicesCount: number;
  totalVariantsCount: number;
  activeVariantsCount: number;
  galleryCount: number;
  activeGalleryCount: number;
  activeSocialLinksCount: number;
  activePaymentMethodsCount: number;
  pendingCleanupsCount: number;
  visitsToday: number;
  visitsMonth: number;
  visitsYear: number;
  visitsTotal: number;
  visitsByCountry: VisitorCountryBreakdown[];
}
