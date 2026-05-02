"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type PlatformActivityPoint = {
  label: string;
  newUsers: number;
  toolUsage: number;
};

type AdminPlatformActivityChartProps = {
  data: readonly PlatformActivityPoint[];
};

function formatCompact(value: number) {
  if (value >= 1000) {
    return `${value / 1000}K`;
  }

  return value.toString();
}

export function AdminPlatformActivityChart({
  data,
}: AdminPlatformActivityChartProps) {
  return (
    <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
      <div className="flex items-center justify-between border-b border-[#1a2238] px-5 py-3.5">
        <div>
          <h2 className="text-[14px] font-bold text-slate-50">
            Platform Activity
          </h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Registrations and tool usage - last 7 days
          </p>
        </div>
        <select className="rounded-[8px] border border-[#25314d] bg-[#111935] px-2.5 py-1.5 text-[11px] text-slate-200 outline-none">
          <option>Last 7 Days</option>
          <option>Last 30 Days</option>
          <option>Last 90 Days</option>
        </select>
      </div>

      <div className="p-4">
        <div className="h-[244px] w-full">
            <LineChart
              data={[...data]}
              responsive
              style={{ width: "100%", height: "100%" }}
              margin={{ top: 12, right: 12, bottom: 4, left: -12 }}
            >
              <CartesianGrid
                stroke="#131c30"
                strokeDasharray="0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#2d4060", fontSize: 10, fontFamily: "monospace" }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={formatCompact}
                tick={{ fill: "#2d4060", fontSize: 10, fontFamily: "monospace" }}
                domain={[0, 4000]}
                width={40}
              />
              <Tooltip
                cursor={{ stroke: "#25314d", strokeWidth: 1 }}
                contentStyle={{
                  background: "#0b1120",
                  border: "1px solid #25314d",
                  borderRadius: 12,
                  boxShadow: "0 14px 34px rgba(0,0,0,0.28)",
                }}
                labelStyle={{ color: "#e2e8f0", fontSize: 12, fontWeight: 700 }}
                itemStyle={{ color: "#cbd5e1", fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey="newUsers"
                name="New Users"
                stroke="#9333ea"
                strokeWidth={2.4}
                dot={{ r: 3, fill: "#9333ea", strokeWidth: 0 }}
                activeDot={{ r: 4, fill: "#c084fc", stroke: "#9333ea" }}
              />
              <Line
                type="monotone"
                dataKey="toolUsage"
                name="Tool Usage"
                stroke="#2563eb"
                strokeWidth={2.2}
                dot={{ r: 2.8, fill: "#2563eb", strokeWidth: 0 }}
                activeDot={{ r: 4, fill: "#60a5fa", stroke: "#2563eb" }}
              />
            </LineChart>
        </div>

        <div className="mt-3 flex justify-center gap-5 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#9333ea]" />
            New Users
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2563eb]" />
            Tool Usage
          </span>
        </div>
      </div>
    </section>
  );
}
