"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface MachineQrCardProps {
  machineName: string;
  machineCode: string;
  factoryLocation: string;
  qrToken: string;
}

export function MachineQrCard({
  machineName,
  machineCode,
  factoryLocation,
  qrToken,
}: MachineQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrTargetUrl, setQrTargetUrl] = useState<string>("");

  useEffect(() => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || "";
    const target = `${origin}/machine/${qrToken}`;
    setQrTargetUrl(target);

    QRCode.toDataURL(target, {
      width: 240,
      margin: 2,
      color: {
        dark: "#171A1D",
        light: "#FFFFFF",
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [qrToken]);

  function handlePrint() {
    window.print();
  }

  function handleDownload() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `${machineCode}-qr-label.png`;
    a.click();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="h-4 w-4 text-[#F28B35]" />
          Machine Asset QR Tag
        </CardTitle>
        <CardDescription>
          Opaque token route — exposes zero internal database identifiers
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center">
        {/* Printable Industrial Label */}
        <div className="w-full max-w-xs rounded-md border-2 border-[#171A1D] bg-white p-4 text-center">
          <div className="border-b border-[#D8DDE2] pb-2">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#F28B35]">
              LinePulse Asset Tag
            </div>
            <div className="mt-0.5 text-sm font-bold text-[#171A1D]">
              {machineName}
            </div>
            <div className="font-mono text-xs font-semibold text-[#424B54]">
              {machineCode}
            </div>
          </div>

          <div className="my-3 flex justify-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR Code for ${machineCode}`}
                className="h-44 w-44"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center bg-[#F5F6F4] text-xs text-[#5C6670]">
                Generating QR...
              </div>
            )}
          </div>

          <div className="border-t border-[#D8DDE2] pt-2 text-[11px] text-[#5C6670]">
            <div>Location: {factoryLocation || "Shop Floor"}</div>
            <div className="mt-0.5 font-mono text-[10px] text-[#7B8591]">
              Scan to view specs or report fault
            </div>
          </div>
        </div>

        <div className="no-print mt-4 flex w-full max-w-xs gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={handlePrint}
          >
            <Printer className="h-3.5 w-3.5" />
            Print Label
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="flex-1"
            onClick={handleDownload}
            disabled={!qrDataUrl}
          >
            <Download className="h-3.5 w-3.5" />
            Save PNG
          </Button>
        </div>

        {qrTargetUrl ? (
          <div className="no-print mt-2 max-w-xs truncate font-mono text-[10px] text-[#7B8591]">
            {qrTargetUrl}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
