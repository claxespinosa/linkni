"use server";

import { createServerSupabaseClient } from "../../lib/supabase-server";
import { createAdminSupabaseClient } from "../../lib/supabase-admin";
import type { AnalyticsEventMetric, BusinessRow } from "../../types/linkni";

const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024;

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function assertMasterUser() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const masterEmail = (process.env.MASTER_EMAIL || "").trim().toLowerCase();

  if (
    error ||
    !user ||
    !user.email ||
    !masterEmail ||
    user.email.trim().toLowerCase() !== masterEmail
  ) {
    throw new Error("Unauthorized");
  }

  return user;
}

export async function getMasterBusinesses(): Promise<BusinessRow[]> {
  await assertMasterUser();
  const admin = createAdminSupabaseClient();

  const { data, error } = await admin
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<BusinessRow[]>();

  if (error) {
    throw new Error(`No se pudieron cargar los negocios: ${error.message}`);
  }

  return data || [];
}

export async function getMasterBusinessAnalytics(
  businessId: string
): Promise<AnalyticsEventMetric[]> {
  await assertMasterUser();
  if (!businessId?.trim()) return [];

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("analytics_events")
    .select("event_type, item_name, value")
    .eq("business_id", businessId)
    .returns<AnalyticsEventMetric[]>();

  if (error) {
    throw new Error(`No se pudieron cargar las métricas: ${error.message}`);
  }

  return data || [];
}

export async function updateMasterBusiness(
  businessId: string,
  payload: Partial<BusinessRow>
): Promise<{ error?: string }> {
  await assertMasterUser();
  if (!businessId?.trim()) {
    return { error: "ID de negocio inválido." };
  }

  const { id: _id, created_at: _createdAt, ...safePayload } = payload;
  void _id;
  void _createdAt;

  const admin = createAdminSupabaseClient();
  const { error } = await admin
    .from("businesses")
    .update(safePayload)
    .eq("id", businessId);

  if (error) {
    return { error: error.message };
  }

  return {};
}

export async function uploadMasterAsset(
  formData: FormData
): Promise<{ path?: string; url?: string; error?: string }> {
  await assertMasterUser();

  const rawFile = formData.get("file");
  if (!(rawFile instanceof File) || rawFile.size <= 0) {
    return { error: "No se recibió un archivo válido." };
  }

  if (rawFile.size > MAX_UPLOAD_SIZE_BYTES) {
    return { error: "La imagen debe pesar menos de 2 MB." };
  }

  const ext = ALLOWED_IMAGE_MIME_TO_EXT[rawFile.type];
  if (!ext) {
    return {
      error: "Formato no permitido. Usa JPG, PNG, WebP o GIF.",
    };
  }

  const rawSlug = formData.get("slug");
  const slug = typeof rawSlug === "string" ? rawSlug.trim().toLowerCase() : "";
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return { error: "Slug de negocio inválido." };
  }

  const filePath = `${slug}/${Date.now()}.${ext}`;
  const buffer = Buffer.from(await rawFile.arrayBuffer());

  const admin = createAdminSupabaseClient();
  const { error } = await admin.storage
    .from("business-assets")
    .upload(filePath, buffer, {
      contentType: rawFile.type,
      upsert: false,
    });

  if (error) {
    return { error: error.message };
  }

  return {
    path: filePath,
    url: `/api/media/business-assets/${filePath}`,
  };
}
