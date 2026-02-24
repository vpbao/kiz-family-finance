export default function AboutPage() {
  return (
    <div className="flex flex-col gap-8 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Về ứng dụng</h1>
        <p className="text-muted-foreground mt-1">Kiz&apos;s Family — Hệ thống quản lý tài chính gia đình</p>
      </div>

      <div className="rounded-xl border bg-card p-6 space-y-3">
        <h2 className="text-lg font-semibold">🎯 Cách hoạt động</h2>
        <p className="text-sm text-muted-foreground">Hệ thống hoạt động theo mô hình Hũ tiền theo tháng:</p>
        <ol className="space-y-3 mt-3">
          <li className="flex gap-3 items-start">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 text-sm font-bold">1</span>
            <div>
              <p className="font-medium">Thu nhập → Quỹ Chung</p>
              <p className="text-sm text-muted-foreground">Tất cả thu nhập (lương, kinh doanh...) đều vào Quỹ Chung gia đình.</p>
            </div>
          </li>
          <li className="flex gap-3 items-start">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 text-sm font-bold">2</span>
            <div>
              <p className="font-medium">Phân bổ → Các Hũ chi tiêu</p>
              <p className="text-sm text-muted-foreground">Đầu tháng, phân bổ tiền từ Quỹ Chung vào các Hũ: Tiền chợ, Tiền học, Điện nước...</p>
            </div>
          </li>
          <li className="flex gap-3 items-start">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700 text-sm font-bold">3</span>
            <div>
              <p className="font-medium">Chi tiêu → Trừ từ Hũ</p>
              <p className="text-sm text-muted-foreground">Mỗi khoản chi tiêu được ghi lại và trừ từ Hũ tương ứng.</p>
            </div>
          </li>
          <li className="flex gap-3 items-start">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 text-sm font-bold">4</span>
            <div>
              <p className="font-medium">Đóng tháng → Chuyển dư vào Tiết kiệm</p>
              <p className="text-sm text-muted-foreground">Cuối tháng, tiền dư trong các Hũ được tự động chuyển vào Hũ Tiết kiệm.</p>
            </div>
          </li>
        </ol>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 space-y-2">
          <h3 className="font-semibold">💡 Mẹo hay</h3>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            <li>• Phân bổ ngân sách vào đầu mỗi tháng</li>
            <li>• Ghi lại chi tiêu ngay khi chi để không bỏ sót</li>
            <li>• Kiểm tra Dashboard mỗi tuần để nắm tình hình</li>
            <li>• Dùng Báo cáo để phân tích xu hướng chi tiêu</li>
          </ul>
        </div>
        <div className="rounded-xl border bg-card p-5 space-y-2">
          <h3 className="font-semibold">🔒 Bảo mật dữ liệu</h3>
          <ul className="text-sm text-muted-foreground space-y-1.5">
            <li>• Dữ liệu lưu hoàn toàn trên thiết bị local</li>
            <li>• Không gửi dữ liệu lên bất kỳ máy chủ bên ngoài</li>
            <li>• Hũ Cá nhân chỉ hiển thị với người tạo</li>
          </ul>
        </div>
      </div>

      <div className="text-xs text-muted-foreground border-t pt-4">
        Kiz&apos;s Family v1.0 — Powered by Next.js + Prisma + SQLite
      </div>
    </div>
  );
}
