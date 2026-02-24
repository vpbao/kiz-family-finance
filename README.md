<div align="center">

# 🐷 Kiz's Family Finance

### Hệ thống Quản lý Tài chính Gia đình

> **Đơn giản — Trực quan — Dành riêng cho vợ chồng Kiz.**

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel)
![PWA](https://img.shields.io/badge/PWA-Ready-7C3AED)

</div>

---

## ✨ Tính năng chính

| Tính năng | Mô tả |
|---|---|
| 🏠 **Dashboard** | Tổng quan thu chi, biểu đồ cơ cấu chi tiêu (Donut Chart), xu hướng 4 tháng (Bar Chart) |
| 🏺 **Quỹ chi tiêu (Jars)** | Quản lý nhiều hũ (Quỹ Chung, Tiền học, Tiền chợ, Tiết kiệm...) với budget tracking |
| 💸 **Giao dịch** | Thu tiền, Chi tiền, Phân bổ ngân sách giữa các hũ — đầy đủ CRUD |
| 📊 **Báo cáo** | Bảng lịch sử giao dịch chi tiết theo tháng, lọc theo loại |
| 🔄 **Giao dịch định kỳ** | Tạo template (lương, tiền điện...) rồi áp dụng 1 click mỗi tháng |
| ⚙️ **Cài đặt** | Quản lý danh mục, đóng tháng (chuyển dư vào tiết kiệm) |
| 📱 **PWA** | Cài lên điện thoại như app native, hỗ trợ offline |
| 👫 **Lite Auth** | Chồng / Vợ đăng nhập riêng, dữ liệu cá nhân được bảo mật |

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (React 19, Turbopack)
- **Language**: TypeScript
- **Database**: PostgreSQL via [Supabase](https://supabase.com/) (free tier)
- **ORM**: [Prisma](https://www.prisma.io/)
- **UI**: [shadcn/ui](https://ui.shadcn.com/) + Tailwind CSS 4
- **Charts**: [Recharts](https://recharts.org/)
- **Deploy**: [Vercel](https://vercel.com/)

---

## 🚀 Cài đặt & Chạy

### Yêu cầu
- Node.js >= 18
- Tài khoản [Supabase](https://supabase.com/) (miễn phí)

### Bước 1: Clone & Install

```bash
git clone https://github.com/vpbao/kiz-family-finance.git
cd kiz-family-finance
npm install
```

### Bước 2: Cấu hình Database

Tạo file `.env` ở thư mục gốc:

```env
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
```

> Lấy connection string từ **Supabase Dashboard → Settings → Database → Connection pooling (Session mode)**

### Bước 3: Khởi tạo Database

```bash
npx prisma migrate dev --name init
npx tsx prisma/seed.ts
```

### Bước 4: Chạy App

```bash
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000) 🎉

---

## 📱 Cài PWA lên điện thoại

1. **Android**: Chrome → Menu ⋮ → *"Thêm vào màn hình chính"*
2. **iPhone**: Safari → Share ↗ → *"Thêm vào Màn hình chính"*

---

## 📂 Cấu trúc dự án

```
kiz-family-finance/
├── prisma/
│   ├── schema.prisma      # Database schema (6 models)
│   ├── seed.ts             # Dữ liệu mẫu
│   └── migrations/         # PostgreSQL migrations
├── public/
│   ├── manifest.json       # PWA manifest
│   ├── sw.js               # Service Worker
│   └── icons/              # App icons (192 & 512px)
├── src/
│   ├── app/                # Next.js App Router pages
│   │   ├── page.tsx        # Dashboard
│   │   ├── jars/           # Quỹ chi tiêu
│   │   ├── reports/        # Báo cáo
│   │   ├── settings/       # Cài đặt
│   │   ├── login/          # Đăng nhập
│   │   └── about/          # Hướng dẫn
│   ├── components/         # React components
│   │   ├── ui/             # shadcn/ui primitives
│   │   ├── layout/         # Sidebar, Navbar
│   │   ├── transactions/   # Dialog thêm/sửa giao dịch
│   │   └── analytics/      # Biểu đồ chi tiêu
│   └── lib/
│       ├── db.ts           # Prisma Client singleton
│       ├── actions/        # Server Actions (CRUD)
│       └── auth/           # Auth context & guard
└── .env                    # Environment variables (không commit)
```

---

## 🗄️ Database Schema

```
User ──< Transaction >── Category
  │           │
  │      ┌────┴────┐
  │      ↓         ↓
  └──< Jar >── JarBudget
         │
         └──< RecurringTransaction
```

**6 Models**: `User`, `Jar`, `Category`, `Transaction`, `JarBudget`, `RecurringTransaction`

---

## 📝 License

Private project — Made with ❤️ for Kiz's Family.
