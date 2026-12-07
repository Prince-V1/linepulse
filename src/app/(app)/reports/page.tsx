import { Download, FileSpreadsheet } from "lucide-react";
import { requireRole } from "@/lib/auth/context";
import { resolveDateWindow } from "@/lib/analytics/metrics";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangeBar } from "@/components/dashboard/date-range-bar";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requireRole(["owner", "supervisor"]);
  const params = await searchParams;
  const window = resolveDateWindow(params.range, params.from, params.to);
  const queryTail = `range=${window.preset}${
    params.from ? `&from=${encodeURIComponent(params.from)}` : ""
  }${params.to ? `&to=${encodeURIComponent(params.to)}` : ""}`;

  const reports = [
    {
      key: "incidents",
      title: "Breakdown & Downtime Incident Report",
      desc: "All reported machine faults, priority, status, timestamps, and downtime minutes in the selected period.",
    },
    {
      key: "machines",
      title: "Machine Asset Registry Export",
      desc: "Complete inventory of registered machines, codes, locations, serial numbers, and PM intervals.",
    },
    {
      key: "work-orders",
      title: "Work Order Execution & Repair Duration Report",
      desc: "Work orders with estimated vs actual repair durations and completion timestamps.",
    },
    {
      key: "maintenance",
      title: "Preventive Maintenance Compliance Log",
      desc: "Scheduled, overdue, and completed preventive maintenance tasks across all machines.",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Operational Reports"
        description={`Download verified CSV exports from live database records (${window.label})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Reports" },
        ]}
        actions={
          <DateRangeBar
            currentPreset={window.preset}
            fromValue={params.from}
            toValue={params.to}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {reports.map((rep) => (
          <Card key={rep.key}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-[#F28B35]" />
                {rep.title}
              </CardTitle>
              <CardDescription>{rep.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="default">
                <a href={`/api/reports/csv?type=${rep.key}&${queryTail}`}>
                  <Download className="h-4 w-4" />
                  Download CSV
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
