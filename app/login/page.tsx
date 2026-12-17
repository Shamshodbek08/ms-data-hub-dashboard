import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "@/components/logo";
import { GoogleIcon, LockIcon } from "@/components/icons";
import { buttonStyles, Notice } from "@/components/ui";

export const metadata = { title: "Sign in · MS Data Hub" };

export default async function LoginPage(props: PageProps<"/login">) {
  const { error } = await props.searchParams;
  const session = await auth();

  // Already signed in with an account that has access → straight to the dashboard.
  if (session?.user && (await getCurrentUser())) redirect("/");

  const signedInWithoutAccess = Boolean(session?.user);
  const denied = error === "AccessDenied" || signedInWithoutAccess;
  const otherError = typeof error === "string" && error !== "AccessDenied" && !signedInWithoutAccess;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="rounded-3xl border border-stone-200 bg-white p-7 shadow-sm">
          <h1 className="text-lg font-semibold">Sign in</h1>
          <p className="mt-1 text-sm text-stone-500">For MS exco and event leads.</p>

          <div className="mt-5 space-y-4">
            {denied && (
              <Notice tone="warning" title="You don't have access yet">
                {session?.user?.email ? (
                  <>
                    <span className="font-medium">{session.user.email}</span> isn&apos;t on the list.{" "}
                  </>
                ) : (
                  "This Google account isn't on the list. "
                )}
                Ask an exco member to add you, then sign in again.
              </Notice>
            )}
            {otherError && (
              <Notice tone="error" title="Sign-in didn't work">
                Something went wrong while signing in. Please try again in a moment.
              </Notice>
            )}

            {signedInWithoutAccess ? (
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <button type="submit" className={`${buttonStyles.secondary} w-full`}>
                  Use a different Google account
                </button>
              </form>
            ) : (
              <form
                action={async () => {
                  "use server";
                  await signIn("google", { redirectTo: "/" });
                }}
              >
                <button type="submit" className={`${buttonStyles.secondary} w-full py-3`}>
                  <GoogleIcon />
                  Continue with Google
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-stone-500">
          <LockIcon className="h-3.5 w-3.5" />
          Private. Only people on the access list can sign in.
        </p>
        <p className="mt-2 text-center text-xs">
          <Link href="/privacy" className="text-stone-500 underline underline-offset-2 hover:text-stone-800">
            Privacy policy
          </Link>
        </p>
      </div>
    </main>
  );
}
