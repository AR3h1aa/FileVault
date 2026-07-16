# 🚀 FileFlow — انتقال فایل آسان

آپلود و دانلود فایل با قابلیت آپلود تیکه‌ای (Chunked)، توقف/ادامه (Pause/Resume)، و آپلود موازی (Parallel)

## پیش‌نیازها

- **Node.js** 18+ یا **Bun** 
- **SQLite** (خودکار با Prisma نصب میشه)

## نحوه اجرا

### ۱. نصب وابستگی‌ها

```bash
npm install
# یا
bun install
```

### ۲. تنظیم دیتابیس

فایل `.env` در ریشه پروژه بسازید:

```env
DATABASE_URL="file:./db/custom.db"
```

سپس:

```bash
npx prisma db push
# یا
bun run db:push
```

### ۳. اجرای پروژه اصلی

```bash
npm run dev
# یا
bun run dev
```

سرور روی `http://localhost:3000` اجرا میشه.

### ۴. اجرای سرویس نوتیفیکیشن (WebSocket)

در یه ترمینال جداگانه:

```bash
cd mini-services/notification-service
npm install
node index.ts
# یا
bun run dev
```

سرور نوتیفیکیشن روی پورت `3003` اجرا میشه.

## ساختار پروژه

```
fileflow/
├── src/
│   ├── app/
│   │   ├── page.tsx          ← صفحه اصلی (آپلود + گالری)
│   │   ├── layout.tsx        ← لایه اصلی + تم دارک
│   │   ├── globals.css       ← استایل و تم آبی
│   │   └── api/
│   │       ├── upload/       ← API آپلود تیکه‌ای
│   │       │   ├── init/     ← مقداردهی اولیه آپلود
│   │       │   ├── chunk/    ← دریافت هر تیکه
│   │       │   ├── complete/ ← چسباندن تیکه‌ها
│   │       │   └── status/   ← بررسی وضعیت
│   │       └── files/        ← API گالری فایل‌ها
│   │           ├── route.ts  ← لیست فایل‌ها
│   │           └── [id]/
│   │               ├── route.ts          ← حذف فایل
│   │               ├── download/route.ts ← دانلود
│   │               └── thumbnail/route.ts← تامنیل
│   ├── components/
│   │   ├── upload-zone.tsx          ← دراپ‌زون + لیست آپلود
│   │   ├── gallery.tsx              ← گالری با دسته‌بندی
│   │   ├── notification-provider.tsx← نوتیفیکیشن WebSocket
│   │   └── ui/                      ← کامپوننت‌های shadcn/ui
│   └── lib/
│       ├── upload-client.ts  ← Zustand store کلاینت
│       ├── upload-store.ts   ← وضعیت آپلود سرور
│       └── db.ts             ← کلاینت Prisma
├── prisma/
│   └── schema.prisma         ← اسکیمای دیتابیس
├── mini-services/
│   └── notification-service/ ← سرویس WebSocket
│       ├── index.ts
│       └── package.json
└── public/
    └── manifest.json         ← مانیفست PWA
```

## قابلیت‌ها

| قابلیت | توضیح |
|---|---|
| 🧩 آپلود تیکه‌ای | فایل‌ها به تیکه‌های ۱ مگابایتی تقسیم و ارسال میشن |
| ⏸️ توقف/ادامه | آپلود رو متوقف و بعد ادامه بدید |
| ⚡ آپلود موازی | چند فایل همزمان آپلود بشه (قابل خاموش کردن) |
| 📂 دسته‌بندی | تصاویر، ویدیو، صوتی، فشرده، اسناد، سایر |
| 🖼️ تامنیل خودکار | عکس‌ها و ویدیوها تامنیل خودکار میگیرن |
| 🔔 نوتیفیکیشن بلادرنگ | با WebSocket اعلان فایل جدید |
| 📱 PWA | روی گوشی نصب میشه مثل اپلیکیشن |
| 🌙 دارک مود آبی | تم آبی تیره با قابلیت تغییر به لایت |
