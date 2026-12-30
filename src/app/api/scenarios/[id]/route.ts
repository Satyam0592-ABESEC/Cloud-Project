import { NextResponse, connection } from "next/server";
import {
  databaseNotConfiguredResponse,
  isDatabaseConfigured,
  prisma,
} from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/scenarios/[id]">,
) {
  await connection();

  if (!isDatabaseConfigured()) {
    return databaseNotConfiguredResponse();
  }

  const { id } = await context.params;
  const trimmedId = id.trim();

  if (!trimmedId) {
    return NextResponse.json(
      { error: "Scenario ID is required." },
      { status: 400 },
    );
  }

  try {
    const scenario = await prisma.scenario.findUnique({
      where: { id: trimmedId },
      select: {
        id: true,
        name: true,
        inputJson: true,
        resultJson: true,
        createdAt: true,
      },
    });

    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(scenario);
  } catch (error) {
    console.error("Failed to fetch scenario:", error);
    return NextResponse.json(
      { error: "Failed to fetch scenario." },
      { status: 500 },
    );
  }
}
