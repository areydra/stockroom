import { cn } from "@/lib/cn";

export type CategoryErrorInlineProps = {
  onRetry: () => void;
  className?: string;
};

export function CategoryErrorInline({ onRetry, className }: CategoryErrorInlineProps) {
  return (
    <div className={cn("flex items-center gap-2 text-small font-semibold", className)}>
      <span className="text-coral-600">Couldn't load categories</span>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer text-coral-600 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:outline-none"
      >
        Retry
      </button>
    </div>
  );
}
