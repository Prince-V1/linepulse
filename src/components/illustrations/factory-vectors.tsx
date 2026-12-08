import { cn } from "@/lib/utils";

interface VectorProps {
  className?: string;
}

/**
 * 2D Flat Vector: Industrial CNC Cell, Telemetry Pulse & Asset Tagging Scene
 */
export function FactoryFloorIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 460 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-full h-auto", className)}
      role="img"
      aria-label="Flat vector illustration of a connected CNC factory floor cell and maintenance telemetry"
    >
      {/* Blueprint Ground Plane */}
      <rect x="16" y="16" width="428" height="288" rx="8" fill="#20272D" />
      <path d="M16 76H444M16 136H444M16 196H444M16 256H444" stroke="#2B343C" strokeWidth="1" />
      <path d="M96 16V304M186 16V304M276 16V304M366 16V304" stroke="#2B343C" strokeWidth="1" />

      {/* Floor Base Strip */}
      <rect x="42" y="252" width="376" height="10" rx="2" fill="#171A1D" />

      {/* CNC Machine Housing */}
      <rect x="64" y="88" width="188" height="164" rx="4" fill="#E8ECEF" />
      <rect x="64" y="88" width="188" height="24" rx="4" fill="#2D353C" />
      <circle cx="80" cy="100" r="4" fill="#23845B" />
      <circle cx="94" cy="100" r="4" fill="#F28B35" />
      <rect x="196" y="96" width="44" height="8" rx="2" fill="#424B54" />

      {/* Machine Enclosure Window */}
      <rect x="82" y="128" width="104" height="88" rx="3" fill="#171A1D" />
      <rect x="92" y="138" width="84" height="68" rx="2" fill="#20272D" />
      {/* Spindle & Toolhead */}
      <rect x="128" y="140" width="12" height="22" fill="#9AA4AE" />
      <path d="M130 162H138L134 176L130 162Z" fill="#F28B35" />
      {/* Workpiece & Chuck */}
      <rect x="108" y="186" width="52" height="12" rx="1" fill="#5C6670" />
      <rect x="120" y="178" width="28" height="8" rx="1" fill="#D8DDE2" />

      {/* Operator Control Panel */}
      <rect x="198" y="128" width="42" height="72" rx="3" fill="#20272D" />
      <rect x="204" y="135" width="30" height="22" rx="2" fill="#171A1D" />
      <path d="M207 146H213L216 140L220 151L223 144L226 146H231" stroke="#F28B35" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="206" y="165" width="8" height="8" rx="1" fill="#23845B" />
      <rect x="218" y="165" width="8" height="8" rx="1" fill="#D69B32" />
      <circle cx="226" cy="186" r="5" fill="#D84D4D" />

      {/* Telemetry Connector Cable */}
      <path d="M252 150H284V112H300" stroke="#F28B35" strokeWidth="2.5" strokeDasharray="4 4" />
      <circle cx="252" cy="150" r="4" fill="#F28B35" />

      {/* Floating QR Asset Tag Card */}
      <rect x="300" y="64" width="114" height="96" rx="5" fill="#FFFFFF" />
      <rect x="300" y="64" width="114" height="18" rx="5" fill="#F28B35" />
      <rect x="310" y="70" width="48" height="6" rx="1.5" fill="#171A1D" />
      {/* Flat QR Squares */}
      <rect x="314" y="92" width="22" height="22" stroke="#171A1D" strokeWidth="3" fill="none" />
      <rect x="320" y="98" width="10" height="10" fill="#171A1D" />
      <rect x="344" y="92" width="22" height="22" stroke="#171A1D" strokeWidth="3" fill="none" />
      <rect x="350" y="98" width="10" height="10" fill="#171A1D" />
      <rect x="314" y="122" width="22" height="22" stroke="#171A1D" strokeWidth="3" fill="none" />
      <rect x="320" y="128" width="10" height="10" fill="#171A1D" />
      <rect x="344" y="122" width="10" height="10" fill="#171A1D" />
      <rect x="358" y="134" width="8" height="10" fill="#F28B35" />
      {/* Tag Metadata Lines */}
      <rect x="376" y="94" width="26" height="5" rx="1" fill="#20272D" />
      <rect x="376" y="104" width="20" height="4" rx="1" fill="#9AA4AE" />
      <rect x="376" y="114" width="24" height="4" rx="1" fill="#23845B" />

      {/* Maintenance Status Telemetry Card */}
      <rect x="282" y="176" width="132" height="76" rx="5" fill="#171A1D" stroke="#343E47" strokeWidth="1" />
      <rect x="296" y="190" width="54" height="6" rx="1.5" fill="#E8ECEF" />
      <rect x="374" y="188" width="26" height="10" rx="2" fill="#23845B" />
      <rect x="296" y="208" width="104" height="6" rx="3" fill="#2B343C" />
      <rect x="296" y="208" width="76" height="6" rx="3" fill="#F28B35" />
      <rect x="296" y="224" width="44" height="14" rx="2" fill="#20272D" />
      <rect x="348" y="224" width="52" height="14" rx="2" fill="#20272D" />
    </svg>
  );
}

/**
 * 2D Flat Vector: Machine Asset Blueprint (Empty State)
 */
