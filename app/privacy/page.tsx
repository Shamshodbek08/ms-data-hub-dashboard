import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata = { title: "Privacy · MS Data Hub" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <Link href="/login" className="inline-block">
        <Logo />
      </Link>

      <h1 className="mt-10 text-2xl font-semibold tracking-tight">Privacy policy</h1>
      <p className="mt-1 text-sm text-stone-500">Last updated 17 December 2026</p>

      <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-stone-700">
        <section>
          <h2 className="mb-2 text-base font-semibold text-stone-900">What this is</h2>
          <p>
            MS Data Hub is a private dashboard used by the committee of the Muslim Society, HKUSTSU (&ldquo;MS&rdquo;)
            to plan events and see how they went: sign-ups, attendance, anonymous feedback and costs. It is not open to
            the public. Only people an MS administrator has added can sign in.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold text-stone-900">Signing in with Google</h2>
          <p>
            When you sign in, Google shares your <strong>name and email address</strong> with the dashboard. We use
            them only to check that you are on the access list and to show who is signed in. We do not ask for, see or
            store your Google password, contacts, files or any other Google data.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold text-stone-900">What is stored</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>The access list: the email addresses of people allowed in, their role, and who added them.</li>
            <li>
              Event data that MS collects through its own sign-up, check-in, feedback and suggestion forms, kept in a
              private Google Sheet owned by MS.
            </li>
            <li>A sign-in cookie on your device, so you stay signed in. It expires after 30 days or when you sign out.</li>
          </ul>
          <p className="mt-3">
            Feedback and suggestions are collected anonymously, and the dashboard never tries to link them to a person.
            Payment proofs and phone numbers are never stored.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold text-stone-900">Sharing</h2>
          <p>
            We do not sell, share or give your information to anyone outside the MS committee. The data is stored with
            Google (Google Sheets) and the dashboard is hosted by Vercel, who process it only to provide those services.
          </p>
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold text-stone-900">Removing your data</h2>
          <p>
            To remove your access or ask what is stored about you, contact the MS committee. An administrator can
            remove you from the access list at any time.
          </p>
        </section>
      </div>
    </main>
  );
}
