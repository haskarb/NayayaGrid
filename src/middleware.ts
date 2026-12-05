import { NextRequest, NextResponse } from "next/server";

/** HTTP Basic auth for the operator pages and APIs. Any username; password is ADMIN_PASSWORD. */
export function middleware(req: NextRequest) {
  const password = (process.env.ADMIN_PASSWORD || "").trim();

  if (!password) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return NextResponse.json(
      { error: "Admin access is disabled: ADMIN_PASSWORD is not set." },
      { status: 503 }
    );
  }

  const [scheme, encoded] = (req.headers.get("authorization") || "").split(" ");
  if (scheme?.toLowerCase() === "basic" && encoded) {
    try {
      const decoded = atob(encoded);
      const colon = decoded.indexOf(":");
      if (colon >= 0 && decoded.slice(colon + 1) === password) {
        return NextResponse.next();
      }
    } catch {
      // Malformed base64 falls through to the 401 below.
    }
  }

  return NextResponse.json(
    { error: "Unauthorized" },
    {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="NyayaGrid admin"' },
    }
  );
}

export const config = {
  matcher: ["/pipeline/:path*", "/api/pipeline/:path*"],
};
