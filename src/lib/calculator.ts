import { CLOUD_CONFIG, type VmSizeKey } from "@/config/cloudConfig";

export interface WorkloadInput {
  name: string;
  users: number;
  hourlyRps: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  mustStayOnCampus: boolean;
  selectedVmSize: VmSizeKey;
}

export interface CostBreakdown {
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

export interface OnDemandIaasCost extends CostBreakdown {
  vmSize: VmSizeKey;
  vmName: string;
  hourlyRate: number;
  peakInstances: number;
  dailyInstanceHours: number;
  monthlyInstanceHours: number;
}

export interface ReservedIaasCost extends CostBreakdown {
  vmSize: VmSizeKey;
  vmName: string;
  hourlyRate: number;
  discountApplied: number;
  fixedInstances: number;
  monthlyInstanceHours: number;
}

export interface PaasCost extends CostBreakdown {
  name: string;
  hourlyRate: number;
  peakInstances: number;
  dailyInstanceHours: number;
  monthlyInstanceHours: number;
}

export interface SaasCost extends CostBreakdown {
  name: string;
  users: number;
  pricePerUserMonth: number;
}

export interface OnPremiseCost extends CostBreakdown {
  name: string;
  serverCount: number;
  capexOneTime: number;
  amortizeMonths: number;
  monthlyAmortizedCapex: number;
  monthlyPowerUpkeep: number;
  note: string;
}

export interface MixedPlanCost extends CostBreakdown {
  vmSize: VmSizeKey;
  vmName: string;
  reservedBaseCount: number;
  peakInstances: number;
  reservedCompute: number;
  onDemandCompute: number;
  reservedHourlyRate: number;
  onDemandHourlyRate: number;
}

export type CloudOptionKey =
  | "onDemandIaas"
  | "reservedIaas"
  | "paas"
  | "saas"
  | "mixedIaas";

export interface MonthlyCostsResult {
  hoursPerMonth: number;
  daysPerMonth: number;
  storageGb: number;
  dataOutGb: number;
  onDemandIaas: OnDemandIaasCost;
  reservedIaas: ReservedIaasCost;
  paas: PaasCost;
  saas: SaasCost;
  onPremise: OnPremiseCost;
  mixedIaas: MixedPlanCost;
  cheapestCloudOption: {
    key: CloudOptionKey;
    label: string;
    total: number;
  };
}

export interface ElasticityHourPoint {
  hour: number;
  rps: number;
  neededInstances: number;
  fixedPeakInstances: number;
  activeInstances: number;
  isSlaBreach: boolean;
}

export interface ElasticityResult {
  vmSize: VmSizeKey;
  vmName: string;
  scaleUpDelayHours: number;
  targetUtilisation: number;
  hourly: ElasticityHourPoint[];
  summary: {
    fixedPeakInstances: number;
    totalNeededInstanceHours: number;
    totalFixedPeakInstanceHours: number;
    overProvisioningWastePercent: number;
    fixedPeakMonthlyCompute: number;
    elasticMonthlyCompute: number;
    moneySavedByScaling: number;
    slaBreachHours: number[];
  };
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulative: number;
  cloudCumulative: number;
  difference: number;
}

export interface BreakEvenResult {
  horizonMonths: number;
  cheapestCloudKey: CloudOptionKey;
  cheapestCloudLabel: string;
  cheapestCloudMonthlyCost: number;
  onPremServerCount: number;
  onPremCapex: number;
  onPremMonthlyUpkeep: number;
  breakEvenMonth: number | null;
  months: BreakEvenPoint[];
}

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface ArchitectureRecommendation {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  recommendedPlanLabel: string;
  estimatedMonthlyCost: number;
  peakRps: number;
  averageRps: number;
  spikeRatio: number;
  reasons: string[];
}

export interface EstimateResponse {
  recommendation: ArchitectureRecommendation;
  costs: MonthlyCostsResult;
  elasticity: ElasticityResult;
  breakEven: BreakEvenResult;
}

const HOURS_PER_DAY = 24;
const DAYS_PER_MONTH = CLOUD_CONFIG.hoursPerMonth / HOURS_PER_DAY;
const BREAK_EVEN_MONTHS = 48;

const CLOUD_OPTION_LABELS: Record<CloudOptionKey, string> = {
  onDemandIaas: "On-Demand IaaS",
  reservedIaas: "Reserved IaaS",
  paas: "PaaS",
  saas: "SaaS",
  mixedIaas: "Mixed IaaS (Reserved + On-Demand)",
};

function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatInr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function computeNeededInstances(rps: number, capacityRps: number): number {
  if (rps <= 0) {
    return CLOUD_CONFIG.minInstances;
  }
  const effectiveCapacity = capacityRps * CLOUD_CONFIG.targetUtilisation;
  return Math.max(
    CLOUD_CONFIG.minInstances,
    Math.ceil(rps / effectiveCapacity - 1e-9),
  );
}

function sum(values: readonly number[]): number {
  let total = 0;
  for (const v of values) {
    total += v;
  }
  return total;
}

function getStorageAndTransfer(input: WorkloadInput): {
  storage: number;
  transfer: number;
} {
  return {
    storage: roundInr(input.storageGb * CLOUD_CONFIG.storagePerGbMonth),
    transfer: roundInr(input.dataOutGb * CLOUD_CONFIG.dataTransferOutPerGb),
  };
}

/**
 * 1. Computes 30-day (720-hour) monthly costs across all cloud models,
 * on-premise, and the optimal Mixed IaaS (Reserved + On-Demand) combination.
 */
export function calculateMonthlyCosts(input: WorkloadInput): MonthlyCostsResult {
  const vmSpec = CLOUD_CONFIG.vmSizes[input.selectedVmSize];
  const { storage, transfer } = getStorageAndTransfer(input);
  const peakRps = Math.max(...input.hourlyRps, 0);

  // IaaS hourly instance requirements for selected VM size
  const iaasHourlyInstances = input.hourlyRps.map((rps) =>
    computeNeededInstances(rps, vmSpec.capacityRps),
  );
  const iaasDailyInstanceHours = sum(iaasHourlyInstances);
  const iaasMonthlyInstanceHours = iaasDailyInstanceHours * DAYS_PER_MONTH;
  const iaasPeakInstances = Math.max(...iaasHourlyInstances, CLOUD_CONFIG.minInstances);

  // On-Demand IaaS
  const onDemandComputeRaw = iaasMonthlyInstanceHours * vmSpec.pricePerHour;
  const onDemandCompute = roundInr(onDemandComputeRaw);
  const onDemandIaas: OnDemandIaasCost = {
    vmSize: input.selectedVmSize,
    vmName: vmSpec.name,
    hourlyRate: vmSpec.pricePerHour,
    peakInstances: iaasPeakInstances,
    dailyInstanceHours: iaasDailyInstanceHours,
    monthlyInstanceHours: iaasMonthlyInstanceHours,
    compute: onDemandCompute,
    storage,
    transfer,
    total: roundInr(onDemandCompute + storage + transfer),
  };

  // Reserved IaaS (40% off, charged for all 720 hours at peak capacity)
  const reservedHourlyRate = vmSpec.pricePerHour * (1 - CLOUD_CONFIG.reservedDiscount);
  const reservedMonthlyInstanceHours = iaasPeakInstances * CLOUD_CONFIG.hoursPerMonth;
  const reservedComputeRaw = reservedMonthlyInstanceHours * reservedHourlyRate;
  const reservedCompute = roundInr(reservedComputeRaw);
  const reservedIaas: ReservedIaasCost = {
    vmSize: input.selectedVmSize,
    vmName: vmSpec.name,
    hourlyRate: roundInr(reservedHourlyRate),
    discountApplied: CLOUD_CONFIG.reservedDiscount,
    fixedInstances: iaasPeakInstances,
    monthlyInstanceHours: reservedMonthlyInstanceHours,
    compute: reservedCompute,
    storage,
    transfer,
    total: roundInr(reservedCompute + storage + transfer),
  };

  // PaaS
  const paasHourlyInstances = input.hourlyRps.map((rps) =>
    computeNeededInstances(rps, CLOUD_CONFIG.paas.capacityRps),
  );
  const paasDailyInstanceHours = sum(paasHourlyInstances);
  const paasMonthlyInstanceHours = paasDailyInstanceHours * DAYS_PER_MONTH;
  const paasPeakInstances = Math.max(...paasHourlyInstances, CLOUD_CONFIG.minInstances);
  const paasComputeRaw = paasMonthlyInstanceHours * CLOUD_CONFIG.paas.pricePerHour;
  const paasCompute = roundInr(paasComputeRaw);
  const paas: PaasCost = {
    name: CLOUD_CONFIG.paas.name,
    hourlyRate: CLOUD_CONFIG.paas.pricePerHour,
    peakInstances: paasPeakInstances,
    dailyInstanceHours: paasDailyInstanceHours,
    monthlyInstanceHours: paasMonthlyInstanceHours,
    compute: paasCompute,
    storage,
    transfer,
    total: roundInr(paasCompute + storage + transfer),
  };

  // SaaS
  const saasComputeRaw = input.users * CLOUD_CONFIG.saas.pricePerUserMonth;
  const saasCompute = roundInr(saasComputeRaw);
  const saas: SaasCost = {
    name: CLOUD_CONFIG.saas.name,
    users: input.users,
    pricePerUserMonth: CLOUD_CONFIG.saas.pricePerUserMonth,
    compute: saasCompute,
    storage,
    transfer,
    total: roundInr(saasCompute + storage + transfer),
  };

  // On-Premise (amortized capex + monthly power/upkeep per server sized for peak)
  const onPremServerCount = computeNeededInstances(
    peakRps,
    CLOUD_CONFIG.onPremise.capacityRps,
  );
  const capexOneTime = onPremServerCount * CLOUD_CONFIG.onPremise.oneTimeCost;
  const monthlyAmortizedCapexRaw =
    capexOneTime / CLOUD_CONFIG.onPremise.amortizeMonths;
  const monthlyPowerUpkeep =
    onPremServerCount * CLOUD_CONFIG.onPremise.monthlyPowerUpkeep;
  const onPremCompute = roundInr(monthlyAmortizedCapexRaw + monthlyPowerUpkeep);
  const onPremise: OnPremiseCost = {
    name: CLOUD_CONFIG.onPremise.name,
    serverCount: onPremServerCount,
    capexOneTime: roundInr(capexOneTime),
    amortizeMonths: CLOUD_CONFIG.onPremise.amortizeMonths,
    monthlyAmortizedCapex: roundInr(monthlyAmortizedCapexRaw),
    monthlyPowerUpkeep: roundInr(monthlyPowerUpkeep),
    compute: onPremCompute,
    storage: 0,
    transfer: 0,
    total: onPremCompute,
    note: "Storage and egress are set to ₹0 on-premise (handled on local LAN/campus infrastructure).",
  };

  // Mixed Plan: test every reserved base count from 0 to peakInstances
  let bestBase = 0;
  let bestReservedComputeRaw = 0;
  let bestOnDemandComputeRaw = onDemandComputeRaw;
  let bestMixedComputeRaw = onDemandComputeRaw;

  for (let base = 0; base <= iaasPeakInstances; base++) {
    const resRaw = base * CLOUD_CONFIG.hoursPerMonth * reservedHourlyRate;
    let extraDailyInstanceHours = 0;
    for (const needed of iaasHourlyInstances) {
      if (needed > base) {
        extraDailyInstanceHours += needed - base;
      }
    }
    const odRaw = extraDailyInstanceHours * DAYS_PER_MONTH * vmSpec.pricePerHour;
    const totalRaw = resRaw + odRaw;
    if (totalRaw < bestMixedComputeRaw - 1e-9) {
      bestBase = base;
      bestReservedComputeRaw = resRaw;
      bestOnDemandComputeRaw = odRaw;
      bestMixedComputeRaw = totalRaw;
    }
  }

  const mixedCompute = roundInr(bestMixedComputeRaw);
  const mixedIaas: MixedPlanCost = {
    vmSize: input.selectedVmSize,
    vmName: vmSpec.name,
    reservedBaseCount: bestBase,
    peakInstances: iaasPeakInstances,
    reservedCompute: roundInr(bestReservedComputeRaw),
    onDemandCompute: roundInr(bestOnDemandComputeRaw),
    reservedHourlyRate: roundInr(reservedHourlyRate),
    onDemandHourlyRate: vmSpec.pricePerHour,
    compute: mixedCompute,
    storage,
    transfer,
    total: roundInr(mixedCompute + storage + transfer),
  };

  // Identify cheapest cloud option
  const cloudCandidates: Array<{ key: CloudOptionKey; total: number }> = [
    { key: "onDemandIaas", total: onDemandIaas.total },
    { key: "reservedIaas", total: reservedIaas.total },
    { key: "paas", total: paas.total },
    { key: "saas", total: saas.total },
    { key: "mixedIaas", total: mixedIaas.total },
  ];

  let cheapest = cloudCandidates[0];
  for (const candidate of cloudCandidates.slice(1)) {
    if (candidate.total < cheapest.total) {
      cheapest = candidate;
    }
  }

  return {
    hoursPerMonth: CLOUD_CONFIG.hoursPerMonth,
    daysPerMonth: DAYS_PER_MONTH,
    storageGb: input.storageGb,
    dataOutGb: input.dataOutGb,
    onDemandIaas,
    reservedIaas,
    paas,
    saas,
    onPremise,
    mixedIaas,
    cheapestCloudOption: {
      key: cheapest.key,
      label: CLOUD_OPTION_LABELS[cheapest.key],
      total: cheapest.total,
    },
  };
}

/**
 * 2. Simulates 24-hour auto-scaling elasticity with the configured scale-up delay.
 * Hour 0 starts provisioned for hour 0's needed instances; subsequent scale-ups take
 * `scaleUpDelayHours` before newly launched instances can serve traffic.
 */
export function simulateElasticity(input: WorkloadInput): ElasticityResult {
  const vmSpec = CLOUD_CONFIG.vmSizes[input.selectedVmSize];
  const delay = CLOUD_CONFIG.scaleUpDelayHours;

  const neededByHour = input.hourlyRps.map((rps) =>
    computeNeededInstances(rps, vmSpec.capacityRps),
  );
  const fixedPeakInstances = Math.max(...neededByHour, CLOUD_CONFIG.minInstances);

  const hourly: ElasticityHourPoint[] = [];
  const slaBreachHours: number[] = [];

  let active = neededByHour[0] ?? CLOUD_CONFIG.minInstances;
  const pending: Array<{ readyHour: number; count: number }> = [];

  for (let hour = 0; hour < HOURS_PER_DAY; hour++) {
    const needed = neededByHour[hour] ?? CLOUD_CONFIG.minInstances;

    if (hour > 0) {
      // Bring online any instances whose scale-up delay has elapsed
      for (let i = pending.length - 1; i >= 0; i--) {
        if (pending[i].readyHour <= hour) {
          active += pending[i].count;
          pending.splice(i, 1);
        }
      }

      if (needed <= active) {
        // Scale down immediately and cancel pending scale-ups
        active = Math.max(CLOUD_CONFIG.minInstances, needed);
        pending.length = 0;
      } else {
        // Ensure active + in-flight instances cover needed demand
        let inFlight = 0;
        for (const p of pending) {
          inFlight += p.count;
        }
        const totalPlanned = active + inFlight;
        if (needed > totalPlanned) {
          const toLaunch = needed - totalPlanned;
          if (delay <= 0) {
            active += toLaunch;
          } else {
            pending.push({ readyHour: hour + delay, count: toLaunch });
          }
        } else if (needed < totalPlanned) {
          // Trim excess pending launches from newest first
          let excess = totalPlanned - needed;
          while (excess > 0 && pending.length > 0) {
            const last = pending[pending.length - 1];
            if (last.count <= excess) {
              excess -= last.count;
              pending.pop();
            } else {
              last.count -= excess;
              excess = 0;
            }
          }
        }
      }
    }

    const isSlaBreach = active < needed;
    if (isSlaBreach) {
      slaBreachHours.push(hour);
    }

    hourly.push({
      hour,
      rps: input.hourlyRps[hour] ?? 0,
      neededInstances: needed,
      fixedPeakInstances,
      activeInstances: active,
      isSlaBreach,
    });
  }

  const totalNeededInstanceHours = sum(neededByHour);
  const totalFixedPeakInstanceHours = fixedPeakInstances * HOURS_PER_DAY;
  const overProvisioningWastePercent =
    totalFixedPeakInstanceHours > 0
      ? roundInr(
          ((totalFixedPeakInstanceHours - totalNeededInstanceHours) /
            totalFixedPeakInstanceHours) *
            100,
        )
      : 0;

  const fixedPeakMonthlyCompute = roundInr(
    totalFixedPeakInstanceHours * DAYS_PER_MONTH * vmSpec.pricePerHour,
  );
  const elasticMonthlyCompute = roundInr(
    totalNeededInstanceHours * DAYS_PER_MONTH * vmSpec.pricePerHour,
  );
  const moneySavedByScaling = roundInr(
    fixedPeakMonthlyCompute - elasticMonthlyCompute,
  );

  return {
    vmSize: input.selectedVmSize,
    vmName: vmSpec.name,
    scaleUpDelayHours: delay,
    targetUtilisation: CLOUD_CONFIG.targetUtilisation,
    hourly,
    summary: {
      fixedPeakInstances,
      totalNeededInstanceHours,
      totalFixedPeakInstanceHours,
      overProvisioningWastePercent,
      fixedPeakMonthlyCompute,
      elasticMonthlyCompute,
      moneySavedByScaling,
      slaBreachHours,
    },
  };
}

/**
 * 3. Computes month-by-month cumulative cost over 48 months comparing On-Premise
 * (initial capex + monthly power/upkeep) vs the cheapest Cloud option.
 */
export function calculateBreakEven(input: WorkloadInput): BreakEvenResult {
  const costs = calculateMonthlyCosts(input);
  const { key, label, total: cheapestCloudMonthlyCost } = costs.cheapestCloudOption;
  const onPremCapex = costs.onPremise.capexOneTime;
  const onPremMonthlyUpkeep = costs.onPremise.monthlyPowerUpkeep;

  const months: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 1; month <= BREAK_EVEN_MONTHS; month++) {
    const onPremRaw = onPremCapex + month * onPremMonthlyUpkeep;
    const cloudRaw = month * cheapestCloudMonthlyCost;
    const onPremiseCumulative = roundInr(onPremRaw);
    const cloudCumulative = roundInr(cloudRaw);
    const difference = roundInr(onPremRaw - cloudRaw);

    if (breakEvenMonth === null && onPremRaw <= cloudRaw) {
      breakEvenMonth = month;
    }

    months.push({
      month,
      onPremiseCumulative,
      cloudCumulative,
      difference,
    });
  }

