import { NextResponse } from "next/server";
import { changePassword } from "@/actions/auth";
import { validateCSRFToken, getCSRFTokenFromRequest } from "@/lib/csrf";

export async function POST(request: Request) {
  // CSRF validation
  const csrfToken = getCSRFTokenFromRequest(request);
  if (!csrfToken || !validateCSRFToken(csrfToken)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const formData = await request.formData();
  const result = await changePassword(formData);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true, message: result.message });
}