import { NextResponse } from "next/server";
import { COOKIE_TOKEN, COOKIE_USER } from "@/lib/sesion";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  res.cookies.set(COOKIE_TOKEN, "", opts);
  res.cookies.set(COOKIE_USER, "", opts);
  return res;
}
