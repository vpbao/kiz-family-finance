"use client";

import Link from "next/link";
import { Home, Wallet, PieChart, Info, Settings, LogOut } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function Sidebar({ className }: React.HTMLAttributes<HTMLDivElement>) {
  const { logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className={cn("border-r h-screen hidden md:flex flex-col w-64 sticky top-0", className)}>
      <div className="flex-1 overflow-y-auto space-y-4 py-4">
        <div className="px-3 py-2">
          <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
            Kiz&apos;s Family
          </h2>
          <div className="space-y-1">
            <Button variant={pathname === "/" ? "secondary" : "ghost"} className="w-full justify-start" asChild>
              <Link href="/">
                <Home className="mr-2 h-4 w-4" />
                Tổng quan
              </Link>
            </Button>
            <Button variant={pathname === "/jars" ? "secondary" : "ghost"} className="w-full justify-start" asChild>
              <Link href="/jars">
                <Wallet className="mr-2 h-4 w-4" />
                Quỹ chi tiêu
              </Link>
            </Button>
            <Button variant={pathname === "/reports" ? "secondary" : "ghost"} className="w-full justify-start" asChild>
              <Link href="/reports">
                <PieChart className="mr-2 h-4 w-4" />
                Báo cáo
              </Link>
            </Button>
          </div>
        </div>
        <div className="px-3 py-2">
          <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
            Cài đặt
          </h2>
          <div className="space-y-1">
            <Button variant={pathname === "/settings" ? "secondary" : "ghost"} className="w-full justify-start" asChild>
              <Link href="/settings">
                <Settings className="mr-2 h-4 w-4" />
                Thiết lập
              </Link>
            </Button>
            <Button variant={pathname === "/about" ? "secondary" : "ghost"} className="w-full justify-start" asChild>
              <Link href="/about">
                <Info className="mr-2 h-4 w-4" />
                Thông tin
              </Link>
            </Button>
          </div>
        </div>
      </div>
      <div className="px-6 py-4 border-t shrink-0">
        <Button
          variant="outline"
          className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Đăng xuất
        </Button>
      </div>
    </div>
  );
}
