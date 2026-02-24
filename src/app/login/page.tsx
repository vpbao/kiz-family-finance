"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function LoginPage() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Kiz&apos;s Family</CardTitle>
          <CardDescription>Chọn danh tính để đăng nhập</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid grid-cols-2 gap-4">
            <Button
              variant="outline"
              className="h-32 flex flex-col items-center justify-center gap-3 hover:border-primary hover:bg-primary/5"
              onClick={() => login("HUSBAND")}
            >
              <Avatar className="h-12 w-12 border-2 border-primary/20 bg-blue-50 text-blue-600">
                <AvatarFallback className="bg-transparent text-lg font-bold">🧔🏻</AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                <p className="font-medium lead-none">Ba Kiz</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-32 flex flex-col items-center justify-center gap-3 hover:border-primary hover:bg-primary/5"
              onClick={() => login("WIFE")}
            >
              <Avatar className="h-12 w-12 border-2 border-primary/20 bg-pink-50 text-pink-600">
                <AvatarFallback className="bg-transparent text-lg font-bold">👩🏻</AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                <p className="font-medium lead-none">Mẹ Kiz</p>
              </div>
            </Button>
          </div>
          <div className="text-center text-sm text-muted-foreground mt-4">
            Bảo mật nội bộ qua Local Network
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
