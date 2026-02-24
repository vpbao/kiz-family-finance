"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth/auth-context";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  closeMonth,
} from "@/lib/actions/categories";
import {
  getRecurringTransactions,
  createRecurring,
  deleteRecurring,
  applyRecurring,
} from "@/lib/actions/recurring";
import { getJars } from "@/lib/actions/jars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, Plus, Archive, RefreshCw, Play } from "lucide-react";

type Category = {
  id: string;
  name: string;
  icon: string | null;
  type: string;
};

type SimpleJar = { id: string; name: string };

type RecurringItem = {
  id: string;
  name: string;
  amount: number;
  type: string;
  fromJar: SimpleJar | null;
  toJar: SimpleJar | null;
  dayOfMonth: number;
  isActive: boolean;
};

const COMMON_ICONS = ["🍔", "🛒", "🏥", "📚", "⚡", "🏠", "🚗", "✈️", "👗", "💄", "🎮", "💰", "💼", "📈", "🎁"];

const MONTH_OPTIONS = (() => {
  const options = [];
  const start = new Date(2026, 2, 1);
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const current = new Date(start);
  while (current <= end) {
    const value = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`;
    const label = `Tháng ${current.getMonth() + 1}, ${current.getFullYear()}`;
    options.push({ value, label });
    current.setMonth(current.getMonth() + 1);
  }
  return options.reverse();
})();

export default function SettingsPage() {
  const { role } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [jars, setJars] = useState<SimpleJar[]>([]);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Category dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("🍔");
  const [catType, setCatType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [saving, setSaving] = useState(false);

  // Delete dialog state
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Close month state
  const [closeMonthValue, setCloseMonthValue] = useState(() => MONTH_OPTIONS[0]?.value || "");
  const [closeMonthLoading, setCloseMonthLoading] = useState(false);
  const [closeResult, setCloseResult] = useState<{ total: number; details: { jarName: string; amount: number }[] } | null>(null);

  // Recurring state
  const [recurringDialogOpen, setRecurringDialogOpen] = useState(false);
  const [recName, setRecName] = useState("");
  const [recAmount, setRecAmount] = useState("");
  const [recType, setRecType] = useState<"INCOME" | "EXPENSE" | "ALLOCATION">("EXPENSE");
  const [recFromJar, setRecFromJar] = useState("");
  const [recToJar, setRecToJar] = useState("");
  const [recDay, setRecDay] = useState("1");
  const [recApplyMonth, setRecApplyMonth] = useState(() => MONTH_OPTIONS[0]?.value || "");
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyResult, setApplyResult] = useState<string | null>(null);

  const loadCategories = async () => {
    const [catRes, jarRes, recRes] = await Promise.all([
      getCategories(),
      role ? getJars(role) : Promise.resolve({ success: true, data: [] }),
      role ? getRecurringTransactions(role) : Promise.resolve({ success: true, data: [] }),
    ]);
    if (catRes.success && catRes.data) setCategories(catRes.data);
    if (jarRes.success && jarRes.data) setJars(jarRes.data as SimpleJar[]);
    if (recRes.success && recRes.data) setRecurring(recRes.data as unknown as RecurringItem[]);
    setLoading(false);
  };

  useEffect(() => {
    loadCategories();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const openCreate = () => {
    setEditingCat(null);
    setCatName("");
    setCatIcon("🍔");
    setCatType("EXPENSE");
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon || "🍔");
    setCatType(cat.type as "INCOME" | "EXPENSE");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!catName.trim()) return;
    setSaving(true);
    if (editingCat) {
      await updateCategory(editingCat.id, { name: catName, icon: catIcon, type: catType });
    } else {
      await createCategory({ name: catName, icon: catIcon, type: catType });
    }
    await loadCategories();
    setDialogOpen(false);
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteCategory(deleteId);
    setDeleteId(null);
    await loadCategories();
  };

  const handleCloseMonth = async () => {
    if (!role || !closeMonthValue) return;
    setCloseMonthLoading(true);
    setCloseResult(null);
    const res = await closeMonth(role, closeMonthValue);
    if (res.success && res.data) {
      setCloseResult({ total: res.data.totalCarryOver, details: res.data.carryOvers });
    } else {
      alert(res.error || "Đã có lỗi xảy ra");
    }
    setCloseMonthLoading(false);
  };

  const handleCreateRecurring = async () => {
    if (!role || !recName.trim() || !recAmount) return;
    setSaving(true);
    await createRecurring(role, {
      name: recName,
      amount: parseInt(recAmount.replace(/[^0-9]/g, ""), 10),
      type: recType,
      fromJarId: recFromJar && recFromJar !== "none" ? recFromJar : undefined,
      toJarId: recToJar && recToJar !== "none" ? recToJar : undefined,
      dayOfMonth: parseInt(recDay, 10) || 1,
    });
    await loadCategories();
    setRecurringDialogOpen(false);
    setRecName(""); setRecAmount(""); setRecFromJar(""); setRecToJar(""); setRecDay("1");
    setSaving(false);
  };

  const handleDeleteRecurring = async (id: string) => {
    if (!confirm("Xóa giao dịch định kỳ này?")) return;
    await deleteRecurring(id);
    await loadCategories();
  };

  const handleApplyRecurring = async () => {
    if (!role || !recApplyMonth) return;
    setApplyLoading(true);
    setApplyResult(null);
    const res = await applyRecurring(role, recApplyMonth);
    if (res.success && res.data) {
      setApplyResult(`✅ Đã tạo ${res.data.created} giao dịch cho ${recApplyMonth}`);
    } else {
      setApplyResult(`❌ Lỗi: ${res.error}`);
    }
    setApplyLoading(false);
  };

  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  const formatVND = (amount: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);

  return (
    <div className="flex flex-col gap-8 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Thiết lập</h1>
        <p className="text-muted-foreground mt-1">Quản lý danh mục và cài đặt hệ thống</p>
      </div>

      {/* ── Đóng tháng ── */}
      <section className="rounded-xl border bg-card p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Archive className="h-5 w-5 text-amber-500" />
            Đóng tháng
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Chuyển toàn bộ số dư còn lại trong các Hũ vào Hũ Tiết kiệm.
          </p>
        </div>
        <div className="flex gap-3 items-center">
          <Select value={closeMonthValue} onValueChange={setCloseMonthValue}>
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            onClick={handleCloseMonth}
            disabled={closeMonthLoading}
            className="border-amber-400 text-amber-600 hover:bg-amber-50"
          >
            {closeMonthLoading ? "Đang xử lý..." : "Đóng tháng"}
          </Button>
        </div>
        {closeResult && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-4 space-y-2">
            <p className="font-medium text-green-700">
              ✅ Đã đóng tháng thành công! Tổng chuyển vào Tiết kiệm: {formatVND(closeResult.total)}
            </p>
            <ul className="text-sm text-green-600 space-y-0.5">
              {closeResult.details.map((d, i) => (
                <li key={i}>
                  • {d.jarName}: {formatVND(d.amount)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* ── Danh mục ── */}
      <section className="rounded-xl border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Danh mục chi tiêu</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Thêm, sửa, xóa danh mục để phân loại giao dịch.</p>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" />
            Thêm mới
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Đang tải...</p>
        ) : (
          <div className="space-y-4">
            {/* Income */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-500 mb-2">
                Thu nhập ({incomeCategories.length})
              </p>
              <div className="space-y-1">
                {incomeCategories.length === 0 && (
                  <p className="text-sm text-muted-foreground pl-1">Chưa có danh mục</p>
                )}
                {incomeCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-muted/50 group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.icon}</span>
                      <span className="text-sm font-medium">{cat.name}</span>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(cat)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => setDeleteId(cat.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Expense */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-red-500 mb-2">
                Chi tiêu ({expenseCategories.length})
              </p>
              <div className="space-y-1">
                {expenseCategories.length === 0 && (
                  <p className="text-sm text-muted-foreground pl-1">Chưa có danh mục</p>
                )}
                {expenseCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-muted/50 group"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.icon}</span>
                      <span className="text-sm font-medium">{cat.name}</span>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(cat)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => setDeleteId(cat.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── Giao dịch định kỳ ── */}
      <section className="rounded-xl border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-purple-500" />
              Giao dịch định kỳ
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">Tạo template và áp dụng đầu mỗi tháng.</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => setRecurringDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Thêm
          </Button>
        </div>

        {/* Apply month panel */}
        <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg flex-wrap">
          <Play className="h-4 w-4 text-purple-500 shrink-0" />
          <Select value={recApplyMonth} onValueChange={setRecApplyMonth}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleApplyRecurring} disabled={applyLoading} className="bg-purple-600 hover:bg-purple-700 text-white">
            {applyLoading ? "Đang tạo..." : "Áp dụng tháng"}
          </Button>
        </div>
        {applyResult && <p className="text-sm font-medium">{applyResult}</p>}

        {/* Recurring list */}
        <div className="space-y-1">
          {recurring.length === 0 ? (
            <p className="text-sm text-muted-foreground pl-1">Chưa có giao dịch định kỳ nào.</p>
          ) : (
            recurring.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-muted/50 group">
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${
                    r.type === "INCOME" ? "bg-blue-100 text-blue-700" : r.type === "EXPENSE" ? "bg-red-100 text-red-700" : "bg-purple-100 text-purple-700"
                  }`}>{r.type}</span>
                  <div>
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.amount.toLocaleString("vi-VN")} đ • Ngày {r.dayOfMonth}/tháng
                      {r.fromJar ? ` • Từ: ${r.fromJar.name}` : ""}
                      {r.toJar ? ` • Đến: ${r.toJar.name}` : ""}
                    </p>
                  </div>
                </div>
                <Button size="icon" variant="ghost"
                  className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100"
                  onClick={() => handleDeleteRecurring(r.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* ── Category Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingCat ? "Sửa danh mục" : "Thêm danh mục"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tên danh mục</label>
              <Input
                placeholder="Ví dụ: Ăn uống, Đi lại..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Loại</label>
              <Select value={catType} onValueChange={(v) => setCatType(v as "INCOME" | "EXPENSE")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">Chi tiêu</SelectItem>
                  <SelectItem value="INCOME">Thu nhập</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Biểu tượng</label>
              <div className="grid grid-cols-8 gap-1">
                {COMMON_ICONS.map((icon) => (
                  <button key={icon} type="button" onClick={() => setCatIcon(icon)}
                    className={`h-9 w-9 rounded-md text-xl flex items-center justify-center transition-colors ${
                      catIcon === icon ? "bg-primary/15 ring-2 ring-primary" : "hover:bg-muted"
                    }`}>
                    {icon}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-muted-foreground">Hoặc nhập emoji:</span>
                <Input value={catIcon} onChange={(e) => setCatIcon(e.target.value)} className="w-20 text-center text-lg" maxLength={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={saving || !catName.trim()}>
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Recurring Dialog ── */}
      <Dialog open={recurringDialogOpen} onOpenChange={setRecurringDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Thêm giao dịch định kỳ</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tên</label>
              <Input placeholder="Lương Ba Kiz, Tiền điện..." value={recName} onChange={e => setRecName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Loại</label>
                <Select value={recType} onValueChange={v => setRecType(v as "INCOME" | "EXPENSE" | "ALLOCATION")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INCOME">Thu nhập</SelectItem>
                    <SelectItem value="EXPENSE">Chi tiêu</SelectItem>
                    <SelectItem value="ALLOCATION">Phân bổ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Ngày/tháng</label>
                <Input type="number" min="1" max="28" value={recDay} onChange={e => setRecDay(e.target.value)} placeholder="1" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Số tiền (VND)</label>
              <Input type="number" placeholder="5000000" value={recAmount} onChange={e => setRecAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Từ Hũ</label>
              <Select value={recFromJar} onValueChange={setRecFromJar}>
                <SelectTrigger><SelectValue placeholder="(không chọn)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  {jars.map(j => <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {recType === "ALLOCATION" && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Đến Hũ</label>
                <Select value={recToJar} onValueChange={setRecToJar}>
                  <SelectTrigger><SelectValue placeholder="(không chọn)" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {jars.map(j => <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecurringDialogOpen(false)}>Huỷ</Button>
            <Button onClick={handleCreateRecurring} disabled={saving || !recName.trim() || !recAmount}>
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa?</AlertDialogTitle>
            <AlertDialogDescription>
              Danh mục sẽ bị xóa vĩnh viễn. Các giao dịch liên quan sẽ không còn danh mục.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
