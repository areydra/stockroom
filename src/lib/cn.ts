import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Register the custom @theme tokens so tailwind-merge knows text-display…text-micro
// are font-size utilities (not text colours) and rounded-8…rounded-pill are radii.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "h1",
            "h2",
            "h3",
            "body",
            "body-strong",
            "small",
            "label",
            "caption",
            "micro",
          ],
        },
      ],
      rounded: [{ rounded: ["8", "12", "16", "24", "pill"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
