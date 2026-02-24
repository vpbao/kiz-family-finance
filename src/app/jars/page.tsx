"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import { getJarsWithBalance, deleteJar } from "@/lib/actions/jars";
import { getJarBudgets, setJarBudget, deleteJarBudget } from "@/lib/actions/budget";
import { JarDialog } from "@/components/jars/jar-dialog";
import { AllocateDialog } from "@/components/transactions/allocate-dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Target, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";


type JarWithStats = {
  id: string;
  name: string;
  type: string;
  ownerId: string | null;
  balance: number;
  allocated: number;
  spent: number;
};

export default function JarsPage() {
  const { role } = useAuth();
  const [jars, setJars] = useState<JarWithStats[]>([]);
  const [budgets, setBudgets] = useState<Record<string, number>>({}); // jarId -> budget amount
  const [editingBudget, setEditingBudget] = useState<string | null>(null); // jarId being edited
  const [budgetInput, setBudgetInput] = useState("");
  const [loading, setLoading] = useState(true);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const startDate = new Date(2026, 2, 1);
    const now = new Date();
    const selected = now >= startDate ? now : startDate;
    return `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}`;
  });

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

  const loadData = async () => {
    if (!role) return;
    setLoading(true);
    const [jarRes, budgetRes] = await Promise.all([
      getJarsWithBalance(role, currentMonth),
      getJarBudgets(currentMonth),
    ]);
    if (jarRes.success && jarRes.data) setJars(jarRes.data as JarWithStats[]);
    if (budgetRes.success && budgetRes.data) setBudgets(budgetRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [role, currentMonth]);

  const handleDelete = async (id: string) => {
    if (!role) return;
    if (!confirm("Bạn có chắc chắn muốn xóa quỹ này không?")) return;
    try {
      const res = await deleteJar(id, role);
      if (res.success) loadData();
      else alert(res.error || "Lỗi khi xóa quỹ");
    } catch (err) {
      console.error(err);
      alert("Đã xảy ra lỗi");
    }
  };

  const handleSaveBudget = async (jarId: string) => {
    const amount = parseInt(budgetInput.replace(/[^0-9]/g, ""), 10);
    if (isNaN(amount) || amount <= 0) {
      await deleteJarBudget(jarId, currentMonth);
      setBudgets(prev => { const n = {...prev}; delete n[jarId]; return n; });
    } else {
      await setJarBudget(jarId, currentMonth, amount);
      setBudgets(prev => ({ ...prev, [jarId]: amount }));
    }
    setEditingBudget(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const sharedJar = jars.find(j => j.type === 'SHARED' && j.name.includes('Quỹ Chung')) || jars.find(j => j.type === 'SHARED');
  const spendingJars = jars.filter(j => j.id !== sharedJar?.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Quản lý Hũ chi tiêu</h1>
          <p className="text-muted-foreground mt-1">Phân bổ ngân sách vào các hũ và theo dõi số dư.</p>
        </div>

        <div className="flex items-center gap-3">
          <Select value={currentMonth} onValueChange={setCurrentMonth}>
            <SelectTrigger className="w-[180px] bg-white">
              <SelectValue placeholder="Chọn tháng" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <AllocateDialog jars={jars} currentMonth={currentMonth} onSuccess={loadData} />
          <JarDialog mode="create" onSuccess={loadData} />
        </div>
      </div>

      {sharedJar && (
        <Card className="bg-gradient-to-br from-green-50 to-white shadow-sm border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl text-green-800 flex items-center gap-2">
              🌟 {sharedJar.name}
              <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-green-100 text-green-700">Nguồn tiền phân bổ</span>
            </CardTitle>
            <CardDescription>Số dư dùng để phân bổ vào các hũ khác</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900 mt-2">
              {formatCurrency(sharedJar.balance)}
            </div>
            <div className="text-sm text-muted-foreground mt-2">
              Đã phân bổ trong tháng: {formatCurrency(jars.filter(j => j.id !== sharedJar.id).reduce((sum, j) => sum + j.allocated, 0))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-2">
                <div className="h-4 bg-muted animate-pulse rounded w-1/2"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-1/3"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted animate-pulse rounded w-2/3 mt-2"></div>
              </CardContent>
            </Card>
          ))
        ) : spendingJars.length === 0 ? (
          <div className="col-span-full p-8 text-center text-muted-foreground border border-dashed rounded-lg">
            Chưa có hũ chi tiêu nào. Hãy tạo mới!
          </div>
        ) : (
          spendingJars.map((jar) => {
            const budget = budgets[jar.id]; // user-set budget
            const limitBasis = budget || jar.allocated; // fallback to allocated
            const percentage = limitBasis > 0 ? Math.min(100, (jar.spent / limitBasis) * 100) : 0;
            const isOver = jar.spent > limitBasis && limitBasis > 0;
            const isWarning = !isOver && percentage >= 75;
            const progressColor = isOver ? "bg-red-500" : isWarning ? "bg-amber-400" : "";

            return (
              <Card key={jar.id} className="relative group overflow-hidden flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex justify-between items-center">
                    <span>{jar.name}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${jar.type === 'SHARED' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                      {jar.type === 'SHARED' ? 'Gia đình' : 'Cá nhân'}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col gap-4">
                  <div>
                    <div className="text-2xl font-bold">{formatCurrency(jar.balance)}</div>
                    <p className="text-sm text-muted-foreground">Số dư chi cho tháng này</p>
                  </div>

                  {/* Budget / Spent progress */}
                  <div className="space-y-1.5 mt-auto pt-4 border-t">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Đã chi</span>
                      <span className="font-medium">
                        {formatCurrency(jar.spent)}
                        {budget ? ` / ${formatCurrency(budget)} (mục tiêu)` : ` / ${formatCurrency(jar.allocated)} (phân bổ)`}
                      </span>
                    </div>
                    <Progress
                      value={percentage}
                      className={`h-2 ${isOver ? "bg-red-100" : isWarning ? "bg-amber-100" : ""}`}
                      indicatorClassName={progressColor}
                    />
                    {isOver && <p className="text-[10px] text-red-500 text-right">Vượt hạn mức!</p>}
                    {isWarning && <p className="text-[10px] text-amber-500 text-right">Sắp đến giới hạn</p>}

                    {/* Budget inline editor */}
                    {editingBudget === jar.id ? (
                      <div className="flex items-center gap-1 mt-1">
                        <Input
                          autoFocus
                          className="h-7 text-xs"
                          placeholder="Nhập ngân sách (VND)..."
                          value={budgetInput}
                          onChange={e => setBudgetInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === "Enter") handleSaveBudget(jar.id);
                            if (e.key === "Escape") setEditingBudget(null);
                          }}
                        />
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleSaveBudget(jar.id)}>✓</Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingBudget(null)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        className="text-[10px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 mt-0.5"
                        onClick={() => { setEditingBudget(jar.id); setBudgetInput(budget ? String(budget) : ""); }}
                      >
                        <Target className="h-3 w-3" />
                        {budget ? `Sửa mục tiêu` : `Đặt ngân sách mục tiêu`}
                      </button>
                    )}
                  </div>
                </CardContent>

                {/* Hover actions */}
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <JarDialog mode="edit" jar={jar} onSuccess={loadData} />
                  <Button
                    variant="ghost" size="icon"
                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(jar.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Xóa</span>
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
