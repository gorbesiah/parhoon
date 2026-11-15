import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const TEST_PASSWORD = "Parhoon123!";

async function main() {
  await prisma.reviewLike.deleteMany();
  await prisma.review.deleteMany({ where: { parentId: { not: null } } });
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@parhoon.test",
      phone: "09120000000",
      passwordHash,
      displayName: "مدیر پرهون",
      anonymousName: "کاربر_۱۲۳۴",
      role: "admin",
    },
  });

  const userData = [
    ["user1@parhoon.test", "09120000001", "سارا احمدی", "کاربر_۲۸۴۱"],
    ["user2@parhoon.test", "09120000002", "امیر رضایی", "کاربر_۳۷۶۲"],
    ["user3@parhoon.test", "09120000003", "نگار کریمی", "کاربر_۴۱۹۵"],
    ["user4@parhoon.test", "09120000004", "حسین مرادی", "کاربر_۵۳۰۸"],
    ["user5@parhoon.test", "09120000005", "مریم نوری", "کاربر_۶۴۷۳"],
    ["user6@parhoon.test", "09120000006", "علی صادقی", "کاربر_۷۵۱۹"],
    ["user7@parhoon.test", "09120000007", "زهرا اکبری", "کاربر_۸۶۲۴"],
    ["user8@parhoon.test", "09120000008", "رضا حسینی", "کاربر_۹۱۷۶"],
    ["user9@parhoon.test", "09120000009", "الهام جعفری", "کاربر_۱۰۳۸"],
  ] as const;

  const users = await Promise.all(
    userData.map(([email, phone, displayName, anonymousName]) =>
      prisma.user.create({
        data: {
          email,
          phone,
          passwordHash,
          displayName,
          anonymousName,
          isAnonymous: email === "user4@parhoon.test",
          role: "user",
        },
      }),
    ),
  );

  const companies = await Promise.all(
    [
      {
        name: "شرکت فناوری آریا",
        description: "ارائه‌دهنده خدمات نرم‌افزاری و توسعه محصولات دیجیتال",
        address: "تهران، خیابان ولیعصر، پلاک ۱۲",
        phone: "021-88888888",
        website: "https://aria-tech.example",
        instagram: "@aria_tech",
        linkedin: "linkedin.com/company/aria-tech",
        latitude: 35.7219,
        longitude: 51.3347,
      },
      {
        name: "شرکت مهندسی نسل",
        description: "خدمات مشاوره، طراحی و اجرای پروژه‌های مهندسی",
        address: "اصفهان، خیابان چهارباغ، پلاک ۲۴",
        phone: "031-1234567",
        website: "https://nsl-engineering.example",
        instagram: "@nsl_engineering",
        linkedin: "linkedin.com/company/nsl-engineering",
        latitude: 32.6546,
        longitude: 51.668,
      },
      {
        name: "رستوران نسرین",
        description: "رستوران با غذاهای ایرانی و سنتی",
        address: "شیراز، بلوار زند، پلاک ۸",
        phone: "071-1234567",
        website: "https://nasrin-restaurant.example",
        instagram: "@nasrin_restaurant",
        linkedin: null,
        latitude: 29.5918,
        longitude: 52.5837,
      },
      {
        name: "شرکت حمل‌ونقل پارس",
        description: "خدمات حمل‌ونقل بار داخلی و ترانزیت کالا",
        address: "تبریز، خیابان آزادی، پلاک ۱۵",
        phone: "041-9876543",
        website: null,
        instagram: "@parsa_transport",
        linkedin: "linkedin.com/company/parsa-transport",
        latitude: 38.0962,
        longitude: 46.2738,
      },
      {
        name: "شرکت دام و طیور مهر",
        description: "پرورش دام و تولید محصولات تازه و بهداشتی",
        address: "کرج، بلوار شهید چمران، پلاک ۳۰",
        phone: "026-5555555",
        website: "https://mehr-poultry.example",
        instagram: "@mehr_poultry",
        linkedin: null,
        latitude: 35.8327,
        longitude: 50.9916,
      },
    ].map((company) => prisma.company.create({ data: company })),
  );

  const reviewData = [
    {
      content: "فرایند مصاحبه منظم بود و سؤال‌ها دقیقاً با شرح شغل هماهنگ بود.",
      rating: 5,
      tag: "interview",
      experienceDate: new Date("2025-08-12"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 0,
      companyIndex: 0,
    },
    {
      content: "همکاران محترم بودند و ساعت کاری در طول هفته قابل پیش‌بینی بود.",
      rating: 4,
      tag: "work",
      experienceDate: new Date("2025-07-03"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: true,
      userIndex: 1,
      companyIndex: 0,
    },
    {
      content: "مزایا در حد انتظار بود، اما روند تأیید چند مرحله طول کشید.",
      rating: 3,
      tag: "work",
      experienceDate: new Date("2025-05-19"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 2,
      companyIndex: 1,
    },
    {
      content: "در جلسه اولیه گفته شد امکان رشد و آموزش وجود دارد؛ جزئیات روشن نبود.",
      rating: 2,
      tag: "rumor",
      experienceDate: new Date("2025-04-08"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: true,
      userIndex: 3,
      companyIndex: 1,
    },
    {
      content: "محیط تمیز و پرسنل خوش‌برخورد بود و کیفیت غذا هم خوب بود.",
      rating: 4,
      tag: "other",
      experienceDate: new Date("2025-09-21"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 4,
      companyIndex: 2,
    },
    {
      content: "ساعت کاری منعطف بود و حجم کار در طول روز متعادل بود.",
      rating: 5,
      tag: "work",
      experienceDate: new Date("2025-06-14"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 5,
      companyIndex: 2,
    },
    {
      content: "برای مصاحبه فنی، درباره طراحی سیستم و تجربه پروژه‌های واقعی پرسیدند.",
      rating: 4,
      tag: "interview",
      experienceDate: new Date("2025-03-27"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: true,
      userIndex: 6,
      companyIndex: 3,
    },
    {
      content: "گفته می‌شد قراردادها منظم و به‌موقع پرداخت می‌شوند؛ تأیید مستقلی نداشتم.",
      rating: 3,
      tag: "rumor",
      experienceDate: new Date("2025-02-11"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 7,
      companyIndex: 3,
    },
    {
      content: "برنامه‌ریزی شیفت‌ها دقیق بود و امکان درخواست شیفت اضافه وجود داشت.",
      rating: 6,
      tag: "work",
      experienceDate: new Date("2025-10-05"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 8,
      companyIndex: 4,
    },
    {
      content: "بهداشت محل کار و آموزش اولیه ایمنی برای تازه‌کارها مناسب بود.",
      rating: 5,
      tag: "other",
      experienceDate: new Date("2025-01-30"),
      status: "approved",
      rejectionReason: null,
      isAnonymous: true,
      userIndex: 0,
      companyIndex: 4,
    },
    {
      content: "مصاحبه کوتاه بود و بیشتر روی تجربه فنی و نمونه‌کارها تمرکز داشت.",
      rating: 4,
      tag: "interview",
      experienceDate: new Date("2025-11-06"),
      status: "pending",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 1,
      companyIndex: 0,
    },
    {
      content: "برای شروع همکاری، زمان شروع و شرح دقیق مسئولیت‌ها هنوز نهایی نشده است.",
      rating: 5,
      tag: "work",
      experienceDate: new Date("2025-10-18"),
      status: "pending",
      rejectionReason: null,
      isAnonymous: false,
      userIndex: 2,
      companyIndex: 1,
    },
    {
      content: "یکی از مشکلات اصلی، تأخیر زیاد در پاسخ‌گویی به درخواست‌های شیفت بود.",
      rating: 2,
      tag: "work",
      experienceDate: new Date("2025-09-02"),
      status: "rejected",
      rejectionReason: "نظر حاوی اطلاعات شخصی قابل‌شناسایی و لحن نامناسب است.",
      isAnonymous: false,
      userIndex: 3,
      companyIndex: 2,
    },
  ] as const;

  const reviews = [];

  for (const [index, review] of reviewData.entries()) {
    reviews.push(
      await prisma.review.create({
        data: {
          content: review.content,
          rating: review.rating,
          tag: review.tag,
          experienceDate: review.experienceDate,
          status: review.status,
          rejectionReason: review.rejectionReason,
          isAnonymous: review.isAnonymous,
          userId: users[review.userIndex].id,
          companyId: companies[review.companyIndex].id,
          createdAt: new Date(`2026-11-${String(10 - Math.floor(index / 3)).padStart(2, "0")}T10:00:00.000Z`),
        },
      }),
    );
  }

  await prisma.review.createMany({
    data: [
      {
        content: "برای مصاحبه فعلی، نفر دوم را هم با همین توضیحات دعوت کردند.",
        rating: 5,
        tag: "interview",
        status: "approved",
        isAnonymous: false,
        userId: users[4].id,
        companyId: companies[0].id,
        parentId: reviews[0].id,
        createdAt: new Date("2026-11-11T12:00:00.000Z"),
      },
      {
        content: "تجربه من هم تأیید می‌کند که پیگیری درخواست‌ها منظم انجام می‌شود.",
        rating: 4,
        tag: "work",
        status: "approved",
        isAnonymous: true,
        userId: users[5].id,
        companyId: companies[1].id,
        parentId: reviews[2].id,
        createdAt: new Date("2026-11-12T12:00:00.000Z"),
      },
    ],
  });

  await prisma.reviewLike.createMany({
    data: [
      { userId: users[1].id, reviewId: reviews[0].id },
      { userId: users[2].id, reviewId: reviews[0].id },
      { userId: users[3].id, reviewId: reviews[2].id },
      { userId: users[4].id, reviewId: reviews[4].id },
      { userId: users[5].id, reviewId: reviews[6].id },
      { userId: users[6].id, reviewId: reviews[8].id },
    ],
  });

  await prisma.message.createMany({
    data: [
      {
        content: "برای ثبت تجربه مصاحبه، نام شرکت را با چه عنوانی بنویسم؟",
        userId: users[1].id,
        adminId: null,
        isRead: true,
        createdAt: new Date("2026-11-09T09:30:00.000Z"),
      },
      {
        content: "نام ثبت‌شده در پنل را بنویسید؛ نسخه‌های کوتاه هم پذیرفته می‌شود.",
        userId: users[1].id,
        adminId: admin.id,
        isRead: false,
        createdAt: new Date("2026-11-09T11:00:00.000Z"),
      },
      {
        content: "لطفاً وضعیت نظر جدیدی که ثبت کردم را بررسی کنید.",
        userId: users[2].id,
        adminId: null,
        isRead: false,
        createdAt: new Date("2026-11-13T08:45:00.000Z"),
      },
    ],
  });

  console.log("Seed completed: 10 users, 5 companies, 15 reviews, 6 likes, 3 messages.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
