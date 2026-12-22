import { NextResponse, type NextRequest } from "next/server";

// next.config redirects preserve the source query string, so strip legacy
// ?section= URLs here before crawlers reach the canonical route.
export function proxy(request: NextRequest) {
  const section = request.nextUrl.searchParams.get("section");
  const destination = section === "features" ? "/#features" : section === "pricing" ? "/pricing" : section === "faqs" ? "/faq" : null;
  if (!destination) return NextResponse.next();
  return NextResponse.redirect(new URL(destination, request.url), 308);
}
export const config = { matcher: "/" };
