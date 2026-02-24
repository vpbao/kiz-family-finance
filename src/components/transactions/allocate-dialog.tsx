"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth/auth-context";
import { createTransaction } from "@/lib/actions/transactions";
import { ArrowRightLeft, Loader2 } from "lucide-react";

export function AllocateDialog({
  jars,
  currentMonth,
  onSuccess
}: {
  jars: any[];
  currentMonth: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { role } = useAuth();
  const [amount, setAmount] = useState("");
  const [toJarId, setToJarId] = useState("");
  const [loading, setLoading] = useState(false);

  // Find the shared jar automatically
  const sharedJar = jars.find(j => j.type === 'SHARED' && j.name.includes("Quỹ Chung")) || jars.find(j => j.type === 'SHARED');
  const targetJars = jars.filter(j => j.id !== sharedJar?.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role || !sharedJar || !toJarId || !amount) return;

    setLoading(true);
    const numAmount = Number(amount.replace(/,/g, ""));

    const result = await createTransaction(role, {
      amount: numAmount,
      type: "ALLOCATION",
      month: currentMonth,
      date: new Date(),
      fromJarId: sharedJar.id,
      toJarId: toJarId,
      note: "Phân bổ đầu tháng",
    });

    setLoading(false);

    if (result.success) {
      setOpen(false);
      setAmount("");
      setToJarId("");
      onSuccess();
    } else {
      alert("Đã xảy ra lỗi: " + result.error);
    }
  };

  const currentBal = sharedJar?.balance || 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-purple-600 hover:bg-purple-700 text-white">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Phân bổ tiền
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Phân bổ tiền vào hũ chi tiêu</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <p className="text-sm text-muted-foreground">
              Tiền sẽ được trừ vào Quỹ Chung và cộng vào Hũ bạn chọn. Số dư Quỹ Chung hiện tại: <span className="font-bold text-green-600">{currentBal.toLocaleString()} đ</span>
            </p>

            <div className="grid gap-2">
              <Label htmlFor="toJarId">Phân bổ vào Hũ</Label>
              <Select value={toJarId} onValueChange={setToJarId} required>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn Hũ nhận tiền" />
                </SelectTrigger>
                <SelectContent>
                  {targetJars.map((jar) => (
                    <SelectItem key={jar.id} value={jar.id}>
                      {jar.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="amount">Số tiền (VNĐ)</Label>
              <Input
                id="amount"
                type="text"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setAmount(val ? Number(val).toLocaleString("en-US") : "");
                }}
                placeholder="VD: 5,000,000"
                required
              />
              {amount && Number(amount.replace(/,/g, "")) > currentBal && (
                <p className="text-xs text-red-500">Số tiền phân bổ vượt quá số dư Quỹ Chung!</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading || !toJarId || !amount || Number(amount.replace(/,/g, "")) > currentBal}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Xác nhận
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
