import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const demoUsers = [
  { key: "u1", email: "seed-reviewer-1@chineh.test", displayName: "کاربر نمونهٔ یک" },
  { key: "u2", email: "seed-reviewer-2@chineh.test", displayName: "کاربر نمونهٔ دو" },
  { key: "u3", email: "seed-reviewer-3@chineh.test", displayName: "کاربر نمونهٔ سه" },
  { key: "u4", email: "seed-reviewer-4@chineh.test", displayName: "کاربر نمونهٔ چهار" },
  { key: "u5", email: "seed-reviewer-5@chineh.test", displayName: "کاربر نمونهٔ پنج" },
  { key: "u6", email: "seed-reviewer-6@chineh.test", displayName: "کاربر نمونهٔ شش" },
] as const;

const demoCompanies = [
  {
    key: "c1",
    name: "شرکت خیال‌پردازان کویر",
    nameEn: "Kavir Imaginary Makers",
    slug: "seed-kavir-imaginary-makers",
    description: "مجموعهٔ کاملاً ساختگی برای نمایش تجربه‌های مصاحبه و همکاری",
  },
  {
    key: "c2",
    name: "گروه آزمایشی نیلوفر",
    nameEn: "Niloofar Experimental Group",
    slug: "seed-niloofar-experimental",
    description: "شرکت فرضی با داده‌های نمایشی و بدون اطلاعات واقعی",
  },
  {
    key: "c3",
    name: "شرکت نمونه‌ورزان آفتاب",
    nameEn: "Sun Sample Workshop",
    slug: "seed-sun-sample-workshop",
    description: "کارگاه ساختگی برای بررسی چیدمان نظرات و امتیازها",
  },
  {
    key: "c4",
    name: "مجمع ساخته‌های کاغذی",
    nameEn: "Paper Constructions Assembly",
    slug: "seed-paper-constructions",
    description: "نهاد نمایشی با نام و محتوای کاملاً خیالی",
  },
  {
    key: "c5",
    name: "شرکت نقش‌آفرینان باران",
    nameEn: "Rain Roleplayers Company",
    slug: "seed-rain-roleplayers",
    description: "مجموعهٔ آزمایشی برای مرتب‌سازی پسندیده و پر بحث",
  },
  {
    key: "c6",
    name: "کارگاه پژوهشی مهجور",
    nameEn: "Mahjoor Research Workshop",
    slug: "seed-mahjoor-research",
    description: "کارگاه فرضی با تجربه‌های ترکیبی و بدون اطلاعات اشخاص",
  },
  {
    key: "c7",
    name: "شرکت داستان‌سازان بنفشه",
    nameEn: "Banafsheh Storymakers",
    slug: "seed-banafsheh-storymakers",
    description: "شرکت داستانی و ساختگی برای محتوای نمایشی چینه",
  },
  {
    key: "c8",
    name: "گروه سنجش‌های خیالی",
    nameEn: "Imaginary Measurements Group",
    slug: "seed-imaginary-measurements",
    description: "گروه نمایشی برای بررسی امتیازهای پیوسته و ترکیبی",
  },
  {
    key: "c9",
    name: "شرکت آینده‌نمای رنگین",
    nameEn: "Chromatic Futurists",
    slug: "seed-chromatic-futurists",
    description: "مجموعهٔ فرضی برای داده‌های متنوع و کاملاً ساختگی",
  },
  {
    key: "c10",
    name: "مؤسسه رویدادهای ساختگی",
    nameEn: "Fictional Events Institute",
    slug: "seed-fictional-events-institute",
    description: "مؤسسهٔ نمایشی با نظرات تأییدشدهٔ افزوده‌شونده",
  },
] as const;

const reviewTemplates = [
  {
    tag: "interview",
    rating: 5,
    content: "گفت‌وگوی مصاحبه منظم بود و پرسش‌ها به شرح نقش مربوط می‌شد.",
  },
  {
    tag: "work",
    rating: 4,
    content: "همکاری روزانه منظم بود و مسئولیت‌ها پیش از شروع شفاف توضیح داده می‌شد.",
  },
  {
    tag: "rumor",
    rating: null,
    content: "شنیده می‌شد جلسه‌های تیم کوتاه و متمرکز است؛ تجربهٔ مستقلی نداشتم.",
  },
  {
    tag: "other",
    rating: null,
    content: "فضای مجموعه ساده و بی‌تنش بود و زمان‌بندی رویدادها هم منظم اعلام می‌شد.",
  },
  {
    tag: "interview",
    rating: 2,
    content: "بخشی از پرسش‌ها مبهم بود و زمان‌بندی هماهنگی اولیه طول کشید.",
  },
  {
    tag: "work",
    rating: 3,
    content: "کارها متنوع بود، اما مرز مسئولیت‌ها در بعضی هفته‌ها روشن نبود.",
  },
] as const;

