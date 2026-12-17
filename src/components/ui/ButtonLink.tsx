import type { ComponentProps } from "react";

import Link from "next/link";

import { buttonClassName, type ButtonSize, type ButtonVariant } from "./button-classes";

export type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function ButtonLink({
  variant = "primary",
  size = "regular",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={buttonClassName(variant, size, className)}
      {...props}
    />
  );
}
