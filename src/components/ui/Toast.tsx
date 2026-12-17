import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

import { Button } from "./Button";

export type ToastTone = "error" | "success";

export type ToastProps = {
  tone: ToastTone;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  className?: string;
};

export function Toast({
  tone,
  title,
  body,
  actionLabel,
  onAction,
  actionDisabled,
  className,
}: ToastProps) {
  return (
    <div
      className={cn(
        "flex w-full max-w-[342px] items-start gap-3 rounded-16 bg-ink-950 px-4 py-4 shadow-lg",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-pill text-caption font-semibold text-white",
          tone === "error" ? "bg-red-500" : "bg-green-500",
        )}
      >
        {tone === "error" ? (
          "!"
        ) : (
          <Icon
            name="check"
            className="size-3.5"
          />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-small font-semibold text-white">{title}</p>
        <p className="text-caption text-ink-300">{body}</p>
      </div>
      {actionLabel ? (
        <Button
          variant="secondary"
          size="compact"
          onClick={onAction}
          disabled={actionDisabled}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
