"use client";

import { Progress } from "@/components/ui/progress";

type BudgetData = {
  id: string;
  categoryId: string;
  categoryName: string;
  limit: number;
  spent: number;
  percentage: number;
};

export function BudgetProgress({ data }: { data: BudgetData[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-full min-h-62.5 items-center justify-center text-sm text-muted-foreground border border-dashed rounded-lg">
        Chưa có ngân sách nào được thiết lập.
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {data.map((b) => (
        <div key={b.id} className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{b.categoryName}</span>
            <span className="text-muted-foreground">
              {formatCurrency(b.spent)} / {formatCurrency(b.limit)}
            </span>
          </div>
          <Progress
            value={b.percentage}
            className={b.percentage >= 90 ? "[&>div]:bg-red-500" : b.percentage >= 75 ? "[&>div]:bg-yellow-500" : "[&>div]:bg-emerald-500"}
          />
          <p className="text-xs text-right text-muted-foreground">
            {b.percentage}%
          </p>
        </div>
      ))}
    </div>
  );
}
