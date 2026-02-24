import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";

export function MobileNavbar() {
  return (
    <div className="flex h-14 items-center justify-between border-b px-4 md:hidden bg-background">
      <div className="font-semibold tracking-tight text-lg">Kiz&apos;s Family</div>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="p-0">
          <Sidebar className="w-full border-none pb-0 flex flex-col h-full" />
        </SheetContent>
      </Sheet>
    </div>
  );
}
