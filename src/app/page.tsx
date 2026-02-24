"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/auth-context";
import { getJarsWithBalance } from "@/lib/actions/jars";
import { getRecentTransactions } from "@/lib/actions/transactions";
import { getDashboardStats, getMonthlyTrendData } from "@/lib/actions/analytics";
import { useEffect, useState } from "react";
import { AddTransactionDialog } from "@/components/transactions/add-transaction-dialog";
import { SpendingChart } from "@/components/analytics/spending-chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type Jar = {
  id: string;
  name: string;
  type: string;
  ownerId: string | null;
  balance: number;
  allocated: number;
  spent: number;
};

type Transaction = {
  id: string;
  amount: number;
  date: Date;
  type: string;
  month: string;
  note: string | null;
  fromJar: Jar | null;
  toJar: Jar | null;
};

export default function Dashboard() {
  const { role } = useAuth();

  // Month state (YYYY-MM)
  const [currentMonth, setCurrentMonth] = useState(() => {
    // System starts from March 2026
    const startDate = new Date(2026, 2, 1); // March 2026
    const now = new Date();
    const selected = now >= startDate ? now : startDate;
    return `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, "0")}`;
  });

  const [jars, setJars] = useState<Jar[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<{
    totalIncome: number;
    totalExpense: number;
    spendingByCategory: { name: string; value: number }[];
  }>({
    totalIncome: 0,
    totalExpense: 0,
    spendingByCategory: [],
  });
  const [trendData, setTrendData] = useState<{ month: string; income: number; expense: number }[]>([]);
  const [loading, setLoading] = useState(true);

  // Build last 4 months array (YYYY-MM format), always from 2026-03 onward
  const getLast4Months = () => {
    const months = [];
    const start = new Date(2026, 2, 1);
    for (let i = 3; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      if (d >= start) {
        months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
      }
    }
    // make sure we have at least 1 month
    if (months.length === 0) months.push("2026-03");
    return months;
  };

  // Generate month options starting from March 2026 up to current month + 2
  const monthOptions = (() => {
    const options = [];
    const start = new Date(2026, 2, 1); // March 2026
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 1); // 2 months ahead
    const current = new Date(start);
    while (current <= end) {
      const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`;
      const label = `Tháng ${current.getMonth() + 1}, ${current.getFullYear()}`;
      options.push({ value, label });
      current.setMonth(current.getMonth() + 1);
    }
    return options.reverse();
  })();

  useEffect(() => {
    async function loadData() {
      if (!role) return;
      setLoading(true);

      const trendMonths = getLast4Months();
      const [jarRes, txRes, statsRes, trendRes] = await Promise.all([
        getJarsWithBalance(role, currentMonth),
        getRecentTransactions(role, currentMonth),
        getDashboardStats(role, currentMonth),
        getMonthlyTrendData(role, trendMonths),
      ]);

      if (jarRes.success && jarRes.data) {
        setJars(jarRes.data as unknown as Jar[]);
      }

      if (txRes.success && txRes.data) {
        setTransactions(txRes.data as unknown as Transaction[]);
      }

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }

      if (trendRes.success && trendRes.data) {
        setTrendData(trendRes.data);
      }

      setLoading(false);
    }
    loadData();
  }, [role, currentMonth]);

  const sharedJar =
    jars.find((j) => j.type === "SHARED" && j.name.includes("Quỹ Chung")) ||
    jars.find((j) => j.type === "SHARED");

  // Lọc ra các hũ chi tiêu (bỏ Quỹ Chung, Tiết kiệm nếu cần, nhưng tạm hiện hết trừ Quỹ Chung)
  const spendingJars = jars.filter((j) => j.id !== sharedJar?.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">
          Tổng quan tài chính
        </h1>

        <div className="flex items-center gap-2">
          <Select value={currentMonth} onValueChange={setCurrentMonth}>
            <SelectTrigger className="w-[180px] bg-white">
              <SelectValue placeholder="Chọn tháng" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <AddTransactionDialog jars={jars} />
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Đang xem với tư cách:</span>
        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-white">
          {role === "HUSBAND" ? "🧔🏻 Ba Kiz" : "👩🏻 Mẹ Kiz"}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-blue-50 to-white shadow-sm border-blue-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">
              Tổng Thu ({currentMonth})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-24 bg-blue-100/50 animate-pulse rounded"></div>
            ) : (
              <div className="text-2xl font-bold text-blue-900">
                +{stats.totalIncome.toLocaleString()} đ
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-white shadow-sm border-red-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-800">
              Tổng Chi ({currentMonth})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-24 bg-red-100/50 animate-pulse rounded"></div>
            ) : (
              <div className="text-2xl font-bold text-red-900">
                -{stats.totalExpense.toLocaleString()} đ
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-white shadow-sm border-green-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-800">
              Số Dư Quỹ Chung
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-24 bg-green-100/50 animate-pulse rounded"></div>
            ) : (
              <div className="text-2xl font-bold text-green-900">
                {sharedJar ? `${sharedJar.balance.toLocaleString()} đ` : "0 đ"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7 mt-4">
        {/* Biểu đồ 1: Cơ cấu chi tiêu (Donut) */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Cơ cấu chi tiêu</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-48 w-48 rounded-full bg-muted animate-pulse"></div>
              </div>
            ) : stats.spendingByCategory.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-muted-foreground border border-dashed rounded-lg">
                Chưa có dữ liệu chi tiêu.
              </div>
            ) : (
              <SpendingChart data={stats.spendingByCategory} />
            )}
          </CardContent>
        </Card>

        {/* Biểu đồ 3: Tình hình phân bổ & chi tiêu các Hũ */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Tình hình sử dụng Hũ chi tiêu</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-6 animate-pulse mt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-2 bg-muted rounded w-full"></div>
                  </div>
                ))}
              </div>
            ) : spendingJars.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-10 border border-dashed rounded-lg">
                Chưa có hũ chi tiêu nào.
              </div>
            ) : (
              <div className="space-y-6 max-h-[300px] overflow-y-auto pr-2">
                {spendingJars.map((jar) => {
                  const percentage =
                    jar.allocated > 0
                      ? Math.min(100, (jar.spent / jar.allocated) * 100)
                      : 0;
                  const isOverBudget =
                    jar.spent > jar.allocated && jar.allocated > 0;

                  return (
                    <div key={jar.id} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{jar.name}</span>
                        <span className="text-muted-foreground">
                          {jar.spent.toLocaleString()} /{" "}
                          {jar.allocated.toLocaleString()} đ
                        </span>
                      </div>
                      <Progress
                        value={percentage}
                        className={`h-2 ${isOverBudget ? "bg-red-100" : ""}`}
                        indicatorClassName={isOverBudget ? "bg-red-500" : ""}
                      />
                      {isOverBudget && (
                        <p className="text-xs text-red-500 text-right">
                          Đã vượt mức phân bổ!
                        </p>
                      )}
                      {jar.allocated === 0 && jar.spent > 0 && (
                        <p className="text-xs text-amber-500 text-right">
                          Có chi tiêu nhưng chưa được phân bổ tiền.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Giao dịch gần đây */}
      <Card>
        <CardHeader>
          <CardTitle>Giao dịch gần đây</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              <div className="h-10 bg-muted animate-pulse rounded"></div>
              <div className="h-10 bg-muted animate-pulse rounded"></div>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-10 border border-dashed rounded-lg">
              Chưa có giao dịch nào được ghi nhận trong tháng này.
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 last:border-0 last:pb-0 gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">
                        {t.note ||
                          (t.type === "INCOME"
                            ? "Thu nhập"
                            : t.type === "EXPENSE"
                              ? "Chi tiêu"
                              : "Phân bổ")}
                      </p>
                      <span
                        className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm ${
                          t.type === "INCOME"
                            ? "bg-blue-100 text-blue-700"
                            : t.type === "EXPENSE"
                              ? "bg-red-100 text-red-700"
                              : "bg-purple-100 text-purple-700"
                        }`}
                      >
                        {t.type}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(t.date).toLocaleDateString("vi-VN")} •{" "}
                      {t.type === "INCOME"
                        ? `Vào: ${t.fromJar?.name}`
                        : t.type === "EXPENSE"
                          ? `Từ: ${t.fromJar?.name}`
                          : `${t.fromJar?.name} → ${t.toJar?.name}`}
                    </p>
                  </div>
                  <div
                    className={`font-semibold ${t.type === "INCOME" ? "text-blue-600" : t.type === "EXPENSE" ? "text-red-600" : "text-purple-600"}`}
                  >
                    {t.type === "EXPENSE" || t.type === "ALLOCATION"
                      ? "-"
                      : "+"}
                    {t.amount.toLocaleString()} đ
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Trend Chart: Thu/Chi theo tháng ── */}
      {trendData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Xu hướng 4 tháng</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trendData} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}tr`}
                />
                <Tooltip
                  formatter={(value: number) =>
                    `${value.toLocaleString("vi-VN")} đ`
                  }
                />
                <Legend />
                <Bar dataKey="income" name="Thu nhập" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Chi tiêu" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

    </div>
  );
}
