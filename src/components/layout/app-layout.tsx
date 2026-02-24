import { AuthProvider } from "@/lib/auth/auth-context";
import { AuthGuard } from "@/lib/auth/auth-guard";
import { Sidebar } from "./sidebar";
import { MobileNavbar } from "./mobile-navbar";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <AuthProvider>
      <AuthGuard>
        <div className="flex min-h-screen w-full flex-col bg-muted/40 font-sans antialiased">
          <MobileNavbar />
          <div className="flex flex-1">
            <Sidebar className="hidden md:flex flex-col" />
            <main className="flex-1 p-4 md:p-6 lg:p-8">
              {children}
            </main>
          </div>
        </div>
      </AuthGuard>
    </AuthProvider>
  );
}
