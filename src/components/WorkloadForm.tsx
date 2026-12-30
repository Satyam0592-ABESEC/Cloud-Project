"use client";

import { useState } from "react";
import {
  Activity,
  AlertCircle,
  Building2,
  Calculator,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Terminal,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { CLOUD_CONFIG, type VmSizeKey } from "@/config/cloudConfig";
import type { WorkloadInput } from "@/lib/calculator";
import { formatHour, formatInr } from "@/lib/format";
import { WORKLOAD_TEMPLATES, type WorkloadTemplate } from "@/lib/templates";

interface WorkloadFormProps {
  value: WorkloadInput;
  onChange: (next: WorkloadInput) => void;
  onSubmit: (input: WorkloadInput) => void;
  loading: boolean;
  errorMessages: string[];
}

const VM_KEYS = Object.keys(CLOUD_CONFIG.vmSizes) as VmSizeKey[];

function ToggleSwitch({
  id,
  label,
  description,
  checked,
  onChange,
  icon: Icon,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  icon: typeof Terminal;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
        checked
          ? "border-indigo-300 bg-indigo-50/70"
          : "border-slate-200 bg-white hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            checked
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <span className="block text-sm font-medium text-slate-900">{label}</span>
          <span className="block text-xs text-slate-500">{description}</span>
        </div>
      </div>
      <div className="relative shrink-0">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <div className="h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2" />
        <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
      </div>
    </label>
  );
}

export function WorkloadForm({
  value,
  onChange,
  onSubmit,
  loading,
  errorMessages,
}: WorkloadFormProps) {
  const [curveExpanded, setCurveExpanded] = useState(true);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    WORKLOAD_TEMPLATES[0].id,
  );

  const maxRps = Math.max(...value.hourlyRps, 200);
  const sliderMax = Math.max(2000, Math.ceil((maxRps * 1.25) / 100) * 100);

  const sparklineData = value.hourlyRps.map((rps, hour) => ({
    hour,
    label: formatHour(hour),
    rps,
  }));

  const applyTemplate = (tpl: WorkloadTemplate) => {
    setActiveTemplateId(tpl.id);
    const next: WorkloadInput = {
      name: tpl.name,
      users: tpl.users,
      hourlyRps: [...tpl.hourlyRps],
      storageGb: tpl.storageGb,
      dataOutGb: tpl.dataOutGb,
      needsOsControl: tpl.needsOsControl,
      mustStayOnCampus: tpl.mustStayOnCampus,
      selectedVmSize: tpl.selectedVmSize,
    };
    onChange(next);
    onSubmit(next);
  };

  const updateHour = (hour: number, raw: number) => {
    const safe = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
    const nextHourly = [...value.hourlyRps];
    nextHourly[hour] = safe;
    onChange({ ...value, hourlyRps: nextHourly });
  };

  const scaleCurve = (factor: number) => {
    const nextHourly = value.hourlyRps.map((rps) =>
      Math.max(0, Math.round(rps * factor)),
    );
    onChange({ ...value, hourlyRps: nextHourly });
  };

  const resetCurve = () => {
    const match =
      WORKLOAD_TEMPLATES.find((t) => t.id === activeTemplateId) ??
      WORKLOAD_TEMPLATES[0];
    onChange({ ...value, hourlyRps: [...match.hourlyRps] });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="no-print space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <SlidersHorizontal className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Workload Configuration
          </h2>
          <p className="text-xs text-slate-500">
            Pick a preset or fine-tune every parameter
          </p>
        </div>
      </div>

      {/* Quick templates */}
      <div>
        <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick Templates
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const active = activeTemplateId === tpl.id && value.name === tpl.name;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`group rounded-xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? "border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30"
                }`}
              >
                <span className="block text-xs font-semibold text-slate-900">
                  {tpl.name}
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {tpl.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scenario Name */}
      <div>
        <label
          htmlFor="scenario-name"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          Scenario Name
        </label>
        <input
          id="scenario-name"
          type="text"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
          placeholder="e.g. ABES Exam Portal"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {/* Core numeric inputs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="users-input"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Active Users
          </label>
          <input
            id="users-input"
            type="number"
            min={0}
            step={1}
            value={value.users}
            onChange={(e) =>
              onChange({
                ...value,
                users: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
              })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label
            htmlFor="storage-input"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Storage (GB)
          </label>
          <input
            id="storage-input"
            type="number"
            min={0}
            step={1}
            value={value.storageGb}
            onChange={(e) =>
              onChange({
                ...value,
                storageGb:
                  e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
              })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div>
          <label
            htmlFor="egress-input"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Data-Out (GB)
          </label>
          <input
            id="egress-input"
            type="number"
            min={0}
            step={1}
            value={value.dataOutGb}
            onChange={(e) =>
              onChange({
                ...value,
                dataOutGb:
                  e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
              })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* VM Size Selector */}
      <div>
        <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Server className="h-3.5 w-3.5" />
          IaaS VM Size
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {VM_KEYS.map((key) => {
            const spec = CLOUD_CONFIG.vmSizes[key];
            const selected = value.selectedVmSize === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ ...value, selectedVmSize: key })}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                  selected
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                    : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40"
                }`}
              >
                <span className="block text-xs font-bold capitalize">{key}</span>
                <span
                  className={`mt-0.5 block text-[11px] font-mono ${
                    selected ? "text-indigo-100" : "text-slate-600"
                  }`}
                >
                  {formatInr(spec.pricePerHour)}/hr · {spec.capacityRps} rps
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5">
        <ToggleSwitch
          id="needs-os-control"
          label="Needs OS-level control"
          description="Forces IaaS for custom kernel, packages, or networking"
          checked={value.needsOsControl}
          onChange={(checked) => onChange({ ...value, needsOsControl: checked })}
          icon={Terminal}
        />
        <ToggleSwitch
          id="must-stay-on-campus"
          label="Data must stay on campus"
          description="Steers deployment toward Private or Hybrid cloud"
          checked={value.mustStayOnCampus}
          onChange={(checked) => onChange({ ...value, mustStayOnCampus: checked })}
          icon={Building2}
        />
      </div>

      {/* 24-Hour Traffic Curve Editor */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
              24-Hour Traffic Curve (req/s)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scaleCurve(1.5)}
              title="Multiply all hours by 1.5x"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
            >
              <Zap className="h-3 w-3" />
              1.5×
            </button>
            <button
              type="button"
              onClick={resetCurve}
              title="Reset curve to selected template"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setCurveExpanded((p) => !p)}
              className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
              aria-label={curveExpanded ? "Collapse hourly editor" : "Expand hourly editor"}
            >
              {curveExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Mini Sparkline Preview */}
        <div className="mt-3 h-20 w-full rounded-lg bg-white px-2 py-1 ring-1 ring-slate-200/70">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sparklineData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="hour" hide />
              <Tooltip
                labelFormatter={(_, payload) =>
                  `Hour ${payload?.[0]?.payload?.label ?? ""}`
                }
                formatter={(val) => [`${val ?? 0} req/s`, "Load"]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  fontSize: "11px",
                  padding: "4px 8px",
                }}
              />
              <Bar dataKey="rps" fill="#6366f1" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {curveExpanded && (
          <div className="mt-3 grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {value.hourlyRps.map((rps, hour) => (
              <div
                key={hour}
                className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/80"
              >
                <span className="w-10 shrink-0 font-mono text-[11px] font-medium text-slate-500">
                  {formatHour(hour)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={sliderMax}
                  step={5}
                  value={rps}
                  aria-label={`RPS at hour ${hour}`}
                  onChange={(e) => updateHour(hour, Number(e.target.value))}
                  className="cw-slider h-1.5 min-w-0 flex-1 cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  value={rps}
                  aria-label={`Numeric RPS at hour ${hour}`}
                  onChange={(e) =>
                    updateHour(hour, e.target.value === "" ? 0 : Number(e.target.value))
                  }
                  className="w-16 shrink-0 rounded-md border border-slate-200 px-1.5 py-0.5 text-right font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inline validation errors */}
      {errorMessages.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <div className="flex items-center gap-1.5 font-semibold text-red-900">
            <AlertCircle className="h-4 w-4 text-red-600" />
            Please check your inputs
          </div>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {errorMessages.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Calculating estimate…
          </>
        ) : (
          <>
            <Calculator className="h-4 w-4" />
            Estimate Cloud Costs
          </>
        )}
      </button>
    </form>
  );
}