  return {
    horizonMonths: BREAK_EVEN_MONTHS,
    cheapestCloudKey: key,
    cheapestCloudLabel: label,
    cheapestCloudMonthlyCost,
    onPremServerCount: costs.onPremise.serverCount,
    onPremCapex,
    onPremMonthlyUpkeep,
    breakEvenMonth,
    months,
  };
}

const COMMUNITY_WORKLOAD_REGEX =
  /\b(college|university|campus|academic|school|institute|abes)\b/i;
const COMMUNITY_CONTEXT_REGEX = /\b(erp|portal|lms|student|faculty|exam|shared|academic)\b/i;

/**
 * 4. Recommends a service model and deployment model with transparent reasoning
 * derived directly from the workload profile and cost breakdown.
 */
export function recommendArchitecture(
  input: WorkloadInput,
): ArchitectureRecommendation {
  const costs = calculateMonthlyCosts(input);
  const peakRps = Math.max(...input.hourlyRps, 0);
  const averageRps = sum(input.hourlyRps) / HOURS_PER_DAY;
  const spikeRatio =
    averageRps > 0 ? roundInr(peakRps / averageRps) : 1;

  const reasons: string[] = [];

  // Deployment model
  let deploymentModel: DeploymentModel;
  if (input.mustStayOnCampus) {
    if (spikeRatio > 3) {
      deploymentModel = "Hybrid";
      reasons.push(
        `Hybrid deployment fits best: data must remain on campus, yet traffic is highly spiky (peak ${peakRps} req/s is ${spikeRatio}× the ${roundInr(averageRps)} req/s average), so bursting excess peaks to public cloud avoids over-buying campus servers.`,
      );
    } else {
      deploymentModel = "Private";
      reasons.push(
        `Private deployment is required because the workload must stay on campus, and its traffic ratio (${spikeRatio}× average) is predictable enough for dedicated on-premise capacity.`,
      );
    }
  } else if (
    COMMUNITY_WORKLOAD_REGEX.test(input.name) &&
    COMMUNITY_CONTEXT_REGEX.test(input.name)
  ) {
    deploymentModel = "Community";
    reasons.push(
      `Community deployment suits "${input.name}" as a shared college/academic ERP workload with common institutional compliance and scheduling patterns.`,
    );
  } else {
    deploymentModel = "Public";
    reasons.push(
      `Public cloud offers maximum elasticity, zero upfront capex, and pay-as-you-go scaling without campus data-residency constraints.`,
    );
  }

  // Service model
  let serviceModel: ServiceModel;
  let recommendedPlanLabel: string;
  let estimatedMonthlyCost: number;

  if (input.needsOsControl) {
    serviceModel = "IaaS";
    if (costs.mixedIaas.total <= costs.onDemandIaas.total && costs.mixedIaas.total <= costs.reservedIaas.total) {
      recommendedPlanLabel = `IaaS Mixed (${costs.mixedIaas.reservedBaseCount} Reserved + On-Demand)`;
      estimatedMonthlyCost = costs.mixedIaas.total;
      reasons.push(
        `IaaS is selected because full OS/runtime control is required. The Mixed plan (${costs.mixedIaas.reservedBaseCount} reserved base + on-demand burst) is cheapest at ${formatInr(costs.mixedIaas.total)}/mo, beating pure On-Demand (${formatInr(costs.onDemandIaas.total)}/mo) and Reserved (${formatInr(costs.reservedIaas.total)}/mo).`,
      );
    } else if (costs.reservedIaas.total <= costs.onDemandIaas.total) {
      recommendedPlanLabel = "IaaS Reserved";
      estimatedMonthlyCost = costs.reservedIaas.total;
      reasons.push(
        `IaaS is selected because OS control is required. Reserved instances at ${formatInr(costs.reservedIaas.total)}/mo beat On-Demand (${formatInr(costs.onDemandIaas.total)}/mo) thanks to the ${Math.round(CLOUD_CONFIG.reservedDiscount * 100)}% discount.`,
      );
    } else {
      recommendedPlanLabel = "IaaS On-Demand";
      estimatedMonthlyCost = costs.onDemandIaas.total;
      reasons.push(
        `IaaS is selected because OS control is required. On-Demand at ${formatInr(costs.onDemandIaas.total)}/mo minimizes waste for this traffic pattern.`,
      );
    }
  } else {
    const candidates: Array<{
      model: ServiceModel;
      label: string;
      cost: number;
    }> = [
      { model: "PaaS", label: "PaaS (Auto-Scaled)", cost: costs.paas.total },
      { model: "SaaS", label: "SaaS (Per-User)", cost: costs.saas.total },
      {
        model: "IaaS",
        label: `IaaS Mixed (${costs.mixedIaas.reservedBaseCount} Reserved + On-Demand)`,
        cost: costs.mixedIaas.total,
      },
    ];

    candidates.sort((a, b) => a.cost - b.cost);
    const best = candidates[0];
    serviceModel = best.model;
    recommendedPlanLabel = best.label;
    estimatedMonthlyCost = best.cost;

    if (best.model === "SaaS") {
      reasons.push(
        `SaaS is the most economical managed option at ${formatInr(costs.saas.total)}/mo for ${input.users.toLocaleString("en-IN")} users (vs PaaS ${formatInr(costs.paas.total)}/mo and Mixed IaaS ${formatInr(costs.mixedIaas.total)}/mo), eliminating infrastructure and patching overhead.`,
      );
    } else if (best.model === "PaaS") {
      reasons.push(
        `PaaS delivers the lowest total cost at ${formatInr(costs.paas.total)}/mo (vs Mixed IaaS ${formatInr(costs.mixedIaas.total)}/mo and SaaS ${formatInr(costs.saas.total)}/mo for ${input.users.toLocaleString("en-IN")} users) while removing OS maintenance and scaling burden.`,
      );
    } else {
      reasons.push(
        `Mixed IaaS (${costs.mixedIaas.reservedBaseCount} reserved base + on-demand burst) is cheapest at ${formatInr(costs.mixedIaas.total)}/mo — lower than PaaS (${formatInr(costs.paas.total)}/mo) and SaaS (${formatInr(costs.saas.total)}/mo for ${input.users.toLocaleString("en-IN")} users) — though it requires managing VM operating systems and patching.`,
      );
    }
  }

  // Operational/traffic note
  if (spikeRatio >= 2.5) {
    reasons.push(
      `High intraday variance (${spikeRatio}× peak-to-average ratio) rewards elastic scaling; keeping fixed peak capacity would waste significant compute during off-peak hours.`,
    );
  } else {
    reasons.push(
      `Relatively steady demand (${spikeRatio}× peak-to-average ratio) improves utilization of committed/reserved base capacity.`,
    );
  }

  return {
    serviceModel,
    deploymentModel,
    recommendedPlanLabel,
    estimatedMonthlyCost,
    peakRps: roundInr(peakRps),
    averageRps: roundInr(averageRps),
    spikeRatio,
    reasons,
  };
}
