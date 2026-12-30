import { CLOUD_CONFIG, type VmSizeKey } from "@/config/cloudConfig";
import type { WorkloadInput } from "@/lib/calculator";

const VALID_VM_SIZES = Object.keys(CLOUD_CONFIG.vmSizes) as VmSizeKey[];

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function validateWorkloadInput(
  payload: unknown,
): { ok: true; data: WorkloadInput } | { ok: false; errors: string[] } {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }

  const body = payload as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof body.name !== "string" || body.name.trim().length === 0) {
    errors.push("`name` is required and must be a non-empty string.");
  }

  if (!isFiniteNonNegativeNumber(body.users)) {
    errors.push("`users` must be a non-negative finite number.");
  }

  if (!Array.isArray(body.hourlyRps)) {
    errors.push("`hourlyRps` must be an array of exactly 24 non-negative numbers.");
  } else if (body.hourlyRps.length !== 24) {
    errors.push(
      `\`hourlyRps\` must contain exactly 24 values (hours 0-23); received ${body.hourlyRps.length}.`,
    );
  } else {
    const invalidIndices: number[] = [];
    for (let i = 0; i < body.hourlyRps.length; i++) {
      if (!isFiniteNonNegativeNumber(body.hourlyRps[i])) {
        invalidIndices.push(i);
      }
    }
    if (invalidIndices.length > 0) {
      errors.push(
        `\`hourlyRps\` contains invalid or negative values at hour(s): ${invalidIndices.join(", ")}.`,
      );
    }
  }

  if (!isFiniteNonNegativeNumber(body.storageGb)) {
    errors.push("`storageGb` must be a non-negative finite number.");
  }

  if (!isFiniteNonNegativeNumber(body.dataOutGb)) {
    errors.push("`dataOutGb` must be a non-negative finite number.");
  }

  if (typeof body.needsOsControl !== "boolean") {
    errors.push("`needsOsControl` must be a boolean.");
  }

  if (typeof body.mustStayOnCampus !== "boolean") {
    errors.push("`mustStayOnCampus` must be a boolean.");
  }

  if (
    typeof body.selectedVmSize !== "string" ||
    !VALID_VM_SIZES.includes(body.selectedVmSize as VmSizeKey)
  ) {
    errors.push(
      `\`selectedVmSize\` must be one of: ${VALID_VM_SIZES.join(", ")}.`,
    );
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      name: (body.name as string).trim(),
      users: body.users as number,
      hourlyRps: body.hourlyRps as number[],
      storageGb: body.storageGb as number,
      dataOutGb: body.dataOutGb as number,
      needsOsControl: body.needsOsControl as boolean,
      mustStayOnCampus: body.mustStayOnCampus as boolean,
      selectedVmSize: body.selectedVmSize as VmSizeKey,
    },
  };
}
