import { Switch as RadixSwitch } from "radix-ui";
import type { ComponentProps } from "react";

export function Switch(props: ComponentProps<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root
      className="inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-neutral p-0.5 transition-colors disabled:opacity-60 data-[state=checked]:bg-success"
      {...props}
    >
      <RadixSwitch.Thumb className="size-5 rounded-full bg-surface transition-transform data-[state=checked]:translate-x-5" />
    </RadixSwitch.Root>
  );
}
