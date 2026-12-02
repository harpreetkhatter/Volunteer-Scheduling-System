import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "./session.js";
import { checkAuth, checkCoordinator } from "./permissions.js";

export { hashPassword, verifyPassword, createSessionToken, verifySessionToken };

export function setSessionCookie(response, user) {
  const token = createSessionToken(user);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAuth() {
  const user = await getCurrentUser();
  const result = checkAuth(user);
  if (!result.ok) {
    return {
      user: null,
      response: NextResponse.json({ error: result.error }, { status: result.status }),
    };
  }
  return { user: result.user, response: null };
}

export async function requireCoordinator() {
  const user = await getCurrentUser();
  const result = checkCoordinator(user);
  if (!result.ok) {
    return {
      user: null,
      response: NextResponse.json({ error: result.error }, { status: result.status }),
    };
  }
  return { user: result.user, response: null };
}
