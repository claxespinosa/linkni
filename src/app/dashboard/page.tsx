import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "../../lib/supabase-server";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect("/login");
  }

  const masterEmail = (process.env.MASTER_EMAIL || "").trim().toLowerCase();
  const isMaster =
    masterEmail !== "" && user.email.trim().toLowerCase() === masterEmail;

  return (
    <DashboardClient
      initialUser={{ id: user.id, email: user.email }}
      isMaster={isMaster}
    />
  );
}
