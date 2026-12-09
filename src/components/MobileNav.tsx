"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import SubmitExperienceCta from "@/components/frame/SubmitExperienceCta";

interface MobileNavLink {
  href: string;
  label: string;
  cta?: boolean;
}

interface MobileNavProps {
  links: MobileNavLink[];
}

/** ناوبری موبایل (زیر نقطهٔ md) در Sheet */
export default function MobileNav({ links }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden text-ink" aria-label="باز کردن منو">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="bg-paper text-ink font-vazirmatn w-[78vw] max-w-[320px]">
        <SheetTitle className="text-ink font-black">ناوبری</SheetTitle>
        <nav aria-label="ناوبری موبایل" className="mt-6 flex flex-col gap-1 px-4">
          {links.map((link) =>
            link.cta ? (
              <SubmitExperienceCta
                key={link.label}
                triggerClassName="ch-cta w-full items-start px-3 py-3 text-[14px] hover:bg-surface-2"
              />
            ) : (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="px-3 py-3 text-[14px] font-semibold text-ink hover:bg-surface-2"
              >
                {link.label}
              </Link>
            ),
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
