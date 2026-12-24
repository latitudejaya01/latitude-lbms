import { NextResponse } from "next/server";
import { midtransConfigured, midtransProduction } from "@/lib/midtrans";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ configured: midtransConfigured(), production: midtransProduction() });
}
