"use client";

import React, { useEffect, useState } from "react";
import { notFound, useParams } from "next/navigation";
import type {
  AnalyticsEventRow,
  BusinessProfile,
  BusinessRow,
} from "../../types/linkni";
import { createClient } from "../../lib/supabase";
import { mapBusinessRowToProfile } from "../../lib/mappers/business";
import MenuServicesTemplate from "../../components/templates/MenuServicesTemplate";
import ProtectedImage from "../../components/ui/ProtectedImage";
import BackToTop from "../../components/ui/BackToTop";

export default function BusinessPage() {
  const params = useParams();
  const slug = (params?.slug as string) || "";
  const supabase = createClient();

  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;

    let isMounted = true;

    const fetchBusiness = async () => {
      try {
        const { data, error } = await supabase
          .from("businesses")
          .select("*")
          .eq("slug", slug)
          .maybeSingle<BusinessRow>();

        if (error) {
          console.error("Error al consultar negocio en Supabase:", error);
        }

        if (data && isMounted) {
          setBusinessId(data.id);
          setBusiness(
            mapBusinessRowToProfile(data, { defaultClubLabel: "Club & Socios" })
          );

          const pageViewEvent: AnalyticsEventRow = {
            business_id: data.id,
            event_type: "page_view",
            item_name: null,
            value: null,
          };
          await supabase.from("analytics_events").insert(pageViewEvent);
        }
      } catch (err) {
        console.error("Fallo inesperado al conectar con Supabase:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchBusiness();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const trackEvent = async (
    eventType: "whatsapp_click" | "product_click",
    itemName?: string
  ) => {
    if (!businessId) return;
    const event: AnalyticsEventRow = {
      business_id: businessId,
      event_type: eventType,
      item_name: itemName || null,
      value: null,
    };
    await supabase.from("analytics_events").insert(event);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa]">
        <div className="w-7 h-7 border-3 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  if (!business) {
    notFound();
  }

  const renderTemplate = () => {
    switch (business.templateType) {
      case "menu-servicios":
        return <MenuServicesTemplate business={business} onTrackEvent={trackEvent} />;
      case "contacto-perfil":
        return <MenuServicesTemplate business={business} onTrackEvent={trackEvent} />;
      case "tienda-pedidos":
        return <MenuServicesTemplate business={business} onTrackEvent={trackEvent} />;
      case "agenda-citas":
        return <MenuServicesTemplate business={business} onTrackEvent={trackEvent} />;
      default:
        return <MenuServicesTemplate business={business} onTrackEvent={trackEvent} />;
    }
  };

  return (
    <div
      style={
        {
          "--client-primary": business.theme.primary,
          "--client-secondary": business.theme.secondary || business.theme.primary,
          "--client-bg-light": business.theme.bgLight || "#F7F3F0",
        } as React.CSSProperties
      }
      className="relative min-h-screen flex flex-col bg-[#f8f9fa]"
    >
      <div className="flex-1">{renderTemplate()}</div>

      <footer className="lk-powered-footer mt-auto">
        <a href="/" className="lk-powered-badge flex items-center justify-center gap-1.5">
          <span>Impulsado por</span>
          <ProtectedImage
            src="/api/media/business-assets/img/linkni-logo.png"
            alt="Logo Linkni"
            width={40}
            height={16}
            className="lk-powered-brand object-contain"
          />
          <span>© {new Date().getFullYear()}</span>
        </a>
      </footer>

      <BackToTop color={business.theme.primary} />
    </div>
  );
}
