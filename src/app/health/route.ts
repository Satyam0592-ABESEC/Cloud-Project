import { NextResponse, connection } from "next/server";

export async function GET() {
  await connection();
  return NextResponse.json({
    roll_no: process.env.STUDENT_ROLL_NO || "2500320101020",
    problem: 2,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local-dev",
  });
}
