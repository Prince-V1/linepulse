"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Department } from "@/types/database";

export function AdminDepartmentsCard({
  initialDepartments,
}: {
  initialDepartments: Department[];
}) {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to add department");
        return;
      }
      setDepartments((prev) => [...prev, json.department]);
      setName("");
      setCode("");
      toast.success(`Added department ${json.department.code}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#F28B35]" />
          Factory Departments ({departments.length})
        </CardTitle>
        <CardDescription>
          Organize production lines, bays, and maintenance teams
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {departments.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between rounded border border-[#D8DDE2] bg-[#F5F6F4] px-3 py-2 text-xs"
            >
              <span className="font-medium text-[#171A1D]">{d.name}</span>
              <span className="font-mono font-bold text-[#20272D]">{d.code}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreate} className="flex flex-wrap gap-2 border-t border-[#ECEEE9] pt-3">
          <Input
            className="flex-1 min-w-[160px]"
            placeholder="Department name (e.g. Stamping Bay)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            className="w-28"
            placeholder="Code (STAMP)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
          />
          <Button type="submit" size="sm" variant="accent" disabled={saving}>
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