export function AssetBlueprintIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-20 w-24", className)}
      aria-hidden="true"
    >
      <rect x="10" y="14" width="100" height="68" rx="6" fill="#E8ECEF" />
      <rect x="22" y="26" width="52" height="44" rx="3" fill="#20272D" />
      <rect x="28" y="34" width="40" height="24" rx="2" fill="#171A1D" />
      <path d="M44 34v10l4 6 4-6V34" fill="#F28B35" />
      <rect x="34" y="54" width="28" height="4" rx="1" fill="#D8DDE2" />
      <rect x="80" y="26" width="18" height="44" rx="3" fill="#FFFFFF" stroke="#D8DDE2" strokeWidth="1.5" />
      <circle cx="89" cy="36" r="3" fill="#23845B" />
      <rect x="85" y="46" width="8" height="3" rx="1" fill="#5C6670" />
      <rect x="85" y="53" width="8" height="3" rx="1" fill="#5C6670" />
    </svg>
  );
}

/**
 * 2D Flat Vector: Clear Operations / Zero Open Faults (Empty State)
 */
export function ClearOperationsIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-20 w-24", className)}
      aria-hidden="true"
    >
      <rect x="16" y="12" width="88" height="72" rx="6" fill="#E8ECEF" />
      <rect x="30" y="22" width="60" height="52" rx="4" fill="#FFFFFF" stroke="#D8DDE2" strokeWidth="1.5" />
      <rect x="48" y="17" width="24" height="9" rx="2" fill="#20272D" />
      <circle cx="60" cy="48" r="14" fill="#23845B" fillOpacity="0.14" />
      <path d="M53 48l5 5 10-10" stroke="#23845B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="40" y="66" width="40" height="3" rx="1.5" fill="#D8DDE2" />
    </svg>
  );
}

/**
 * 2D Flat Vector: Preventive Maintenance Schedule & Wrench (Empty State)
 */
export function PreventiveScheduleIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-20 w-24", className)}
      aria-hidden="true"
    >
      <rect x="14" y="16" width="92" height="66" rx="6" fill="#E8ECEF" />
      <rect x="24" y="24" width="54" height="48" rx="4" fill="#FFFFFF" stroke="#D8DDE2" strokeWidth="1.5" />
      <rect x="24" y="24" width="54" height="14" rx="4" fill="#20272D" />
      <rect x="34" y="20" width="5" height="8" rx="1.5" fill="#F28B35" />
      <rect x="63" y="20" width="5" height="8" rx="1.5" fill="#F28B35" />
      <rect x="32" y="45" width="10" height="8" rx="1.5" fill="#E8ECEF" />
      <rect x="46" y="45" width="10" height="8" rx="1.5" fill="#23845B" />
      <rect x="60" y="45" width="10" height="8" rx="1.5" fill="#E8ECEF" />
      <rect x="32" y="57" width="10" height="8" rx="1.5" fill="#E8ECEF" />
      <rect x="46" y="57" width="10" height="8" rx="1.5" fill="#E8ECEF" />
      {/* Flat Wrench Badge */}
      <circle cx="86" cy="56" r="16" fill="#171A1D" />
      <path d="M91 49a5.5 5.5 0 0 0-7.4 7.4l-4.2 4.2a1.8 1.8 0 0 0 2.5 2.5l4.2-4.2A5.5 5.5 0 0 0 91 49Zm-2 4.5l-2-2 1.8-1.8 2 2-1.8 1.8Z" fill="#F28B35" />
    </svg>
  );
}

/**
 * 2D Flat Vector: Industrial QR Scanner Frame
 */
export function QrTagScannerIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-20 w-24", className)}
      aria-hidden="true"
    >
      <rect x="16" y="10" width="88" height="76" rx="6" fill="#20272D" />
      <path d="M32 32V24H40M80 24H88V32M32 64V72H40M80 72H88V64" stroke="#F28B35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="42" y="34" width="14" height="14" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="46" y="38" width="6" height="6" fill="#FFFFFF" />
      <rect x="64" y="34" width="14" height="14" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="68" y="38" width="6" height="6" fill="#FFFFFF" />
      <rect x="42" y="52" width="14" height="14" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="46" y="56" width="6" height="6" fill="#FFFFFF" />
      <rect x="64" y="52" width="6" height="6" fill="#23845B" />
      <rect x="72" y="58" width="6" height="8" fill="#F28B35" />
      <line x1="28" y1="49" x2="92" y2="49" stroke="#F28B35" strokeWidth="2" />
    </svg>
  );
}

/**
 * 2D Flat Vector: Notifications Cleared
 */
export function AlertsClearedIllustration({ className }: VectorProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-20 w-24", className)}
      aria-hidden="true"
    >
      <rect x="18" y="14" width="84" height="68" rx="6" fill="#E8ECEF" />
      <path d="M60 26a14 14 0 0 0-14 14v11l-4 6h36l-4-6V40a14 14 0 0 0-14-14Z" fill="#20272D" />
      <path d="M55 61a5 5 0 0 0 10 0H55Z" fill="#5C6670" />
      <circle cx="76" cy="30" r="10" fill="#23845B" />
      <path d="M72 30l3 3 5-5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
