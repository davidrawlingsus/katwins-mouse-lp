// Preview hosting only: serves the password-protected report (app/risk-reversal) at
// katwins.com/risk-reversal. next.config rewrites can't leave the /lps basePath, so it's done here.
import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname !== "/risk-reversal" && !pathname.startsWith("/risk-reversal/")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.basePath = "/lps";
  url.pathname = pathname;
  url.search = search;
  return NextResponse.rewrite(url);
}
