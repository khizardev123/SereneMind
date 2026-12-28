import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Clears the auth cookie. Client should also call clearAllUserClientStateOnLogout(). */
export async function POST() {
  const response = NextResponse.json({ success: true, message: "Signed out." });
  response.cookies.set("token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
