/**
 * محاسبهٔ امتیاز شرکت — منبع واحد برای لندینگ، رتبه‌بندی و صفحهٔ شرکت.
 *
 * Design Brief §7: امتیاز تجمیعی فقط وقتی نمایش داده می‌شود که دادهٔ
 * پشتیبان واقعی، قابل توضیح و کافی باشد. بنابراین:
 *  - میانگین‌ها فقط از تجربه‌های «امتیازدار» و «تأییدشده» سطح‌بالا می‌آید.
 *  - وزن‌دهی همکاری ۳ و مصاحبه ۱ است (همان وزن‌دهی `company-rating.ts`).
 *  - اگر تعداد تجربه‌های امتیازدار از آستانهٔ حداقلی کمتر باشد، امتیاز
 *    نمایش داده نمی‌شود تا یک عدد بر پایهٔ یک یا دو روایت، شبیه ادعای
 *    اعتمادِ پُرپشتوانه دیده نشود.
 */

/** حداقل تعداد تجربهٔ امتیازدار برای نمایش امتیاز تجمیعی. */
export const MIN_RATED_REVIEWS_FOR_AGGREGATE = 3;

/** وزن دستهٔ «همکاری» در میانگین وزنی کل. */
export const WORK_WEIGHT = 3;

/** وزن دستهٔ «مصاحبه» در میانگین وزنی کل. */
export const INTERVIEW_WEIGHT = 1;

export interface RatingSample {
  tag: string;
  overallRating: number | null;
}

export interface TagAverage {
  average: number | null;
  count: number;
}

export interface CompanyScore {
  /** میانگین امتیاز تجربهٔ همکاری. */
  workAvg: number | null;
  /** میانگین امتیاز تجربهٔ مصاحبه. */
  interviewAvg: number | null;
  /** میانگین وزنی کل (همکاری ۳، مصاحبه ۱). */
  overallScore: number | null;
  /** تعداد کل تجربه‌های امتیازدار. */
  ratedCount: number;
  /** تعداد تجربه‌های امتیازدارِ دستهٔ همکاری. */
  workCount: number;
  /** تعداد تجربه‌های امتیازدارِ دستهٔ مصاحبه. */
  interviewCount: number;
  /** آیا داده برای نمایش امتیاز تجمیعی کافی است؟ */
  isSupported: boolean;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * امتیاز شرکت را از میانگین‌های per-tag می‌سازد.
 * اگر یکی از دسته‌ها داده نداشته باشد، وزنش حذف می‌شود تا میانگین به سمت صفر کشیده نشود.
 */
export function scoreFromAverages(work: TagAverage, interview: TagAverage): CompanyScore {
  const workAvg = work.average === null ? null : round1(work.average);
  const interviewAvg = interview.average === null ? null : round1(interview.average);
  const ratedCount = work.count + interview.count;

  let overallScore: number | null = null;
  if (workAvg !== null && interviewAvg !== null) {
    overallScore = round1(
      (workAvg * WORK_WEIGHT + interviewAvg * INTERVIEW_WEIGHT) / (WORK_WEIGHT + INTERVIEW_WEIGHT),
    );
  } else {
    overallScore = workAvg ?? interviewAvg;
  }

  const isSupported = overallScore !== null && ratedCount >= MIN_RATED_REVIEWS_FOR_AGGREGATE;

  return {
    workAvg,
    interviewAvg,
    overallScore,
    ratedCount,
    workCount: work.count,
    interviewCount: interview.count,
    isSupported,
  };
}

/** امتیاز شرکت را مستقیماً از فهرست تجربه‌ها می‌سازد. */
export function scoreFromReviews(reviews: RatingSample[]): CompanyScore {
  const workValues = reviews
    .filter((r) => r.tag === "work" && r.overallRating !== null)
    .map((r) => r.overallRating as number);
  const interviewValues = reviews
    .filter((r) => r.tag === "interview" && r.overallRating !== null)
    .map((r) => r.overallRating as number);

  return scoreFromAverages(
    { average: mean(workValues), count: workValues.length },
    { average: mean(interviewValues), count: interviewValues.length },
  );
}
