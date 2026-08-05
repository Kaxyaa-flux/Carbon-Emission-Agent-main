import { NextResponse } from "next/server";
import { getAllUserNames } from "@/lib/googleSheets";

export async function GET() {
  try {
    const names = await getAllUserNames();
    return NextResponse.json({ names }, { status: 200 });
  } catch (err: any) {
    console.error("[/api/sheet/users] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch users from Sheet." },
      { status: 500 }
    );
  }
}
