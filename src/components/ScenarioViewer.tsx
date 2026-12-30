"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Database,
  HardDrive,
  Loader2,
  Printer,
  SearchX,
  Server,
  Upload,
  Users,
} from "lucide-react";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { CLOUD_CONFIG } from "@/config/cloudConfig";
import type { EstimateResponse, WorkloadInput } from "@/lib/calculator";
import { formatDateTime } from "@/lib/format";

interface SavedScenarioPayload {
  id: string;
  name: string;
  inputJson: WorkloadInput;
  resultJson: EstimateResponse;
  createdAt: string;
}

export function ScenarioViewer() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";

  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "loaded"; scenario: SavedScenarioPayload }
    | { status: "unconfigured"; message: string }
    | { status: "not_found" }
    | { status: "error"; message: string }
  >({ status: "loading" });

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function load() {
      setState({ status: "loading" });
      try {
        const res = await fetch(`/api/scenarios/${encodeURIComponent(id)}`);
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
        if (res.status === 404) {
          setState({ status: "not_found" });
          return;
        }
        if (!res.ok) {
          setState({
            status: "error",
            message: data?.error || "Failed to load saved scenario.",
          });
          return;
        }

        setState({ status: "loaded", scenario: data as SavedScenarioPayload });
      } catch {
        if (!active) return;
        setState({
          status: "error",
          message: "Network error while fetching scenario.",
        });
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (state.status === "loading") {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-4xl flex-col items-center justify-center px-4 py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Loading saved scenario…
        </p>
      </div>
    );
  }

  if (state.status === "unconfigured") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <Database className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-xl font-bold text-amber-950">
            Database Not Configured (503)
          </h1>
          <p className="mt-2 text-sm text-amber-900/80">{state.message}</p>
          <p className="mt-2 text-xs text-amber-800">
            Set a PostgreSQL <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">DATABASE_URL</code>{" "}
            in <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code> or Vercel environment settings to view saved scenarios.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Estimator
          </Link>
        </div>
      </div>
    );
  }

  if (state.status === "not_found") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <SearchX className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Scenario Not Found (404)
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            We couldn&apos;t find a saved scenario with ID{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              {id}
            </code>
            .
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Create a New Estimate
          </Link>
        </div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-4 text-xl font-bold text-red-950">
            Unable to Load Scenario
          </h1>
          <p className="mt-2 text-sm text-red-800">{state.message}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Estimator
          </Link>
        </div>
      </div>
    );
  }

  const { scenario } = state;
  const input = scenario.inputJson;
  const vmSpec = CLOUD_CONFIG.vmSizes[input.selectedVmSize];

  return (
    <div className="print-container mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="no-print mb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Estimator
        </Link>
      </div>

      {/* Metadata & Input Summary Header */}
      <div className="print-card mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
              Saved Scenario
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {scenario.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              Saved on {formatDateTime(scenario.createdAt)} · ID:{" "}
              <code className="font-mono text-slate-700">{scenario.id}</code>
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Share Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Printer className="h-4 w-4" />
              Export PDF
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4 lg:grid-cols-6">
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <Users className="h-3 w-3" /> Users
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              {input.users.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <HardDrive className="h-3 w-3" /> Storage
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              {input.storageGb.toLocaleString("en-IN")} GB
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <Upload className="h-3 w-3" /> Data-Out
            </span>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
              {input.dataOutGb.toLocaleString("en-IN")} GB
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-500">
              <Server className="h-3 w-3" /> VM Size
            </span>
            <p className="mt-0.5 text-sm font-semibold capitalize text-slate-900">
              {input.selectedVmSize}{" "}
              <span className="font-mono text-[11px] font-normal text-slate-500">
                ({vmSpec?.capacityRps ?? "—"} rps)
              </span>
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="block text-[11px] text-slate-500">OS Control</span>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {input.needsOsControl ? "Required" : "Not required"}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <span className="block text-[11px] text-slate-500">On Campus</span>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {input.mustStayOnCampus ? "Required" : "Optional"}
            </p>
          </div>
        </div>
      </div>

      <ResultsDashboard
        scenarioName={scenario.name}
        result={scenario.resultJson}
      />
    </div>
  );
}
