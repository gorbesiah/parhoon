import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import crypto from "crypto";

const prisma = new PrismaClient();

const TEST_PASSWORD = "Parhoon123!";

function makePublicId(): string {
  return "usr_" + crypto.randomBytes(4).toString("hex");
}

async function main() {
  // Clear existing data in dependency order (children first, then parents)
  await prisma.reviewRating.deleteMany();
  await prisma.reviewLike.deleteMany();
  await prisma.moderationLog.deleteMany();
  await prisma.review.deleteMany({ where: { parentId: { not: null } } });
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.companyRating.deleteMany();
  await prisma.emailVerificationToken.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.ratingCriterion.deleteMany();
  await prisma.reviewType.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  // ---- Users ----
  const admin = await prisma.user.create({
    data: {
      email: "admin@parhoon.test",
      phone: "09120000000",
      passwordHash,
      displayName: "مدیر پرهون",
      publicId: makePublicId(),
      role: "admin",
      emailVerified: true,
    },
  });

  const moderator = await prisma.user.create({
    data: {
      email: "moderator@parhoon.test",
      phone: "09120000001",
      passwordHash,
      displayName: "مدیر محتوای پرهون",
      publicId: makePublicId(),
      role: "moderator",
      emailVerified: true,
    },
  });

  const userData = [
    ["user1@parhoon.test", "09120000002", "سارا احمدی", "کاربر_۲۸۴۱", false],
    ["user2@parhoon.test", "09120000003", "امیر رضایی", "کاربر_۳۷۶۲", false],
    ["user3@parhoon.test", "09120000004", "نگار کریمی", "کاربر_۴۱۹۵", false],
    ["user4@parhoon.test", "09120000005", "حسین مرادی", "کاربر_۵۳۰۸", true],
    ["user5@parhoon.test", "09120000006", "مریم نوری", "کاربر_۶۴۷۳", false],
    ["user6@parhoon.test", "09120000007", "علی صادقی", "کاربر_۷۵۱۹", false],
    ["user7@parhoon.test", "09120000008", "زهرا اکبری", "کاربر_۸۶۲۴", false],
    ["user8@parhoon.test", "09120000009", "رضا حسینی", "کاربر_۹۱۷۶", false],
    ["user9@parhoon.test", "09120000010", "الهام جعفری", "کاربر_۱۰۳۸", false],
  ] as const;

  const users = await Promise.all(
    userData.map(([email, phone, displayName, anonymousName, isAnonymous]) =>
      prisma.user.create({
        data: {
          email,
          phone,
          passwordHash,
          displayName,
          anonymousName,
          publicId: makePublicId(),
          isAnonymous,
          role: "user",
          emailVerified: true,
        },
      }),
  ));

  const allUsers = [admin, moderator, ...users];

  // ---- Review Types ----
  // Only work/interview types are needed below; rumor/other rows are still created.
  const [typeWork, typeInterview] = await Promise.all([
    prisma.reviewType.create({
      data: { key: "work", label: "تجربه همکاری", affectsRating: true },
    }),
    prisma.reviewType.create({
      data: { key: "interview", label: "تجربه مصاحبه", affectsRating: true },
    }),
    prisma.reviewType.create({
      data: { key: "rumor", label: "شنیده‌ها", affectsRating: false },
    }),
    prisma.reviewType.create({
      data: { key: "other", label: "سایر", affectsRating: false },
    }),
  ]);

  // ---- Rating Criteria ----
  const workCriteria = [
    { key: "technical-level", label: "سطح فنی", sortOrder: 1 },
    { key: "workflow-quality", label: "کیفیت گردش کار", sortOrder: 2 },
    { key: "management-leadership", label: "مدیریت و رهبری", sortOrder: 3 },
    { key: "workplace-environment", label: "محیط کار", sortOrder: 4 },
    { key: "work-life-balance", label: "تعادل کار و زندگی", sortOrder: 5 },
    { key: "shift-overtime", label: "مدیریت شیفت و اضافه‌کاری", sortOrder: 6 },
    { key: "employee-benefits", label: "مزایای کارکنان", sortOrder: 7 },
    { key: "professional-growth", label: "رشد حرفه‌ای", sortOrder: 8 },
    { key: "compensation-payment", label: "پرداخت و مزایای مالی", sortOrder: 9 },
  ];

  const interviewCriteria = [
    { key: "question-relevance", label: "ارتباط سؤال‌ها با شرح شغل", sortOrder: 1 },
    { key: "boundary-respect", label: "احترام به مرزهای شخصی", sortOrder: 2 },
    { key: "scheduling", label: "زمان‌بندی مصاحبه", sortOrder: 3 },
    { key: "result-communication", label: "اعلان به‌وقت نتایج", sortOrder: 4 },
    { key: "rejection-transparency", label: "شفافیت دلایل رد", sortOrder: 5 },
    { key: "office-access", label: "دسترسی به محل کار", sortOrder: 6 },
    { key: "professional-behavior", label: "رفتار حرفه‌ای و محترمانه", sortOrder: 7 },
    { key: "job-clarity", label: "شفافیت شرح شغل و شرایط استخدام", sortOrder: 8 },
  ];

  const workCriteriaObjs = await Promise.all(
    workCriteria.map((c) =>
      prisma.ratingCriterion.create({
        data: { ...c, reviewTypeId: typeWork.id },
      }),
  ));
  const interviewCriteriaObjs = await Promise.all(
    interviewCriteria.map((c) =>
      prisma.ratingCriterion.create({
        data: { ...c, reviewTypeId: typeInterview.id },
      }),
  ));

  const allCriteria = [...workCriteriaObjs, ...interviewCriteriaObjs];
  const criteriaByKey = new Map(
    allCriteria.map((c) => [c.key, c]),
  );

  // ---- Companies ----
  const companyData = [
    {
      name: "شرکت فناوری آریا",
      slug: "aria-tech",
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
      slug: "nsl-engineering",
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
      slug: "nasrin-restaurant",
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
      slug: "parsa-transport",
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
      slug: "mehr-poultry",
      description: "پرورش دام و تولید محصولات تازه و بهداشتی",
      address: "کرج، بلوار شهید چمران، پلاک ۳۰",
      phone: "026-5555555",
      website: "https://mehr-poultry.example",
      instagram: "@mehr_poultry",
      linkedin: null,
      latitude: 35.8327,
      longitude: 50.9916,
    },
  ];

  const companies = await Promise.all(
    // داده‌های این شرکت‌ها ساختگی‌اند؛ در صفحات عمومی «نمونه» برچسب می‌خورند
    companyData.map((c) => prisma.company.create({ data: { ...c, isSample: true } })),
  );

  // ---- Reviews ----
  const reviewData = [
    {
      content: "فرایند مصاحبه منظم بود و سؤال‌ها دقیقاً با شرح شغل هماهنگ بود.",
      tag: "interview",
      status: "approved",
      isAnonymous: false,
      userIndex: 2,
      companyIndex: 0,
      ratings: {
        "question-relevance": 5,
        "boundary-respect": 4,
        "scheduling": 5,
        "result-communication": 4,
        "rejection-transparency": 5,
        "office-access": 4,
        "professional-behavior": 5,
        "job-clarity": 4,
      },
    },
    {
      content: "همکاران محترم بودند و ساعت کاری در طول هفته قابل پیش‌بینی بود.",
      tag: "work",
      status: "approved",
      isAnonymous: true,
      userIndex: 3,
      companyIndex: 0,
      ratings: {
        "technical-level": 4,
        "workflow-quality": 5,
        "management-leadership": 4,
        "workplace-environment": 5,
        "work-life-balance": 4,
        "shift-overtime": 5,
        "employee-benefits": 4,
        "professional-growth": 4,
        "compensation-payment": 5,
      },
    },
    {
      content: "مزایا در حد انتظار بود، اما روند تأیید چند مرحله طول کشید.",
      tag: "work",
      status: "approved",
      isAnonymous: false,
      userIndex: 4,
      companyIndex: 1,
      ratings: {
        "technical-level": 3,
        "workflow-quality": 3,
        "management-leadership": 3,
        "workplace-environment": 4,
        "work-life-balance": 3,
        "shift-overtime": 3,
        "employee-benefits": 4,
        "professional-growth": 3,
        "compensation-payment": 4,
      },
    },
    {
      content: "در جلسه اولیه گفته شد امکان رشد و آموزش وجود دارد؛ جزئیات روشن نبود.",
      tag: "rumor",
      status: "approved",
      isAnonymous: true,
      userIndex: 5,
      companyIndex: 1,
      ratings: {},
    },
    {
      content: "محیط تمیز و پرسنل خوش‌برخورد بود و کیفیت غذا هم خوب بود.",
      tag: "other",
      status: "approved",
      isAnonymous: false,
      userIndex: 6,
      companyIndex: 2,
      ratings: {},
    },
    {
      content: "ساعت کاری منعطف بود و حجم کار در طول روز متعادل بود.",
      tag: "work",
      status: "approved",
      isAnonymous: false,
      userIndex: 7,
      companyIndex: 2,
      ratings: {
        "technical-level": 5,
        "workflow-quality": 5,
        "management-leadership": 4,
        "workplace-environment": 5,
        "work-life-balance": 5,
        "shift-overtime": 4,
        "employee-benefits": 5,
        "professional-growth": 4,
        "compensation-payment": 5,
      },
    },
    {
      content: "برای مصاحبه فنی، درباره طراحی سیستم و تجربه پروژه‌های واقعی پرسیدند.",
      tag: "interview",
      status: "approved",
      isAnonymous: true,
      userIndex: 8,
      companyIndex: 3,
      ratings: {
        "question-relevance": 4,
        "boundary-respect": 5,
        "scheduling": 4,
        "result-communication": 3,
        "rejection-transparency": 4,
        "office-access": 4,
        "professional-behavior": 5,
        "job-clarity": 4,
      },
    },
    {
      content: "گفته می‌شد قراردادها منظم و به‌موقع پرداخت می‌شوند؛ تأیید مستقلی نداشتم.",
      tag: "rumor",
      status: "approved",
      isAnonymous: false,
      userIndex: 9,
      companyIndex: 3,
      ratings: {},
    },
    {
      content: "برنامه‌ریزی شیفت‌ها دقیق بود و امکان درخواست شیفت اضافه وجود داشت.",
      tag: "work",
      status: "approved",
      isAnonymous: false,
      userIndex: 2,
      companyIndex: 4,
      ratings: {
        "technical-level": 4,
        "workflow-quality": 5,
        "management-leadership": 5,
        "workplace-environment": 4,
        "work-life-balance": 5,
        "shift-overtime": 5,
        "employee-benefits": 4,
        "professional-growth": 5,
        "compensation-payment": 4,
      },
    },
    {
      content: "بهداشت محل کار و آموزش اولیه ایمنی برای تازه‌کارها مناسب بود.",
      tag: "other",
      status: "approved",
      isAnonymous: true,
      userIndex: 2,
      companyIndex: 4,
      ratings: {},
    },
    {
      content: "مصاحبه کوتاه بود و بیشتر روی تجربه فنی و نمونه‌کارها تمرکز داشت.",
      tag: "interview",
      status: "pending",
      isAnonymous: false,
      userIndex: 3,
      companyIndex: 0,
      ratings: {},
    },
    {
      content: "برای شروع همکاری، زمان شروع و شرح دقیق مسئولیت‌ها هنوز نهایی نشده است.",
      tag: "work",
      status: "pending",
      isAnonymous: false,
      userIndex: 4,
      companyIndex: 1,
      ratings: {},
    },
    {
      content: "یکی از مشکلات اصلی، تأخیر زیاد در پاسخ‌گویی به درخواست‌های شیفت بود.",
      tag: "work",
      status: "rejected",
      rejectionReason:
        "نظر حاوی اطلاعات شخصی قابل‌شناسایی و لحن نامناسب است.",
      isAnonymous: false,
      userIndex: 5,
      companyIndex: 2,
      ratings: {},
    },
  ] as const;

  const reviews = [];
  for (const [index, r] of reviewData.entries()) {
    const review = await prisma.review.create({
      data: {
        content: r.content,
        tag: r.tag,
        status: r.status,
        rejectionReason: (r as { rejectionReason?: string | null }).rejectionReason ?? null,
        isAnonymous: r.isAnonymous,
        userId: allUsers[r.userIndex].id,
        companyId: companies[r.companyIndex].id,
        createdAt: new Date(
          `2026-11-${String(10 - Math.floor(index / 3)).padStart(2, "0")}T10:00:00.000Z`,
        ),
      },
    });

    // Create per-criterion ratings for work/interview reviews
    if (r.ratings && Object.keys(r.ratings).length > 0) {
      for (const [criterionKey, value] of Object.entries(r.ratings)) {
        const criterion = criteriaByKey.get(criterionKey);
        if (criterion) {
          await prisma.reviewRating.create({
            data: {
              reviewId: review.id,
              criterionId: criterion.id,
              value: value ?? null,
            },
          });
        }
      }
    }

    // Calculate and set overallRating (1-5 integer, or null for rumor/other)
    let overallRating: number | null = null;
    if (r.tag === "interview" || r.tag === "work") {
      const ratedValues = Object.values(r.ratings ?? {}).filter((v) => v !== null);
      if (ratedValues.length > 0) {
        const avg = ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length;
        overallRating = Math.floor(avg);
      }
    }

    // Update the review with overallRating
    await prisma.review.update({
      where: { id: review.id },
      data: { overallRating },
    });

    reviews.push(review);
  }

  // Review replies
  await prisma.review.create({
    data: {
      content: "برای مصاحبه فعلی، نفر دوم را هم با همین توضیحات دعوت کردند.",
      tag: "interview",
      status: "approved",
      isAnonymous: false,
      userId: allUsers[6].id,
      companyId: companies[0].id,
      parentId: reviews[0].id,
      createdAt: new Date("2026-11-11T12:00:00.000Z"),
    },
  });
  await prisma.review.create({
    data: {
      content: "تجربه من هم تأیید می‌کند که پیگیری درخواست‌ها منظم انجام می‌شود.",
      tag: "work",
      status: "approved",
      isAnonymous: true,
      userId: allUsers[7].id,
      companyId: companies[1].id,
      parentId: reviews[2].id,
      createdAt: new Date("2026-11-12T12:00:00.000Z"),
    },
  });

  // Review likes
  await prisma.reviewLike.createMany({
    data: [
      { userId: allUsers[3].id, reviewId: reviews[0].id },
      { userId: allUsers[4].id, reviewId: reviews[0].id },
      { userId: allUsers[5].id, reviewId: reviews[2].id },
      { userId: allUsers[6].id, reviewId: reviews[4].id },
      { userId: allUsers[7].id, reviewId: reviews[6].id },
      { userId: allUsers[8].id, reviewId: reviews[8].id },
    ],
  });

  // ---- Conversations & Messages ----
  const conversation = await prisma.conversation.create({
    data: {
      title: "پشتیبانی کاربران",
      status: "open",
      participants: {
        create: [
          { userId: allUsers[1].id }, // user2
          { userId: admin.id },
        ],
      },
      messages: {
        create: [
          {
            content: "برای ثبت تجربه مصاحبه، نام شرکت را با چه عنوانی بنویسم؟",
            senderId: allUsers[1].id,
            isRead: true,
            createdAt: new Date("2026-11-09T09:30:00.000Z"),
          },
          {
            content: "نام ثبت‌شده در پنل را بنویسید؛ نسخه‌های کوتاه هم پذیرفته می‌شود.",
            senderId: admin.id,
            isRead: false,
            createdAt: new Date("2026-11-09T11:00:00.000Z"),
          },
          {
            content: "لطفاً وضعیت نظر جدیدی که ثبت کردم را بررسی کنید.",
            senderId: allUsers[2].id,
            isRead: false,
            createdAt: new Date("2026-11-13T08:45:00.000Z"),
          },
        ],
      },
    },
    include: { participants: true, messages: true },
  });

  // Add participant to conversation for user3 (user3 is users[1] = allUsers[3]? no)
  // allUsers = [admin, moderator, user1..user9]
  // user2 = allUsers[3]
  await prisma.conversationParticipant.create({
    data: {
      conversationId: conversation.id,
      userId: allUsers[3].id,
    },
  });

  console.log(
    "Seed completed: users, review types, rating criteria, companies, reviews, ratings, likes, conversations, messages.",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
