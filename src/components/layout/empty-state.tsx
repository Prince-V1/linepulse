import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  illustration?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon: Icon,
  illustration,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#D8DDE2] bg-white px-6 py-12 text-center">
      {illustration ? (
        <div className="mb-3">{illustration}</div>
      ) : Icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-[#E8ECEF] text-[#20272D]">
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-[#171A1D]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[#5C6670]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
