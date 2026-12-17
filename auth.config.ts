import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Light auth settings shared by the proxy (runs on every request) and auth.ts.
 * Keep Sheet access out of here so the proxy stays fast.
 */
export const authConfig = {
  // Always show Google's account chooser, so people with several Google accounts pick the right one.
  providers: [Google({ authorization: { params: { prompt: "select_account" } } })],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  callbacks: {
    // Proxy gate: any signed-in Google account may reach pages; each page then
    // checks the role against the Users list (see lib/auth/session.ts).
    authorized({ auth, request: { nextUrl } }) {
      // Public pages: sign-in and the privacy policy (Google requires it to be public).
      if (nextUrl.pathname.startsWith("/login") || nextUrl.pathname === "/privacy") return true;
      return Boolean(auth?.user);
    },
  },
} satisfies NextAuthConfig;
