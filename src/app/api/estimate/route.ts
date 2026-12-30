import { NextResponse } from "next/server";
import {
  calculateBreakEven,
  calculateMonthlyCosts,
  recommendArchitecture,
  simulateElasticity,
  type EstimateResponse,
} from "@/lib/calculator";
import { validateWorkloadInput } from "@/lib/validation";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON payload.",
        details: ["Request body could not be parsed as valid JSON."],
      },
      { status: 400 },
    );
  }

  const validation = validateWorkloadInput(rawBody);
  if (!validation.ok) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        details: validation.errors,
      },
      { status: 400 },
    );
  }

  const input = validation.data;
  const response: EstimateResponse = {
    recommendation: recommendArchitecture(input),
    costs: calculateMonthlyCosts(input),
    elasticity: simulateElasticity(input),
    breakEven: calculateBreakEven(input),
  };

  return NextResponse.json(response);
}
