"use client";

import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ConfirmDeleteFormProps {
  action: (formData: FormData) => Promise<void>;
  /** فیلدهای hidden فرم */
  fields: Record<string, string>;
  /** متن سوال confirm */
  message: string;
  children: ReactNode;
}

/**
 * فرم action با confirm مرورگری قبل از ارسال (حذف‌های تخریبی پنل).
 *
 * برای اکشن‌های محافظت‌شده، توکن CSRF باید داخل `fields` با کلید `csrfToken`
 * پاس داده شود (مقدارش از `createCsrfToken(userId)` ساخته می‌شود).
 */
export function ConfirmDeleteForm({ action, fields, message, children }: ConfirmDeleteFormProps) {
  return (
    <form
      action={action}
      onSubmit={(e: FormEvent) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" variant="destructive" size="sm">
        {children}
      </Button>
    </form>
  );
}
