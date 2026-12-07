"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LinePulse error boundary:", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="flex flex-col items-center py-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#D84D4D]/12 text-[#D84D4D]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#171A1D]">
            Something went wrong loading this view
          </h2>
          <p className="mt-1 text-xs text-[#5C6670]">
            {error.message || "An unexpected server or database error occurred."}
          </p>
          <Button onClick={reset} variant="accent" className="mt-5">
            <RotateCcw className="h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
