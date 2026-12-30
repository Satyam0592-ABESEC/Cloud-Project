import type { Prisma } from "@prisma/client";
import { NextResponse, connection } from "next/server";
import {
  calculateBreakEven,
  calculateMonthlyCosts,
  recommendArchitecture,
  simulateElasticity,
  type EstimateResponse,
} from "@/lib/calculator";
import {
  databaseNotConfiguredResponse,
  isDatabaseConfigured,
  prisma,
} from "@/lib/prisma";
import { validateWorkloadInput } from "@/lib/validation";

export async function GET() {
  await connection();

  if (!isDatabaseConfigured()) {
    return databaseNotConfiguredResponse();
  }

  try {
    const scenarios = await prisma.scenario.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        inputJson: true,
        resultJson: true,
        createdAt: true,
      },
    });

    return NextResponse.json(scenarios);
  } catch (error) {
    console.error("Failed to list scenarios:", error);
    return NextResponse.json(
      { error: "Failed to fetch saved scenarios." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return databaseNotConfiguredResponse();
  }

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

  // Accept either { input: WorkloadInput, name?: string } or a direct WorkloadInput payload.
  let candidateInput: unknown = rawBody;
  let customName: string | undefined;

  if (
    rawBody &&
    typeof rawBody === "object" &&
    !Array.isArray(rawBody) &&
    "input" in rawBody
  ) {
    const wrapper = rawBody as Record<string, unknown>;
    candidateInput = wrapper.input;
    if (typeof wrapper.name === "string" && wrapper.name.trim().length > 0) {
      customName = wrapper.name.trim();
    }
  }

  const validation = validateWorkloadInput(candidateInput);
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
  const scenarioName = customName ?? input.name;

  // Always recompute results server-side to guarantee accuracy.
  const result: EstimateResponse = {
    recommendation: recommendArchitecture(input),
    costs: calculateMonthlyCosts(input),
    elasticity: simulateElasticity(input),
    breakEven: calculateBreakEven(input),
  };

  try {
    const created = await prisma.scenario.create({
      data: {
        name: scenarioName,
        inputJson: input as unknown as Prisma.InputJsonValue,
        resultJson: result as unknown as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        name: true,
        inputJson: true,
        resultJson: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        ...created,
        shareUrl: `/scenario/${created.id}`,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to save scenario:", error);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 },
    );
  }
}
