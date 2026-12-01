import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { buttonClass } from "@/components/styles";

export function SearchPanelActions({ clearHref }: { clearHref: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SubmitButton>Search</SubmitButton>
      <Link href={clearHref} className={buttonClass.quiet}>
        Clear
      </Link>
    </div>
  );
}