async function main() {
  const passwordHash = await bcrypt.hash("seed-demo-password-not-used", 10);

  const users = [];
  for (const [index, user] of demoUsers.entries()) {
    users.push(
      await prisma.user.upsert({
        where: { email: user.email },
        update: {
          displayName: user.displayName,
          publicId: `seed_demo_user_${index + 1}`,
          emailVerified: true,
        },
        create: {
          email: user.email,
          phone: null,
          passwordHash,
          displayName: user.displayName,
          publicId: `seed_demo_user_${index + 1}`,
          emailVerified: true,
        },
      }),
    );
  }

  const companies = [];
  for (const [index, company] of demoCompanies.entries()) {
    companies.push(
      await prisma.company.upsert({
        where: { id: `seed_demo_company_${index + 1}` },
        update: {
          name: company.name,
          nameEn: company.nameEn,
          slug: company.slug,
          description: company.description,
          isActive: true,
        },
        create: {
          id: `seed_demo_company_${index + 1}`,
          name: company.name,
          nameEn: company.nameEn,
          slug: company.slug,
          description: company.description,
          address: null,
          phone: null,
          website: null,
          instagram: null,
          linkedin: null,
          isActive: true,
        },
      }),
    );
  }

  const reviews = [];
  for (const [companyIndex, company] of companies.entries()) {
    for (const [reviewIndex, template] of reviewTemplates.entries()) {
      const review = await prisma.review.upsert({
        where: { id: `seed_demo_review_${companyIndex + 1}_${reviewIndex + 1}` },
        update: {
          content: template.content,
          tag: template.tag,
          status: "approved",
          isAnonymous: false,
          userId: users[(companyIndex + reviewIndex) % users.length].id,
          companyId: company.id,
          parentId: null,
          overallRating: template.rating,
        },
        create: {
          id: `seed_demo_review_${companyIndex + 1}_${reviewIndex + 1}`,
          content: template.content,
          tag: template.tag,
          status: "approved",
          isAnonymous: false,
          userId: users[(companyIndex + reviewIndex) % users.length].id,
          companyId: company.id,
          overallRating: template.rating,
          createdAt: new Date(Date.UTC(2026, 10, 20 - reviewIndex, 9 + companyIndex)),
        },
      });
      reviews.push(review);
    }
  }

  for (const [companyIndex, company] of companies.entries()) {
    const firstReview = reviews[companyIndex * reviewTemplates.length];
    const secondReview = reviews[companyIndex * reviewTemplates.length + 1];

    await prisma.review.upsert({
      where: { id: `seed_demo_reply_${companyIndex + 1}_1` },
      update: {
        content: "توضیح تکمیلی نمایشی: جزئیات این تجربه برای دیگران هم قابل استفاده بود.",
        tag: "other",
        status: "approved",
        isAnonymous: false,
        userId: users[(companyIndex + 2) % users.length].id,
        companyId: company.id,
        parentId: firstReview.id,
        overallRating: null,
      },
      create: {
        id: `seed_demo_reply_${companyIndex + 1}_1`,
        content: "توضیح تکمیلی نمایشی: جزئیات این تجربه برای دیگران هم قابل استفاده بود.",
        tag: "other",
        status: "approved",
        isAnonymous: false,
        userId: users[(companyIndex + 2) % users.length].id,
        companyId: company.id,
        parentId: firstReview.id,
        overallRating: null,
        createdAt: new Date(Date.UTC(2026, 10, 18, 12 + companyIndex)),
      },
    });

    if (companyIndex % 2 === 0) {
      await prisma.review.upsert({
        where: { id: `seed_demo_reply_${companyIndex + 1}_2` },
        update: {
          content: "پاسخ نمایشی دوم: جزئیات همکاری روزانه هم قابل مقایسه بود.",
          tag: "other",
          status: "approved",
          isAnonymous: false,
          userId: users[(companyIndex + 4) % users.length].id,
          companyId: company.id,
          parentId: secondReview.id,
          overallRating: null,
        },
        create: {
          id: `seed_demo_reply_${companyIndex + 1}_2`,
          content: "پاسخ نمایشی دوم: جزئیات همکاری روزانه هم قابل مقایسه بود.",
          tag: "other",
          status: "approved",
          isAnonymous: false,
          userId: users[(companyIndex + 4) % users.length].id,
          companyId: company.id,
          parentId: secondReview.id,
          overallRating: null,
          createdAt: new Date(Date.UTC(2026, 10, 17, 14 + companyIndex)),
        },
      });
    }
  }

  for (const [companyIndex] of companies.entries()) {
    const firstReview = reviews[companyIndex * reviewTemplates.length];
    const authorIndex = companyIndex % users.length;

    for (const offset of [1, 2, 3]) {
      const user = users[(authorIndex + offset) % users.length];
      await prisma.reviewLike.upsert({
        where: { userId_reviewId: { userId: user.id, reviewId: firstReview.id } },
        update: {},
        create: { userId: user.id, reviewId: firstReview.id },
      });
    }

    if (companyIndex % 3 === 0) {
      const secondReview = reviews[companyIndex * reviewTemplates.length + 1];
      const secondAuthorIndex = (companyIndex + 1) % users.length;
      for (const offset of [1, 2, 3, 4, 5]) {
        const user = users[(secondAuthorIndex + offset) % users.length];
        await prisma.reviewLike.upsert({
          where: { userId_reviewId: { userId: user.id, reviewId: secondReview.id } },
          update: {},
          create: { userId: user.id, reviewId: secondReview.id },
        });
      }
    }
  }

  console.log(
    `Demo seed ready: ${companies.length} companies, ${reviews.length} reviews, ` +
      `${users.length} synthetic users. Existing records were not changed or deleted.`,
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
