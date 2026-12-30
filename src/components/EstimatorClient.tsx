"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Printer,
  Sparkles,
} from "lucide-react";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { WorkloadForm } from "@/components/WorkloadForm";
import type { EstimateResponse, WorkloadInput } from "@/lib/calculator";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

function templateToInput(): WorkloadInput {
  const tpl = WORKLOAD_TEMPLATES[0];
  return {
    name: tpl.name,
    users: tpl.users,
    hourlyRps: [...tpl.hourlyRps],
    storageGb: tpl.storageGb,
    dataOutGb: tpl.dataOutGb,
    needsOsControl: tpl.needsOsControl,
    mustStayOnCampus: tpl.mustStayOnCampus,
    selectedVmSize: tpl.selectedVmSize,
  };
}

export function EstimatorClient() {
  const [formInput, setFormInput] = useState<WorkloadInput>(templateToInput);
  const [lastEstimatedInput, setLastEstimatedInput] =
    useState<WorkloadInput | null>(null);
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessages, setErrorMessages] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<
    | { kind: "saved"; id: string; shareUrl: string; fullUrl: string }
    | { kind: "warning"; message: string }
    | { kind: "error"; message: string }
    | null
  >(null);
  const [copied, setCopied] = useState(false);

  const runEstimate = useCallback(async (input: WorkloadInput) => {
    setLoading(true);
    setErrorMessages([]);
    setSaveFeedback(null);
    setCopied(false);

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = await res.json();
      if (!res.ok) {
        const details = Array.isArray(data?.details)
          ? (data.details as string[])
          : [data?.error || "Failed to estimate cloud costs."];
        setErrorMessages(details);
        return;
      }

      setResult(data as EstimateResponse);
      setLastEstimatedInput({ ...input, hourlyRps: [...input.hourlyRps] });
    } catch {
      setErrorMessages([
        "Network error while contacting /api/estimate. Please try again.",
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initialInput = templateToInput();

    async function loadInitial() {
      try {
        const res = await fetch("/api/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(initialInput),
        });
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          const details = Array.isArray(data?.details)
            ? (data.details as string[])
            : [data?.error || "Failed to estimate cloud costs."];
          setErrorMessages(details);
          return;
        }

        setResult(data as EstimateResponse);
        setLastEstimatedInput({
          ...initialInput,
          hourlyRps: [...initialInput.hourlyRps],
        });
      } catch {
        if (!active) return;
        setErrorMessages([
          "Network error while contacting /api/estimate. Please try again.",
        ]);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveScenario = async () => {
    const targetInput = lastEstimatedInput ?? formInput;
    setSaving(true);
    setSaveFeedback(null);
    setCopied(false);

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: targetInput }),
      });

      const data = await res.json();
      if (res.status === 503) {
        setSaveFeedback({
          kind: "warning",
          message:
            data?.error ||
            "Database not configured. Set DATABASE_URL in your environment variables to save and share scenarios.",
        });
        return;
      }

      if (!res.ok) {
        setSaveFeedback({
          kind: "error",
          message: data?.error || "Unable to save scenario right now.",
        });
        return;
      }

      const sharePath = String(data.shareUrl || `/scenario/${data.id}`);
      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${sharePath}`
          : sharePath;

      setSaveFeedback({
        kind: "saved",
        id: String(data.id),
        shareUrl: sharePath,
        fullUrl,
      });
    } catch {
      setSaveFeedback({
        kind: "error",
        message: "Network error while saving scenario. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="print-container mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Page Hero Header */}
      <div className="no-print mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Cloud Cost &amp; Architecture Advisor
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Model your workload, pick the right cloud
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Compare IaaS (On-Demand, Reserved &amp; Mixed), PaaS, SaaS, and On-Premise
            in INR, simulate 1-hour auto-scaling delay, and plan 48-month break-even.
          </p>
        </div>
      </div>

      {/* Main Responsive Split Grid */}
      <div className="print-full-grid grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
          <WorkloadForm
            value={formInput}
            onChange={setFormInput}
            onSubmit={(next) => void runEstimate(next)}
            loading={loading}
            errorMessages={errorMessages}
          />
        </div>

        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          {/* Save/Share Feedback Banner */}
          {saveFeedback?.kind === "saved" && (
            <div className="no-print flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="font-semibold">Scenario saved &amp; ready to share</p>
                <p className="mt-0.5 truncate font-mono text-xs text-emerald-800">
                  {saveFeedback.fullUrl}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyShareUrl(saveFeedback.fullUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/60"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
                <Link
                  href={saveFeedback.shareUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Open Scenario
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          {saveFeedback?.kind === "warning" && (
            <div className="no-print flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Persistence unavailable (503)</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  {saveFeedback.message} Configure a PostgreSQL{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    DATABASE_URL
                  </code>{" "}
                  (e.g., Neon or Supabase) to enable saving and shareable links.
                </p>
              </div>
            </div>
          )}

          {saveFeedback?.kind === "error" && (
            <div className="no-print flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{saveFeedback.message}</span>
            </div>
          )}

          {result ? (
            <ResultsDashboard
              scenarioName={lastEstimatedInput?.name ?? formInput.name}
              result={result}
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => void handleSaveScenario()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-indigo-950 shadow-sm transition-colors hover:bg-indigo-50 disabled:opacity-60"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BookmarkPlus className="h-4 w-4" />
                    )}
                    Save &amp; Get Shareable URL
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    <Printer className="h-4 w-4" />
                    Export PDF Report
                  </button>
                </>
              }
            />
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              {loading ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Computing cost models, elasticity simulation &amp; break-even…
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Submit a workload configuration to see recommendations and charts.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
