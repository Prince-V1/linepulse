import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileClient } from "@/components/profile/profile-client";

export default async function ProfilePage() {
  const ctx = await requireAuthContext();

  return (
    <div>
      <PageHeader
        title="My Profile"
        description="View your factory role and manage your contact information."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Profile" },
        ]}
      />
      <ProfileClient
        profile={ctx.profile}
        email={ctx.email}
        role={ctx.role}
        organizationName={ctx.organization.name}
        employeeCode={ctx.membership?.employee_code ?? null}
      />
    </div>
  );
}
