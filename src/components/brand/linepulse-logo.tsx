import { cn } from "@/lib/utils";

interface LinePulseLogoProps {
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  subtitle?: string;
  className?: string;
}

export function LinePulseLogo({
  size = "md",
  theme = "light",
  subtitle,
  className,
}: LinePulseLogoProps) {
  const iconBox =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const titleSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-sm";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className={cn(iconBox, "shrink-0")}
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="6"
          fill={theme === "dark" ? "#20272D" : "#171A1D"}
        />
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="4.5"
          stroke={theme === "dark" ? "#343E47" : "#2D353C"}
          strokeWidth="1"
        />
        <path
          d="M5.5 17h4l2.2-6.5 3.6 11 2.4-7 1.8 2.5h7"
          stroke="#F28B35"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25.5" cy="7.5" r="2" fill="#23845B" />
      </svg>

      <div className="min-w-0">
        <div
          className={cn(
            "font-bold tracking-tight leading-none",
            titleSize,
            theme === "dark" ? "text-white" : "text-[#171A1D]"
          )}
        >
          LinePulse
        </div>
        {subtitle ? (
          <div
            className={cn(
              "mt-1 truncate text-[11px] leading-none",
              theme === "dark" ? "text-[#9AA4AE]" : "text-[#5C6670]"
            )}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
