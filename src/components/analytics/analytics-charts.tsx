"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CATEGORY_COLORS = [
  "#F28B35",
  "#20272D",
  "#23845B",
  "#D69B32",
  "#D84D4D",
  "#6B7785",
];

export function CategoryDistributionChart({
  data,
}: {
  data: Array<{ category: string; count: number; downtimeMinutes: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-[#5C6670]">
        No failure category records in selected period.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="category"
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={82}
            paddingAngle={2}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.category}
                fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#D8DDE2",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncidentFrequencyChart({
  data,
}: {
  data: Array<{ date: string; incidents: number; downtimeMinutes: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-[#5C6670]">
        No incident trend data in selected range.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E8ECEF" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#5C6670" }}
            axisLine={{ stroke: "#D8DDE2" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#5C6670" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#D8DDE2",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey="incidents"
            name="Incidents"
            stroke="#20272D"
            strokeWidth={2}
            dot={{ r: 3, fill: "#F28B35" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MachineDowntimeBarChart({
  data,
}: {
  data: Array<{
    machineCode: string;
    machineName: string;
    downtimeMinutes: number;
    incidentsCount: number;
  }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-[#5C6670]">
        No machine downtime recorded in selected range.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data.slice(0, 8)}
          margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E8ECEF" vertical={false} />
          <XAxis
            dataKey="machineCode"
            tick={{ fontSize: 11, fill: "#5C6670" }}
            axisLine={{ stroke: "#D8DDE2" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#5C6670" }}
            axisLine={false}
            tickLine={false}
            unit="m"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#D8DDE2",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="downtimeMinutes"
            name="Downtime (min)"
            fill="#20272D"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
