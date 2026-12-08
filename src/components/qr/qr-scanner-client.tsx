"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, QrCode, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QrTagScannerIllustration } from "@/components/illustrations/factory-vectors";

export function QrScannerClient() {
  const router = useRouter();
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualInput, setManualInput] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);

  function extractToken(rawValue: string): string | null {
    const trimmed = rawValue.trim();
    if (!trimmed) return null;

    // Handle full URL like https://linepulse.app/machine/<token>
    const match = trimmed.match(/\/machine\/([A-Za-z0-9_-]+)/);
    if (match?.[1]) {
      return match[1];
    }

    // Handle bare token (hex/alphanumeric)
    if (/^[A-Za-z0-9_-]{8,64}$/.test(trimmed)) {
      return trimmed;
    }

    return null;
  }

  function handleResolvedValue(rawValue: string) {
    const token = extractToken(rawValue);
    if (!token) {
      toast.error("Unrecognized LinePulse QR tag");
      return;
    }
    toast.success("QR tag detected — opening machine profile");
    router.push(`/machine/${token}`);
  }

  async function startCameraScan() {
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const qrScanner = new Html5Qrcode("linepulse-qr-reader");
      scannerRef.current = qrScanner;
      setScanning(true);

      await qrScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          try {
            await qrScanner.stop();
            qrScanner.clear();
          } catch {
            // ignore cleanup errors
          }
          setScanning(false);
          handleResolvedValue(decodedText);
        },
        () => {
          // frame decode miss is normal
        }
      );
    } catch (err) {
      setScanning(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : "Camera permission unavailable. Use manual token entry below."
      );
    }
  }

  async function stopCameraScan() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setScanning(false);
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleResolvedValue(manualInput);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#F28B35]" />
            Camera QR Scanner
          </CardTitle>
          <CardDescription>
            Point your mobile or tablet camera at a LinePulse machine asset label.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            id="linepulse-qr-reader"
            className="min-h-[260px] w-full overflow-hidden rounded-md border border-[#D8DDE2] bg-[#171A1D] flex flex-col items-center justify-center gap-3 text-xs text-[#9AA4AE]"
          >
            {!scanning ? (
              <>
                <QrTagScannerIllustration />
                <span>Camera preview idle — tap Start Camera Scanner below</span>
              </>
            ) : null}
          </div>

          {cameraError ? (
            <div className="rounded-md border border-[#D69B32]/40 bg-[#D69B32]/10 p-3 text-xs text-[#8A6112]">
              {cameraError}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {!scanning ? (
              <Button type="button" variant="accent" size="lg" onClick={startCameraScan}>
                <Camera className="h-4 w-4" />
                Start Camera Scanner
              </Button>
            ) : (
              <Button type="button" variant="destructive" size="lg" onClick={stopCameraScan}>
                <CameraOff className="h-4 w-4" />
                Stop Scanner
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-[#F28B35]" />
            Manual Token / URL Lookup
          </CardTitle>
          <CardDescription>
            Paste a scanned QR URL or machine QR token if camera access is blocked.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qr-token">QR Token or Machine Tag URL</Label>
              <Input
                id="qr-token"
                placeholder="Paste /machine/<token> or token string"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" size="lg">
              <Search className="h-4 w-4" />
              Resolve Machine
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
