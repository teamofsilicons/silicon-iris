import { type ComponentProps } from "solid-js";

type IconProps = ComponentProps<"svg">;

const sharedProps = {
  "aria-hidden": "true",
  fill: "none",
  height: 18,
  viewBox: "0 0 24 24",
  width: 18,
} as const;

export function ArrowIcon(props: IconProps) {
  return (
    <svg {...sharedProps} {...props}>
      <path d="M5 12h14M14 7l5 5-5 5" stroke="currentColor" stroke-linecap="round" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...sharedProps} {...props}>
      <path d="m5 12 4 4L19 6" stroke="currentColor" stroke-linecap="round" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...sharedProps} {...props}>
      <rect height="11" rx="2" stroke="currentColor" width="11" x="8" y="8" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" />
    </svg>
  );
}

export function IrisMark(props: IconProps) {
  return (
    <svg {...sharedProps} viewBox="0 0 36 36" {...props}>
      <path d="M18 2 34 18 18 34 2 18 18 2Z" fill="currentColor" opacity=".14" />
      <circle cx="18" cy="18" fill="currentColor" r="7" />
      <circle cx="20.5" cy="15.5" fill="white" r="2" />
    </svg>
  );
}
