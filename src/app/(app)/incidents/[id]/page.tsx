import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchOrgMembers } from "@/lib/supabase/queries";
import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { IncidentStatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { IncidentDetailClient } from "@/components/incidents/incident-detail-client";
import type { Incident, IncidentActivity } from "@/types/database";

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireAuthContext();
  const supabase = await createClient();

  const [incRes, actRes, technicians] = await Promise.all([
    supabase
      .from("incidents")
      .select("*, machines(id, name, machine_code, factory_location)")
      .eq("id", id)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("incident_activity")
      .select("*, profiles(id, full_name, email, job_title)")
      .eq("incident_id", id)
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: true }),
    fetchOrgMembers(supabase, ctx.organizationId, ["technician", "supervisor", "owner"]),
  ]);

  const incident = incRes.data as Incident | null;
  if (!incident) {
    notFound();
  }

  let faultPhotoUrl: string | null = null;
  if (incident.fault_photo_path) {
    const { data: signed } = await supabase.storage
      .from("fault-photos")
      .createSignedUrl(incident.fault_photo_path, 3600);
    faultPhotoUrl = signed?.signedUrl ?? null;
  }

  const rawActivities = (actRes.data ?? []) as IncidentActivity[];
  const activities = await Promise.all(
    rawActivities.map(async (act) => {
      let signedPhotoUrl: string | null = null;
      if (act.photo_path) {
        const { data: signed } = await supabase.storage
          .from("fault-photos")
          .createSignedUrl(act.photo_path, 3600);
        signedPhotoUrl = signed?.signedUrl ?? null;
      }
      return { ...act, signedPhotoUrl };
    })
  );

  return (
    <div>
      <PageHeader
        title={`${incident.incident_code} — ${incident.title}`}
        description={`${incident.machines?.machine_code || ""} · ${incident.machines?.name || ""} · Category: ${incident.problem_category}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Incidents", href: "/incidents" },
          { label: incident.incident_code },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <PriorityBadge priority={incident.priority} />
            <IncidentStatusBadge status={incident.status} />
          </div>
        }
      />

      <IncidentDetailClient
        incident={incident}
        activities={activities}
        technicians={technicians}
        role={ctx.role}
        currentUserId={ctx.userId}
        faultPhotoUrl={faultPhotoUrl}
      />
    </div>
  );
}
