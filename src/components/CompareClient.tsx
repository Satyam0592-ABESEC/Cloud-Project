"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Database,
  GitCompareArrows,
  Loader2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EstimateResponse, WorkloadInput } from "@/lib/calculator";
import { formatCompactInr, formatDateTime, formatInr } from "@/lib/format";

interface SavedScenario {
  id: string;
  name: string;
  inputJson: WorkloadInput;
  resultJson: EstimateResponse;
  createdAt: string;
}

export function CompareClient() {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "loaded"; scenarios: SavedScenario[] }
    | { status: "unconfigured"; message: string }
    | { status: "error"; message: string }
  >({ status: "loading" });

  const [selectedA, setSelectedA] = useState<string>("");
  const [selectedB, setSelectedB] = useState<string>("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/scenarios");
        const data = await res.json();
        if (!active) return;

        if (res.status === 503) {
          setState({
            status: "unconfigured",
            message:
              data?.error ||
              "Database not configured. Set DATABASE_URL in your environment variables.",
          });
          return;
        }
        if (!res.ok) {
          setState({
            status: "error",
            message: data?.error || "Failed to load saved scenarios.",
          });
          return;
        }

        const list = Array.isArray(data) ? (data as SavedScenario[]) : [];
        setState({ status: "loaded", scenarios: list });
        if (list.length >= 1) setSelectedA(list[0].id);
        if (list.length >= 2) setSelectedB(list[1].id);
        else if (list.length === 1) setSelectedB(list[0].id);
      } catch {
        if (!active) return;
        setState({
          status: "error",
          message: "Network error while fetching saved scenarios.",
        });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const scenarioA = useMemo(
    () =>
      state.status === "loaded"
        ? state.scenarios.find((s) => s.id === selectedA) ?? null
        : null,
    [state, selectedA],
  );

  const scenarioB = useMemo(
    () =>
      state.status === "loaded"
        ? state.scenarios.find((s) => s.id === selectedB) ?? null
        : null,
    [state, selectedB],
  );

  const chartData = useMemo(() => {
    if (!scenarioA || !scenarioB) return [];
    const labelA = `A: ${scenarioA.name}`;
    const labelB = `B: ${scenarioB.name}`;
    return [
      {
        metric: "On-Demand IaaS",
        [labelA]: scenarioA.resultJson.costs.onDemandIaas.total,
        [labelB]: scenarioB.resultJson.costs.onDemandIaas.total,
      },
      {
        metric: "Reserved IaaS",
        [labelA]: scenarioA.resultJson.costs.reservedIaas.total,
        [labelB]: scenarioB.resultJson.costs.reservedIaas.total,
      },
      {
        metric: "Mixed IaaS",
        [labelA]: scenarioA.resultJson.costs.mixedIaas.total,
        [labelB]: scenarioB.resultJson.costs.mixedIaas.total,
      },
      {
        metric: "PaaS",
        [labelA]: scenarioA.resultJson.costs.paas.total,
        [labelB]: scenarioB.resultJson.costs.paas.total,
      },
      {
        metric: "SaaS",
        [labelA]: scenarioA.resultJson.costs.saas.total,
        [labelB]: scenarioB.resultJson.costs.saas.total,
      },
      {
        metric: "On-Premise",
        [labelA]: scenarioA.resultJson.costs.onPremise.total,
        [labelB]: scenarioB.resultJson.costs.onPremise.total,
      },
    ];
  }, [scenarioA, scenarioB]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <GitCompareArrows className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Compare Scenarios
          </h1>
          <p className="text-sm text-slate-600">
            Put any two saved cloud scenarios side by side across cost, architecture, and elasticity.
          </p>
        </div>
      </div>

      {state.status === "loading" && (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm text-slate-600">Fetching saved scenarios…</p>
        </div>
      )}

      {state.status === "unconfigured" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <Database className="mx-auto h-10 w-10 text-amber-600" />
          <h2 className="mt-3 text-lg font-bold text-amber-950">
            Database Not Configured (503)
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-amber-900/85">
            {state.message} Set a PostgreSQL{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
              DATABASE_URL
            </code>{" "}
            (Neon or Supabase) to save and compare scenarios.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Calculator className="h-4 w-4" />
            Go to Estimator
          </Link>
        </div>
      )}

      {state.status === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-600" />
          <h2 className="mt-3 text-lg font-bold text-red-950">
            Unable to Load Scenarios
          </h2>
          <p className="mt-2 text-sm text-red-800">{state.message}</p>
        </div>
      )}

      {state.status === "loaded" && state.scenarios.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <GitCompareArrows className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No saved scenarios yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Run an estimate in the Estimator and click{" "}
            <strong>Save &amp; Get Shareable URL</strong> to compare scenarios here.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Open Estimator
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {state.status === "loaded" && state.scenarios.length > 0 && (
        <div className="space-y-6">
          {/* Selectors */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
            <div>
              <label
                htmlFor="select-scenario-a"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-indigo-700"
              >
                Scenario A
              </label>
              <select
                id="select-scenario-a"
                value={selectedA}
                onChange={(e) => setSelectedA(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {state.scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatDateTime(s.createdAt)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="select-scenario-b"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-emerald-700"
              >
                Scenario B
              </label>
              <select
                id="select-scenario-b"
                value={selectedB}
                onChange={(e) => setSelectedB(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                {state.scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({formatDateTime(s.createdAt)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {scenarioA && scenarioB && (
            <>
              {/* Grouped Bar Chart */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="mb-4 text-base font-semibold text-slate-900">
                  Monthly Cost Breakdown (INR ₹)
                </h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 8, right: 16, left: 6, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="metric"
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
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                      <Bar
                        dataKey={`A: ${scenarioA.name}`}
                        fill="#4f46e5"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey={`B: ${scenarioB.name}`}
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Side-by-Side Comparison Table */}
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5 text-left">Metric</th>
                        <th className="px-5 py-3.5 text-left text-indigo-700">
                          A: {scenarioA.name}
                        </th>
                        <th className="px-5 py-3.5 text-left text-emerald-700">
                          B: {scenarioB.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">Users</td>
                        <td className="px-5 py-3 font-mono">{scenarioA.inputJson.users.toLocaleString("en-IN")}</td>
                        <td className="px-5 py-3 font-mono">{scenarioB.inputJson.users.toLocaleString("en-IN")}</td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">Storage / Data-Out</td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioA.inputJson.storageGb} GB / {scenarioA.inputJson.dataOutGb} GB
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioB.inputJson.storageGb} GB / {scenarioB.inputJson.dataOutGb} GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">VM Size</td>
                        <td className="px-5 py-3 capitalize">{scenarioA.inputJson.selectedVmSize}</td>
                        <td className="px-5 py-3 capitalize">{scenarioB.inputJson.selectedVmSize}</td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">OS Control / On Campus</td>
                        <td className="px-5 py-3">
                          {scenarioA.inputJson.needsOsControl ? "Yes" : "No"} /{" "}
                          {scenarioA.inputJson.mustStayOnCampus ? "Yes" : "No"}
                        </td>
                        <td className="px-5 py-3">
                          {scenarioB.inputJson.needsOsControl ? "Yes" : "No"} /{" "}
                          {scenarioB.inputJson.mustStayOnCampus ? "Yes" : "No"}
                        </td>
                      </tr>
                      <tr className="bg-slate-50/70">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          Recommended Model
                        </td>
                        <td className="px-5 py-3 font-semibold text-indigo-700">
                          {scenarioA.resultJson.recommendation.serviceModel} ·{" "}
                          {scenarioA.resultJson.recommendation.deploymentModel}
                        </td>
                        <td className="px-5 py-3 font-semibold text-emerald-700">
                          {scenarioB.resultJson.recommendation.serviceModel} ·{" "}
                          {scenarioB.resultJson.recommendation.deploymentModel}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">
                          Cheapest Cloud Monthly Cost
                        </td>
                        <td className="px-5 py-3 font-mono font-bold text-slate-900">
                          {formatInr(scenarioA.resultJson.costs.cheapestCloudOption.total)}{" "}
                          <span className="font-sans text-xs font-normal text-slate-500">
                            ({scenarioA.resultJson.costs.cheapestCloudOption.label})
                          </span>
                        </td>
                        <td className="px-5 py-3 font-mono font-bold text-slate-900">
                          {formatInr(scenarioB.resultJson.costs.cheapestCloudOption.total)}{" "}
                          <span className="font-sans text-xs font-normal text-slate-500">
                            ({scenarioB.resultJson.costs.cheapestCloudOption.label})
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">
                          Over-Provisioning Waste
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioA.resultJson.elasticity.summary.overProvisioningWastePercent.toFixed(1)}%
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioB.resultJson.elasticity.summary.overProvisioningWastePercent.toFixed(1)}%
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">
                          Monthly Money Saved by Scaling
                        </td>
                        <td className="px-5 py-3 font-mono text-emerald-700">
                          {formatInr(scenarioA.resultJson.elasticity.summary.moneySavedByScaling)}
                        </td>
                        <td className="px-5 py-3 font-mono text-emerald-700">
                          {formatInr(scenarioB.resultJson.elasticity.summary.moneySavedByScaling)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">
                          SLA Breach Hours
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioA.resultJson.elasticity.summary.slaBreachHours.length} / 24
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioB.resultJson.elasticity.summary.slaBreachHours.length} / 24
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-medium text-slate-700">
                          Break-Even Month (On-Premise)
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioA.resultJson.breakEven.breakEvenMonth !== null
                            ? `Month ${scenarioA.resultJson.breakEven.breakEvenMonth}`
                            : "Not in 48 mo"}
                        </td>
                        <td className="px-5 py-3 font-mono">
                          {scenarioB.resultJson.breakEven.breakEvenMonth !== null
                            ? `Month ${scenarioB.resultJson.breakEven.breakEvenMonth}`
                            : "Not in 48 mo"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}
