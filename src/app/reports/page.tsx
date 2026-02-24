"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { getAllTransactions, deleteTransaction } from "@/lib/actions/transactions";
import { getJars } from "@/lib/actions/jars";
import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowDownIcon, ArrowUpIcon, ArrowRightLeftIcon, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Transaction = {
  id: string;
  amount: number;
  date: Date;
  type: string;
  month: string;
  note: string | null;
  category: { id: string; name: string; icon: string | null } | null;
  fromJar: { id: string; name: string } | null;
  toJar: { id: string; name: string } | null;
};

export default function ReportsPage() {
  const { role } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [jars, setJars] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [currentMonth, setCurrentMonth] = useState(() => {
    const startDate = new Date(2026, 2, 1);
    const now = new Date();
    const selected = now >= startDate ? now : startDate;
    return `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedJar, setSelectedJar] = useState<string>("ALL");

  const monthOptions = (() => {
    const options = [];
    const start = new Date(2026, 2, 1);
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 1);
    const current = new Date(start);
    while (current <= end) {
      const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
      const label = `Tháng ${current.getMonth() + 1}, ${current.getFullYear()}`;
      options.push({ value, label });
      current.setMonth(current.getMonth() + 1);
    }
    return options.reverse();
  })();

  useEffect(() => {
    const loadData = async () => {
      if (!role) return;
      setLoading(true);

      const [txRes, jarRes] = await Promise.all([
        getAllTransactions(role, currentMonth === "ALL" ? undefined : currentMonth),
        getJars(role)
      ]);

      if (txRes.success && txRes.data) {
        setTransactions(txRes.data as unknown as Transaction[]);
      }
      if (jarRes.success && jarRes.data) {
        setJars(jarRes.data);
      }

      setLoading(false);
    };

    loadData();
  }, [role, currentMonth]);

  const handleDelete = async (id: string) => {
    if (!role) return;
    if (!confirm("Bạn có chắc chắn muốn xóa giao dịch này?")) return;

    try {
      const res = await deleteTransaction(id, role);
      if (res.success) {
        setTransactions(prev => prev.filter(t => t.id !== id));
      } else {
        alert(res.error || "Lỗi khi xóa giao dịch");
      }
    } catch (err) {
      console.error(err);
      alert("Đã xảy ra lỗi");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(date));
  };

  const filteredTransactions = transactions.filter(tx => {
    if (selectedJar === "ALL") return true;
    return tx.fromJar?.id === selectedJar || tx.toJar?.id === selectedJar;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lịch sử giao dịch</h1>
          <p className="text-muted-foreground mt-1">Tra cứu chi tiết mọi biến động tài chính.</p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={currentMonth} onValueChange={setCurrentMonth}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue placeholder="Tháng" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả các tháng</SelectItem>
              {monthOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedJar} onValueChange={setSelectedJar}>
            <SelectTrigger className="w-[160px] bg-white">
              <SelectValue placeholder="Lọc theo hũ" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả ví & hũ</SelectItem>
              {jars.map(jar => (
                <SelectItem key={jar.id} value={jar.id}>{jar.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border bg-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground animate-pulse">Đang tải dữ liệu...</div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground border-dashed">Chưa có giao dịch nào được ghi nhận.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Hạng mục</TableHead>
                  <TableHead>Từ Nguồn/Hũ</TableHead>
                  <TableHead>Vào Hũ</TableHead>
                  <TableHead className="max-w-[150px]">Ghi chú</TableHead>
                  <TableHead className="text-right">Số tiền</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {formatDate(tx.date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {tx.type === "INCOME" ? (
                        <span className="flex items-center text-blue-600 font-medium bg-blue-50 w-fit px-2 py-1 rounded-sm text-xs">
                          <ArrowDownIcon className="mr-1 h-3 w-3" /> THU NHẬP
                        </span>
                      ) : tx.type === "EXPENSE" ? (
                        <span className="flex items-center text-red-600 font-medium bg-red-50 w-fit px-2 py-1 rounded-sm text-xs">
                          <ArrowUpIcon className="mr-1 h-3 w-3" /> CHI TIÊU
                        </span>
                      ) : (
                        <span className="flex items-center text-purple-600 font-medium bg-purple-50 w-fit px-2 py-1 rounded-sm text-xs">
                          <ArrowRightLeftIcon className="mr-1 h-3 w-3" /> PHÂN BỔ
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {tx.category ? (
                        <span className="flex items-center gap-1.5">
                          <span>{tx.category.icon}</span> {tx.category.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">-</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{tx.fromJar?.name || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap">{tx.toJar?.name || "-"}</TableCell>
                    <TableCell className="max-w-[150px] truncate" title={tx.note || ""}>
                      {tx.note || <span className="text-muted-foreground italic">-</span>}
                    </TableCell>
                    <TableCell className="text-right font-medium whitespace-nowrap">
                      <span
                        className={
                          tx.type === "INCOME"
                            ? "text-blue-600"
                            : tx.type === "EXPENSE" || tx.type === "ALLOCATION"
                            ? "text-red-600"
                            : ""
                        }
                      >
                        {tx.type === "EXPENSE" || tx.type === "ALLOCATION" ? "-" : "+"}
                        {formatCurrency(tx.amount)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                          onClick={() => handleDelete(tx.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Xóa</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
