import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Sends anyone who isn't signed in to /login (see `authorized` in auth.config.ts).
const { auth } = NextAuth(authConfig);
export default auth;

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|jpeg|webp)$).*)"],
};
