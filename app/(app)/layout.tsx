import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/roles";
import { Logo } from "@/components/logo";
import { BottomNav, SideNav } from "@/components/nav";
import { UserMenu } from "@/components/user-menu";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const isAdmin = can.manageUsers(user.role);

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-stone-200 bg-white px-4 py-5 md:flex">
        <div className="px-2">
          <Logo />
        </div>
        <div className="mt-8 flex-1">
          <SideNav isAdmin={isAdmin} />
        </div>
        <div className="border-t border-stone-100 pt-4">
          <UserMenu user={user} />
        </div>
      </aside>

      {/* Phone header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Logo />
        <UserMenu user={user} compact />
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-10">{children}</main>

      <BottomNav isAdmin={isAdmin} />
    </div>
  );
}
