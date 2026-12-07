import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { QrScannerClient } from "@/components/qr/qr-scanner-client";

export default async function ScanPage() {
  await requireAuthContext();

  return (
    <div>
      <PageHeader
        title="Shop-Floor QR Scanner"
        description="Scan any LinePulse machine asset label to inspect machine status or report a breakdown."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "QR Scanner" },
        ]}
      />
      <QrScannerClient />
    </div>
  );
}
