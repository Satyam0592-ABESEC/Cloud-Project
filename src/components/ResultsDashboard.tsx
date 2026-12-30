"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Cpu,
  Gauge,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResponse } from "@/lib/calculator";
import { formatCompactInr, formatHour, formatInr } from "@/lib/format";

interface ResultsDashboardProps {
  scenarioName: string;
  result: EstimateResponse;
  actions?: ReactNode;
}

const DEPLOYMENT_STYLES: Record<string, string> = {
  Public: "bg-sky-500/20 text-sky-100 ring-sky-300/30",
  Private: "bg-violet-500/20 text-violet-100 ring-violet-300/30",
  Hybrid: "bg-amber-500/20 text-amber-100 ring-amber-300/30",
  Community: "bg-emerald-500/20 text-emerald-100 ring-emerald-300/30",
};

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: { isSlaBreach?: boolean };
}

function BreachAwareDot({ cx, cy, payload }: DotProps) {
  if (cx === undefined || cy === undefined) return null;
  if (!payload?.isSlaBreach) {
    return (
      <circle cx={cx} cy={cy} r={2.5} fill="#059669" stroke="#ffffff" strokeWidth={1} />
    );
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={6} fill="#ef4444" fillOpacity={0.22} />
      <circle cx={cx} cy={cy} r={3.5} fill="#dc2626" stroke="#ffffff" strokeWidth={1.5} />
    </g>
  );
}

