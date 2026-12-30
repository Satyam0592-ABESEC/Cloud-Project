import {
  BookOpen,
  Building2,
  Cpu,
  Gauge,
  IndianRupee,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { CLOUD_CONFIG, type VmSizeKey } from "@/config/cloudConfig";
import { formatInr } from "@/lib/format";

const VM_KEYS = Object.keys(CLOUD_CONFIG.vmSizes) as VmSizeKey[];

export default function HowWeDecidePage() {
  const onPremMonthlyPerServer =
    CLOUD_CONFIG.onPremise.oneTimeCost / CLOUD_CONFIG.onPremise.amortizeMonths +
    CLOUD_CONFIG.onPremise.monthlyPowerUpkeep;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <BookOpen className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How We Decide &amp; ABES Cloud Rate Card
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Transparent documentation of every recommendation rule, elasticity formula,
            and pricing parameter read directly from{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              src/config/cloudConfig.ts
            </code>
            .
          </p>
        </div>
      </div>

      {/* Deployment Model Decision Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-semibold text-slate-900">
            Deployment Model Rules
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-violet-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Private Cloud
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Chosen when <strong>Data must stay on campus</strong> is enabled and
              traffic is predictable (<code>peak RPS ÷ average RPS ≤ 3×</code>).
              Dedicated campus hardware satisfies residency requirements cleanly.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Hybrid Cloud
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Chosen when <strong>Data must stay on campus</strong> is enabled{" "}
              <em>and</em> traffic is very spiky (<code>peak RPS ÷ average RPS &gt; 3×</code>).
              Core data stays on campus while extreme peaks burst into public cloud.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Community Cloud
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Chosen when campus residency is not required and the scenario name
              indicates a shared college/academic ERP or portal workload (e.g.,{" "}
              <em>&ldquo;College ERP&rdquo;</em>) with common institutional governance.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Public Cloud
              </h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Default recommendation when there are no campus residency constraints
              or shared academic ERP indicators — offering maximum elasticity and
              zero upfront capex.
            </p>
          </div>
        </div>
      </section>

      {/* Service Model Decision Rules */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Terminal className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-semibold text-slate-900">
            Service Model Rules
          </h2>
        </div>

        <ol className="space-y-3 text-sm text-slate-700">
          <li className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span className="font-semibold text-slate-900">
              1. OS-level control check → IaaS:
            </span>{" "}
            If <strong>Needs OS-level control</strong> is enabled, CloudWise always
            recommends <strong>IaaS</strong> and selects the cheapest plan among
            On-Demand, Reserved ({Math.round(CLOUD_CONFIG.reservedDiscount * 100)}%
            discount), and the optimal Mixed plan (reserved base + on-demand burst).
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span className="font-semibold text-slate-900">
              2. Cost &amp; operations comparison (no OS control):
            </span>{" "}
            When OS control is not required, CloudWise compares total monthly cost
            across <strong>PaaS</strong>, <strong>SaaS</strong> (scaled by user
            count), and <strong>Mixed IaaS</strong>, recommending the lowest-cost
            option while explaining operational tradeoffs (managed runtime vs VM
            patching effort).
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <span className="font-semibold text-slate-900">
              3. Mixed Plan optimization (Bonus):
            </span>{" "}
            Automatically tests every reserved base count from <code>0</code> to{" "}
            <code>peakInstances</code>, billing the reserved rate for all{" "}
            {CLOUD_CONFIG.hoursPerMonth} hours and the on-demand rate only for hours
            exceeding the base.
          </li>
        </ol>
      </section>

      {/* Elasticity Formula */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Gauge className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-semibold text-slate-900">
            Elasticity &amp; Auto-Scaling Formula
          </h2>
        </div>

        <div className="rounded-xl bg-slate-900 p-4 font-mono text-sm text-indigo-100">
          instances = max(minInstances, ceil(rps / (capacity × targetUtilisation)))
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-500">Target Utilisation</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900">
              {Math.round(CLOUD_CONFIG.targetUtilisation * 100)}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-500">Minimum Instances</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900">
              {CLOUD_CONFIG.minInstances}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-500">Scale-Up Delay</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900">
              {CLOUD_CONFIG.scaleUpDelayHours} hr
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <span className="text-xs text-slate-500">Billing Month</span>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900">
              {CLOUD_CONFIG.hoursPerMonth} hrs
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-600">
          During simulation, hour 0 starts provisioned at its needed instance count.
          Any newly launched instances take {CLOUD_CONFIG.scaleUpDelayHours} hour to
          become active; hours where <code>activeInstances &lt; neededInstances</code>{" "}
          are flagged as SLA breaches.
        </p>
      </section>

      {/* Rate Card Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <IndianRupee className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              ABES Cloud Rate Card (INR)
            </h2>
            <p className="text-xs text-slate-500">
              Live values pulled directly from <code>CLOUD_CONFIG</code>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Resource / Plan</th>
                <th className="px-4 py-3 text-right">Capacity</th>
                <th className="px-4 py-3 text-right">Effective (70%)</th>
                <th className="px-4 py-3 text-right">Rate (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {VM_KEYS.map((key) => {
                const vm = CLOUD_CONFIG.vmSizes[key];
                const effective = vm.capacityRps * CLOUD_CONFIG.targetUtilisation;
                const reservedHr = vm.pricePerHour * (1 - CLOUD_CONFIG.reservedDiscount);
                return (
                  <tr key={key}>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{vm.name}</span>
                      <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                        Reserved: {formatInr(reservedHr, 2)}/hr
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {vm.capacityRps} req/s
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {effective} req/s
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                      {formatInr(vm.pricePerHour)}/hr
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {CLOUD_CONFIG.paas.name}
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-700">
                  {CLOUD_CONFIG.paas.capacityRps} req/s
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-700">
                  {CLOUD_CONFIG.paas.capacityRps * CLOUD_CONFIG.targetUtilisation} req/s
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                  {formatInr(CLOUD_CONFIG.paas.pricePerHour)}/hr
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {CLOUD_CONFIG.saas.name}
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">
                  Per user
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                  {formatInr(CLOUD_CONFIG.saas.pricePerUserMonth)}/user/mo
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-900">
                    {CLOUD_CONFIG.onPremise.name}
                  </span>
                  <p className="text-xs text-slate-500">
                    {formatInr(CLOUD_CONFIG.onPremise.oneTimeCost)} one-time amortized over{" "}
                    {CLOUD_CONFIG.onPremise.amortizeMonths} months +{" "}
                    {formatInr(CLOUD_CONFIG.onPremise.monthlyPowerUpkeep)}/mo power/upkeep
                  </p>
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-700">
                  {CLOUD_CONFIG.onPremise.capacityRps} req/s
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-700">
                  {CLOUD_CONFIG.onPremise.capacityRps * CLOUD_CONFIG.targetUtilisation} req/s
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                  {formatInr(onPremMonthlyPerServer, 2)}/mo
                </td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  Block / Object Storage
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                  {formatInr(CLOUD_CONFIG.storagePerGbMonth)}/GB/mo
                </td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  Data Transfer Out (Egress)
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                  {formatInr(CLOUD_CONFIG.dataTransferOutPerGb)}/GB
                </td>
              </tr>
              <tr className="bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  Reserved Instance Discount
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">
                  All {CLOUD_CONFIG.hoursPerMonth} hrs/mo
                </td>
                <td className="px-4 py-3 text-right font-mono text-slate-500">—</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700">
                  {Math.round(CLOUD_CONFIG.reservedDiscount * 100)}% off
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
