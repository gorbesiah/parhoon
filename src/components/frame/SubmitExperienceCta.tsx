"use client";

import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import "./frame.css";

/**
 * CTA قرمز «ارسال تجربه» در منوی اصلی — بدون صفحهٔ جدید: یک مودال سادهٔ
 * گرافیکی باز می‌شود که کاربر را به فهرست شرکت‌ها می‌رساند (ثبت تجربه در
 * صفحهٔ هر شرکت انجام می‌شود).
 */
export default function SubmitExperienceCta({
  triggerClassName,
}: {
  triggerClassName?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={cn("ch-cta", triggerClassName)}>
          ارسال تجربه
        </button>
      </DialogTrigger>
      <DialogContent className="bg-card text-card-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle>ارسال تجربه</DialogTitle>
        </DialogHeader>
        <p className="text-[15px] leading-8 text-muted-foreground">
          برای ثبت تجربه، شرکت موردنظرت را از فهرست انتخاب کن؛ در صفحهٔ هر
          شرکت می‌توانی تجربه‌ات را بنویسی و در صورت تمایل ناشناس بمانی.
        </p>
        <p className="text-[13px] leading-7 text-muted-foreground">
          تجربه‌ها پس از بررسی، نمایش داده می‌شوند.
        </p>
        <Link href="/ranking" className={cn(buttonVariants(), "mt-2")}>
          انتخاب شرکت
        </Link>
      </DialogContent>
    </Dialog>
  );
}
