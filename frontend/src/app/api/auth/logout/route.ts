import { NextResponse, type NextRequest } from "next/server";
import { endSession, errorResponse } from "@/lib/server/backend";
import { isSameOrigin } from "@/lib/server/session";

export function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) {
    return errorResponse(403, "FORBIDDEN", "cross-site request rejected");
  }

  const response = NextResponse.json({ status: "Success", message: "Logged out" });
  endSession(response);
  return response;
}
