"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth/auth-context";
import { createTransaction, updateTransaction } from "@/lib/actions/transactions";

interface AddTransactionDialogProps {
  jars: { id: string; name: string; type?: string }[];
  transactionToEdit?: {
    id: string;
    amount: number;
    type: string;
    fromJarId: string | null;
    toJarId: string | null;
    note: string | null;
    date: Date | string;
  };
  trigger?: React.ReactNode;
}

export function AddTransactionDialog({ jars, transactionToEdit, trigger }: AddTransactionDialogProps) {
  const { role } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Initialize state based on transactionToEdit or defaults
  const [type, setType] = useState<"EXPENSE" | "INCOME">(
    (transactionToEdit?.type === "INCOME" ? "INCOME" : "EXPENSE")
  );

  // Find default jar for INCOME (Shared Jar) if available
  const sharedJar = jars.find(j => j.type === 'SHARED') || jars[0];

  const [jarId, setJarId] = useState(
    transactionToEdit?.fromJarId || transactionToEdit?.toJarId || sharedJar?.id || ""
  );
  const [amount, setAmount] = useState(transactionToEdit?.amount?.toString() || "");
  const [note, setNote] = useState(transactionToEdit?.note || "");

  const defaultDate = transactionToEdit?.date
    ? new Date(transactionToEdit.date).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];
  const [dateStr, setDateStr] = useState(defaultDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role || !amount || !jarId || !dateStr) return;

    setLoading(true);

    const parsedAmount = parseInt(amount.replace(/\D/g, ""), 10);
    const selectedDate = new Date(dateStr);
    const selectedMonth = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;

    const payload = {
      amount: parsedAmount,
      type: type,
      fromJarId: jarId,
      toJarId: undefined, // No longer used for INCOME/EXPENSE
      month: selectedMonth,
      date: selectedDate,
      note: note,
    };

    let result;
    if (transactionToEdit) {
      result = await updateTransaction(transactionToEdit.id, role, payload);
    } else {
      result = await createTransaction(role, payload);
    }

    setLoading(false);

    if (result.success) {
      setOpen(false);
      if (!transactionToEdit) {
        setAmount("");
        setNote("");
        setDateStr(new Date().toISOString().split('T')[0]);
      }
      // Assuming a page reload or state update handler is in the parent.
      // Usually, using router.refresh() or calling an onSuccess prop would be better,
      // but we will keep it simple and just reload for MVP simplicity if not provided.
      window.location.reload();
    } else {
      alert("Lỗi khi lưu giao dịch: " + result.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button size="sm" className="gap-1 bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4" />
            <span>Thêm Giao Dịch</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{transactionToEdit ? "Sửa giao dịch" : "Thêm giao dịch mới"}</DialogTitle>
          <DialogDescription>
            {transactionToEdit ? "Cập nhật thông tin giao dịch." : "Ghi lại hoạt động thu/chi."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={type === "EXPENSE" ? "default" : "outline"}
                onClick={() => setType("EXPENSE")}
                className={type === "EXPENSE" ? "bg-red-500 hover:bg-red-600 text-white" : ""}
              >
                CHI TIÊU
              </Button>
              <Button
                type="button"
                variant={type === "INCOME" ? "default" : "outline"}
                onClick={() => {
                  setType("INCOME");
                  const sJar = jars.find(j => j.type === 'SHARED');
                  if (sJar) setJarId(sJar.id);
                }}
                className={type === "INCOME" ? "bg-blue-500 hover:bg-blue-600 text-white" : ""}
              >
                THU NHẬP
              </Button>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="dateStr" className="text-left">Ngày giao dịch</Label>
              <Input
                id="dateStr"
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="amount" className="text-left">
                Số tiền
              </Label>
              <Input
                id="amount"
                type="text"
                placeholder="Ví dụ: 50,000"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setAmount(val ? Number(val).toLocaleString("en-US") : "");
                }}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="jar" className="text-left">
                Ví (Hũ) {type === "INCOME" ? "nhận" : "chi"}
              </Label>
              <select
                id="jar"
                className="flex h-10 items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={jarId}
                onChange={(e) => setJarId(e.target.value)}
                required
              >
                {jars.map((jar) => (
                  <option key={jar.id} value={jar.id}>
                    {jar.name} {jar.type === 'SHARED' ? '(Gia đình)' : '(Cá nhân)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="note" className="text-left">
                Ghi chú
              </Label>
              <Input
                id="note"
                placeholder="Ăn trưa, Đổ xăng, Mua sắm..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Đang lưu..." : "Lưu Giao Dịch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
