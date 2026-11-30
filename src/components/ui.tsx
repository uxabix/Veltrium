import type { ReactNode } from "react";
import Link from "next/link";
import {
  Archive,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Circle,
  ExternalLink as ExternalLinkIcon,
  Info,
  Minus,
  TriangleAlert,
} from "lucide-react";
import { controlClass } from "@/components/styles";

export function PageHeader({
  title,
  lede,
  actions,
  crumbs,
}: {
  title: string;
  lede?: string;
  actions?: ReactNode;
  crumbs?: { href?: string; label: string }[];
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {crumbs && crumbs.length > 0 ? <Breadcrumbs items={crumbs} /> : null}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {lede ? <p className="mt-1 max-w-3xl text-sm text-muted">{lede}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav className="mb-1 flex flex-wrap items-center gap-1 text-xs text-muted">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 ? <ChevronRight className="h-3 w-3" /> : null}
          {item.href ? (
            <Link href={item.href} className="inline-flex items-center gap-1 hover:text-ink">
              {index === 0 ? <ChevronLeft className="h-3 w-3" /> : null}
              {item.label}
            </Link>
          ) : (
            <span className="text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Notice({ notice, error }: { notice?: string; error?: string }) {
  void notice;
  void error;
  return null;
}

export function EmptyState({
  children,
  action,
  icon,
}: {
  children: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-panel px-4 py-10 text-center">
      {icon ? <div className="mb-2 flex justify-center text-muted">{icon}</div> : null}
      <div className="text-sm text-muted">{children}</div>
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Panel({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-panel p-4">
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-sm font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function TextInput({
  suffix,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { suffix?: string }) {
  const input = (
    <input
      {...props}
      className={`${controlClass} ${suffix ? "pr-14 font-mono tabular-nums" : ""} ${className ?? ""}`}
    />
  );
  if (!suffix) return input;
  return (
    <div className="relative">
      {input}
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted">{suffix}</span>
    </div>
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 flex items-center gap-1 text-xs font-medium text-muted">
        {label}
        {required ? <span className="text-danger">*</span> : null}
        {hint ? <Hint text={hint} /> : null}
      </span>
      {children}
    </label>
  );
}

export function Hint({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <Info className="h-3.5 w-3.5" aria-label={text} />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden w-56 -translate-x-1/2 rounded-md border border-line bg-panel px-2 py-1 text-left text-xs font-normal normal-case tracking-normal text-ink shadow-sm group-hover:block group-focus-within:block">
        {text}
      </span>
    </span>
  );
}

export function DataTable({ children, stack = false }: { children: ReactNode; stack?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-lg border border-line bg-panel ${stack ? "stack-table" : ""}`}>
      <div className="max-md:overflow-x-auto">
        <table className={`w-full border-collapse text-sm ${stack ? "max-md:min-w-0 min-w-[40rem]" : "min-w-[40rem]"}`}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function levelClass(level: "ok" | "low" | "out") {
  if (level === "out") return "text-danger";
  if (level === "low") return "text-amber";
  return "text-ok";
}

const badges: Record<string, { label: string; tone: string; icon: typeof Check }> = {
  ok: { label: "In stock", tone: "border-ok/40 bg-emerald-50 text-ok dark:bg-emerald-950/40", icon: Check },
  active: { label: "Active", tone: "border-ok/40 bg-emerald-50 text-ok dark:bg-emerald-950/40", icon: Check },
  in_service: { label: "In service", tone: "border-ok/40 bg-emerald-50 text-ok dark:bg-emerald-950/40", icon: Check },
  completed: { label: "Completed", tone: "border-ok/40 bg-emerald-50 text-ok dark:bg-emerald-950/40", icon: Check },
  low: { label: "Low", tone: "border-amber/40 bg-amber-50 text-amber dark:bg-amber-950/40", icon: TriangleAlert },
  planning: { label: "Planning", tone: "border-line bg-paper text-muted", icon: Circle },
  stored: { label: "Stored", tone: "border-line bg-paper text-muted", icon: Circle },
  out: { label: "Out", tone: "border-danger/40 bg-red-50 text-danger dark:bg-red-950/40", icon: Minus },
  archived: { label: "Archived", tone: "border-line bg-paper text-muted", icon: Archive },
  retired: { label: "Retired", tone: "border-line bg-paper text-muted", icon: Archive },
};

export function StatusBadge({ value, label }: { value: string; label?: string }) {
  const key = value.toLowerCase();
  const badge = badges[key] ?? { label: value.replaceAll("_", " "), tone: "border-line bg-paper text-ink", icon: Circle };
  const Icon = badge.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs capitalize ${badge.tone}`}>
      <Icon className="h-3 w-3" />
      {label ?? badge.label}
    </span>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-3 py-1.5 text-sm hover:bg-paper">
      {children}
      <ExternalLinkIcon className="h-3.5 w-3.5" />
    </a>
  );
}

export function FilterChips({ chips }: { chips: { label: string; href: string }[] }) {
  if (chips.length === 0) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={`${chip.href}-${chip.label}`}>
          <Link href={chip.href} className="inline-flex items-center gap-1 rounded-full border border-line bg-panel px-2 py-0.5 text-xs text-ink hover:bg-paper">
            {chip.label}
            <span aria-hidden>×</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Pager({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-between text-sm">
      <span className="text-xs text-muted">Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link href={href(page - 1)} className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-xs">
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link href={href(page + 1)} className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-3 py-1 text-xs">
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

export function SortLink({
  href,
  active,
  direction,
  children,
}: {
  href: string;
  active?: boolean;
  direction?: "asc" | "desc";
  children: ReactNode;
}) {
  const Icon = !active ? ChevronsUpDown : direction === "asc" ? ChevronUp : ChevronDown;
  return (
    <Link href={href} className={`inline-flex items-center gap-1 ${active ? "text-ink" : ""}`}>
      {children}
      <Icon className="h-3.5 w-3.5" />
    </Link>
  );
}

export function TabLinks({
  tabs,
  current,
}: {
  tabs: { id: string; href: string; label: string }[];
  current: string;
}) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm ${current === tab.id ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

export function Disclosure({
  title,
  meta,
  children,
  defaultOpen = false,
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen || undefined} className="group border-t border-line pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 text-muted transition group-open:rotate-90" />
        <span>{title}</span>
        {meta != null ? <span className="text-xs font-normal text-muted">{meta}</span> : null}
      </summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
