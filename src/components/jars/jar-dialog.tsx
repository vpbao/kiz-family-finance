"use client";
// trigger rebuild

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createJar, updateJar } from "@/lib/actions/jars";
import { useAuth } from "@/lib/auth/auth-context";
import { Plus, Edit2 } from "lucide-react";

export function JarDialog({
  mode = "create",
  jar,
  onSuccess,
}: {
  mode?: "create" | "edit";
  jar?: { id: string; name: string; type: string };
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(jar?.name || "");
  const [type, setType] = useState<"SHARED" | "PRIVATE">(
    (jar?.type as "SHARED" | "PRIVATE") || "SHARED"
  );
  const [loading, setLoading] = useState(false);
  const { role } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !role) return;

    setLoading(true);

    try {
      let res;
      if (mode === "create") {
        res = await createJar({ name, type }, role);
      } else if (jar?.id) {
        res = await updateJar(jar.id, { name, type }, role);
      }

      if (res?.success) {
        setOpen(false);
        if (mode === "create") {
          setName("");
          setType("SHARED");
        }
        if (onSuccess) onSuccess();
      } else {
        alert(res?.error || "Đã có lỗi xảy ra");
      }
    } catch (err) {
      console.error(err);
      alert("Đã có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Thêm Quỹ Mới
          </Button>
        ) : (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Edit2 className="h-4 w-4" />
            <span className="sr-only">Sửa quỹ</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-106.25">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Thêm Quỹ Mới" : "Sửa Quỹ Chi Tiêu"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Tạo một quỹ mới để quản lý dòng tiền của bạn."
              : "Cập nhật thông tin cho quỹ này."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="jarName">Tên quỹ</Label>
            <Input
              id="jarName"
              placeholder="VD: Quỹ Du lịch, Thẻ Tín dụng..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="jarType">Loại quỹ</Label>
            <Select
              value={type}
              onValueChange={(val: "SHARED" | "PRIVATE") => setType(val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn loại quỹ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SHARED">Quỹ hiển thị chung</SelectItem>
                <SelectItem value="PRIVATE">Quỹ cá nhân (Bí mật)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              * Quỹ cá nhân sẽ chỉ hiển thị với người tạo ra quỹ đó.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading || !name}>
              {loading ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
