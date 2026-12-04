import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Responsive page-width container — the single source of horizontal page
 * gutters and max widths. Use instead of ad-hoc `max-w-* mx-auto px-*`.
 */
type ContainerProps = React.ComponentProps<"div"> & {
  /** `default` for app pages, `narrow` for reading/forms, `wide` for data-dense views. */
  size?: "narrow" | "default" | "wide";
};

const sizeClassNames: Record<NonNullable<ContainerProps["size"]>, string> = {
  narrow: "max-w-3xl",
  default: "max-w-6xl",
  wide: "max-w-screen-2xl",
};

function Container({ className, size = "default", ...props }: ContainerProps) {
  return (
    <div
      data-slot="container"
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        sizeClassNames[size],
        className,
      )}
      {...props}
    />
  );
}

export { Container, type ContainerProps };