export function ResultsDashboard({
  scenarioName,
  result,
  actions,
}: ResultsDashboardProps) {
  const { recommendation, costs, elasticity, breakEven } = result;

  const costRows = [
    {
      key: "onDemandIaas",
      label: "On-Demand IaaS",
      sublabel: `${costs.onDemandIaas.vmName} · Peak ${costs.onDemandIaas.peakInstances} VMs`,
      compute: costs.onDemandIaas.compute,
      storage: costs.onDemandIaas.storage,
      transfer: costs.onDemandIaas.transfer,
      total: costs.onDemandIaas.total,
      isCheapestCloud: costs.cheapestCloudOption.key === "onDemandIaas",
      badge: undefined as string | undefined,
    },
    {
      key: "reservedIaas",
      label: "Reserved IaaS",
      sublabel: `${costs.reservedIaas.fixedInstances} VMs × ${costs.hoursPerMonth} hrs (${Math.round(costs.reservedIaas.discountApplied * 100)}% off)`,
      compute: costs.reservedIaas.compute,
      storage: costs.reservedIaas.storage,
      transfer: costs.reservedIaas.transfer,
      total: costs.reservedIaas.total,
      isCheapestCloud: costs.cheapestCloudOption.key === "reservedIaas",
      badge: undefined as string | undefined,
    },
    {
      key: "mixedIaas",
      label: "Mixed IaaS Plan",
      sublabel: `Bonus · Optimal Reserved Base + On-Demand Burst`,
      compute: costs.mixedIaas.compute,
      storage: costs.mixedIaas.storage,
      transfer: costs.mixedIaas.transfer,
      total: costs.mixedIaas.total,
      isCheapestCloud: costs.cheapestCloudOption.key === "mixedIaas",
      badge: `${costs.mixedIaas.reservedBaseCount} Reserved Base`,
    },
    {
      key: "paas",
      label: "PaaS",
      sublabel: `${costs.paas.name} · Peak ${costs.paas.peakInstances} instances`,
      compute: costs.paas.compute,
      storage: costs.paas.storage,
      transfer: costs.paas.transfer,
      total: costs.paas.total,
      isCheapestCloud: costs.cheapestCloudOption.key === "paas",
      badge: undefined as string | undefined,
    },
    {
      key: "saas",
      label: "SaaS",
      sublabel: `${costs.saas.users.toLocaleString("en-IN")} users × ${formatInr(costs.saas.pricePerUserMonth)}/mo`,
      compute: costs.saas.compute,
      storage: costs.saas.storage,
      transfer: costs.saas.transfer,
      total: costs.saas.total,
      isCheapestCloud: costs.cheapestCloudOption.key === "saas",
      badge: undefined as string | undefined,
    },
    {
      key: "onPremise",
      label: "On-Premise",
      sublabel: `${costs.onPremise.serverCount} server(s) amortized over ${costs.onPremise.amortizeMonths} mo`,
      compute: costs.onPremise.compute,
      storage: costs.onPremise.storage,
      transfer: costs.onPremise.transfer,
      total: costs.onPremise.total,
      isCheapestCloud: false,
      badge: "Capex + Upkeep",
    },
  ];

  const stackedChartData = costRows.map((row) => ({
    name:
      row.key === "onDemandIaas"
        ? "On-Demand"
        : row.key === "reservedIaas"
          ? "Reserved"
          : row.key === "mixedIaas"
            ? "Mixed IaaS"
            : row.label,
    Compute: row.compute,
    Storage: row.storage,
    Transfer: row.transfer,
  }));

  const elasticityChartData = elasticity.hourly.map((point) => ({
    ...point,
    hourLabel: formatHour(point.hour),
  }));

  const breakEvenChartData = breakEven.months.map((pt) => ({
    month: pt.month,
    monthLabel: `M${pt.month}`,
    "On-Premise": pt.onPremiseCumulative,
    [breakEven.cheapestCloudLabel]: pt.cloudCumulative,
  }));

  const hasBreaches = elasticity.summary.slaBreachHours.length > 0;

  return (
    <div className="space-y-6">
      {/* Print-only report title */}
      <div className="print-only hidden border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold text-slate-900">
          CloudWise Cost &amp; Architecture Report — {scenarioName}
        </h1>
        <p className="text-xs text-slate-600">
          ABES Engineering College · Problem 2 · Currency: INR (₹) · {costs.hoursPerMonth} hrs/month
        </p>
      </div>

      {/* 1. Recommendation Banner */}
      <section className="print-card overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white shadow-lg shadow-slate-900/10">
        <div className="p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100 ring-1 ring-white/15">
                <Sparkles className="h-3.5 w-3.5" />
                Recommended Architecture
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {recommendation.serviceModel}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                    DEPLOYMENT_STYLES[recommendation.deploymentModel] ??
                    "bg-white/15 text-white ring-white/25"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {recommendation.deploymentModel} Cloud
                </span>
              </div>
              <p className="text-sm text-indigo-100/90">
                Best-fit plan:{" "}
                <span className="font-semibold text-white">
                  {recommendation.recommendedPlanLabel}
                </span>
                {" · "}Peak {recommendation.peakRps} req/s · Avg{" "}
                {recommendation.averageRps} req/s · Spike Ratio{" "}
                {recommendation.spikeRatio}×
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15 lg:items-end">
              <span className="text-[11px] font-medium uppercase tracking-wider text-indigo-200">
                Estimated Monthly Cost
              </span>
              <span className="mt-0.5 text-2xl font-bold tracking-tight text-white">
                {formatInr(recommendation.estimatedMonthlyCost)}
              </span>
              <span className="text-[11px] text-indigo-200/90">
                Cheapest cloud: {costs.cheapestCloudOption.label}
              </span>
            </div>
          </div>

          <ul className="mt-5 space-y-2 border-t border-white/10 pt-4">
            {recommendation.reasons.map((reason, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-indigo-50/95"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>

          {actions && (
            <div className="no-print mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
              {actions}
            </div>
          )}
        </div>
      </section>

      {/* 2. Monthly Cost Comparison */}
      <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Monthly Cost Comparison
              </h3>
              <p className="text-xs text-slate-500">
                30-day billing cycle ({costs.hoursPerMonth} hrs) · Storage{" "}
                {costs.storageGb.toLocaleString("en-IN")} GB · Egress{" "}
                {costs.dataOutGb.toLocaleString("en-IN")} GB
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
            Cheapest Cloud: {costs.cheapestCloudOption.label} (
            {formatInr(costs.cheapestCloudOption.total)})
          </span>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Service / Pricing Model</th>
                <th className="px-4 py-3 text-right">Compute</th>
                <th className="px-4 py-3 text-right">Storage</th>
                <th className="px-4 py-3 text-right">Data Transfer</th>
                <th className="px-4 py-3 text-right">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {costRows.map((row) => (
                <tr
                  key={row.key}
                  className={`transition-colors ${
                    row.isCheapestCloud
                      ? "bg-indigo-50/60"
                      : "hover:bg-slate-50/80"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {row.label}
                      </span>
                      {row.badge && (
                        <span className="inline-flex items-center rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          {row.badge}
                        </span>
                      )}
                      {row.isCheapestCloud && (
                        <span className="inline-flex items-center rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Cheapest Cloud
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{row.sublabel}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-700">
                    {formatInr(row.compute)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-700">
                    {formatInr(row.storage)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-slate-700">
                    {formatInr(row.transfer)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold text-slate-900">
                    {formatInr(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-2.5 text-xs text-slate-500">{costs.onPremise.note}</p>

        {/* Stacked Bar Chart */}
        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stackedChartData}
              margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactInr(Number(v))}
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => formatInr(Number(value ?? 0))}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <Bar dataKey="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="Transfer" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3. Elasticity Simulator */}
      <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Cpu className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              24-Hour Elasticity Simulator
            </h3>
            <p className="text-xs text-slate-500">
              {elasticity.vmName} · Target utilisation{" "}
              {Math.round(elasticity.targetUtilisation * 100)}% ·{" "}
              {elasticity.scaleUpDelayHours}-hour scale-up delay
            </p>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Over-Provisioning Waste</span>
              <Gauge className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {elasticity.summary.overProvisioningWastePercent.toFixed(1)}%
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {elasticity.summary.totalNeededInstanceHours} needed vs{" "}
              {elasticity.summary.totalFixedPeakInstanceHours} fixed-peak inst-hrs/day
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Monthly Saved by Scaling</span>
              <PiggyBank className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">
              {formatInr(elasticity.summary.moneySavedByScaling)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatInr(elasticity.summary.elasticMonthlyCompute)} elastic vs{" "}
              {formatInr(elasticity.summary.fixedPeakMonthlyCompute)} fixed peak
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              hasBreaches
                ? "border-red-200 bg-red-50/70"
                : "border-emerald-200 bg-emerald-50/70"
            }`}
          >
            <div
              className={`flex items-center justify-between text-xs font-medium ${
                hasBreaches ? "text-red-700" : "text-emerald-700"
              }`}
            >
              <span>SLA Breach Hours</span>
              {hasBreaches ? (
                <AlertTriangle className="h-4 w-4 text-red-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <p
              className={`mt-2 text-2xl font-bold tracking-tight ${
                hasBreaches ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {elasticity.summary.slaBreachHours.length} / 24 hrs
            </p>
            <p
              className={`mt-1 text-xs ${
                hasBreaches ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {hasBreaches
                ? "Active instances lagged behind sudden traffic spikes"
                : "Active instances kept pace across all 24 hours"}
            </p>
          </div>
        </div>

        {/* Composed Elasticity Chart */}
        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={elasticityChartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="hourLabel"
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
                interval={1}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fill: "#64748b", fontSize: 11 },
                }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                  fontSize: "12px",
                }}
                formatter={(value, name) => [value ?? 0, name]}
                labelFormatter={(label, payload) => {
                  const pt = payload?.[0]?.payload as
                    | { rps?: number; isSlaBreach?: boolean }
                    | undefined;
                  const status = pt?.isSlaBreach ? " · SLA BREACH" : "";
                  return `Hour ${label} (${pt?.rps ?? 0} req/s)${status}`;
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <Line
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
              <Line
                type="stepAfter"
                dataKey="neededInstances"
                name="Needed Instances"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#4f46e5" }}
              />
              <Line
                type="stepAfter"
                dataKey="activeInstances"
                name="Active (1-hr delay)"
                stroke="#059669"
                strokeWidth={2.5}
                dot={<BreachAwareDot />}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Hours list */}
        <div
          className={`mt-4 flex flex-wrap items-center gap-2 rounded-xl border px-4 py-3 text-xs ${
            hasBreaches
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {hasBreaches ? (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <span className="font-semibold">SLA breach hour(s):</span>
              {elasticity.summary.slaBreachHours.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center rounded-md bg-red-600/10 px-2 py-0.5 font-mono font-semibold text-red-700 ring-1 ring-red-300"
                >
                  {formatHour(h)}
                </span>
              ))}
              <span className="text-red-700/80">
                (red markers on chart indicate active &lt; needed capacity)
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-medium">
                Zero SLA breaches across the 24-hour cycle with the{" "}
                {elasticity.scaleUpDelayHours}-hour scale-up delay.
              </span>
            </>
          )}
        </div>
      </section>

      {/* 4. Bonus Break-Even Chart */}
      <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                48-Month On-Premise vs Cloud Break-Even
              </h3>
              <p className="text-xs text-slate-500">
                Cumulative On-Premise ({breakEven.onPremServerCount} server(s),{" "}
                {formatInr(breakEven.onPremCapex)} capex +{" "}
                {formatInr(breakEven.onPremMonthlyUpkeep)}/mo upkeep) vs{" "}
                {breakEven.cheapestCloudLabel} (
                {formatInr(breakEven.cheapestCloudMonthlyCost)}/mo)
              </p>
            </div>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ${
              breakEven.breakEvenMonth !== null
                ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                : "bg-slate-100 text-slate-700 ring-slate-200"
            }`}
          >
            {breakEven.breakEvenMonth !== null
              ? `Break-even at Month ${breakEven.breakEvenMonth}`
              : "Not reached within 48 months"}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEvenChartData}
              margin={{ top: 10, right: 20, left: 6, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                tickFormatter={(m) => `M${m}`}
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
                interval={5}
              />
              <YAxis
                tickFormatter={(v) => formatCompactInr(Number(v))}
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(m) => `Month ${m}`}
                formatter={(value) => formatInr(Number(value ?? 0))}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.1)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              {breakEven.breakEvenMonth !== null && (
                <ReferenceLine
                  x={breakEven.breakEvenMonth}
                  stroke="#4f46e5"
                  strokeDasharray="4 4"
                  label={{
                    value: `Break-even (M${breakEven.breakEvenMonth})`,
                    position: "top",
                    fill: "#4338ca",
                    fontSize: 11,
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="On-Premise"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey={breakEven.cheapestCloudLabel}
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
