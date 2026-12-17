import { Metadata } from "next";
import { createServerSupabaseClient } from "../../lib/supabase-server";
import { getSiteUrl } from "../../lib/site-url";
import ClientPage from "./ClientPage";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("businesses")
    .select("name, tagline, bio, logo_url")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    return {
      title: "Página no encontrada | Linkni",
    };
  }

  const siteUrl = getSiteUrl();
  const title = data.name || "Linkni";
  const description =
    data.tagline || data.bio || `Sitio oficial de ${title} impulsado por Linkni`;

  let imageUrl = data.logo_url || "";
  if (imageUrl.startsWith("/")) {
    imageUrl = `${siteUrl}${imageUrl}`;
  }

  return {
    title: `${title} | Linkni`,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${slug}`,
      siteName: "Linkni",
      images: imageUrl
        ? [
            {
              url: imageUrl,
              width: 600,
              height: 600,
              alt: title,
            },
          ]
        : [],
    },
  };
}

export default function Page() {
  return <ClientPage />;
}
