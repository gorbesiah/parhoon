import { Badge } from "@/components/ui/badge";

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: "در انتظار بررسی", className: "bg-g-600/15 text-g-500 border-g-600/30" },
  approved: { label: "تأییدشده", className: "bg-g-400/15 text-g-800 border-g-400/30" },
  rejected: { label: "ردشده", className: "bg-accent/10 text-accent-deep border-accent/30" },
  revision_requested: { label: "درخواست اصلاح", className: "bg-g-600/15 text-g-500 border-g-600/30" },
  deleted: { label: "حذفشده", className: "bg-surface-2 text-muted border-line" },
};

export function ReviewStatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, className: "bg-surface-2 text-muted border-line" };
  return (
    <Badge variant="outline" className={meta.className}>
      {meta.label}
    </Badge>
  );
}
