"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "./auth-context";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { role, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading) {
      if (!role && pathname !== "/login") {
        router.replace("/login");
      } else if (role && pathname === "/login") {
        router.replace("/");
      }
    }
  }, [role, isLoading, pathname, router]);

  if (isLoading || (!role && pathname !== "/login")) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin mb-4"></div>
          <p className="text-muted-foreground text-sm">Đang tải cấu hình gia đình...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
