import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import { getRoleForEmail } from "@/lib/auth/roles";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // Only allowlisted emails can finish signing in.
    async signIn({ profile }) {
      const email = profile?.email;
      if (!email || profile?.email_verified === false) return false;
      return (await getRoleForEmail(email)) !== null;
    },
  },
});
