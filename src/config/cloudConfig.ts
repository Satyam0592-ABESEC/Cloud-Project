export type VmSizeKey = "small" | "medium" | "large";

export interface VmSizeSpec {
  readonly name: string;
  readonly pricePerHour: number;
  readonly capacityRps: number;
}

export interface PaasSpec {
  readonly name: string;
  readonly pricePerHour: number;
  readonly capacityRps: number;
}

export interface SaasSpec {
  readonly name: string;
  readonly pricePerUserMonth: number;
}

export interface OnPremiseSpec {
  readonly name: string;
  readonly oneTimeCost: number;
  readonly amortizeMonths: number;
  readonly monthlyPowerUpkeep: number;
  readonly capacityRps: number;
}

export interface CloudConfig {
  readonly targetUtilisation: number;
  readonly minInstances: number;
  readonly scaleUpDelayHours: number;
  readonly hoursPerMonth: number;
  readonly vmSizes: Readonly<Record<VmSizeKey, VmSizeSpec>>;
  readonly reservedDiscount: number;
  readonly paas: PaasSpec;
  readonly saas: SaasSpec;
  readonly onPremise: OnPremiseSpec;
  readonly storagePerGbMonth: number;
  readonly dataTransferOutPerGb: number;
}

/**
 * Single source of truth for ABES Engineering College cloud parameters and rate card (INR).
 */
export const CLOUD_CONFIG = {
  /** Target utilisation per instance (70%) */
  targetUtilisation: 0.70,
  minInstances: 1,
  scaleUpDelayHours: 1,
  /** Standard billing month (30 days × 24 hours) */
  hoursPerMonth: 720,

  vmSizes: {
    small: {
      name: "IaaS VM Small (2 vCPU, 4 GB)",
      pricePerHour: 4,
      capacityRps: 100,
    },
    medium: {
      name: "IaaS VM Medium (4 vCPU, 8 GB)",
      pricePerHour: 8,
      capacityRps: 200,
    },
    large: {
      name: "IaaS VM Large (8 vCPU, 16 GB)",
      pricePerHour: 16,
      capacityRps: 400,
    },
  },

  /** Reserved instance discount (40% off, charged for all 720 hours/month) */
  reservedDiscount: 0.40,

  paas: {
    name: "PaaS App Instance",
    pricePerHour: 6,
    capacityRps: 150,
  },

  saas: {
    name: "SaaS Subscription",
    pricePerUserMonth: 150,
  },

  onPremise: {
    name: "On-Premise Server (= VM Large)",
    oneTimeCost: 240000,
    amortizeMonths: 36,
    monthlyPowerUpkeep: 3000,
    capacityRps: 400,
  },

  /** INR per GB-month */
  storagePerGbMonth: 2,
  /** INR per GB egress */
  dataTransferOutPerGb: 5,
} as const satisfies CloudConfig;

export const cloudConfig = CLOUD_CONFIG;
export default CLOUD_CONFIG;
