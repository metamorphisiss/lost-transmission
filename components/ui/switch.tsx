'use client';
import * as React from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center border border-lettering-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-phosphor data-[state=checked]:border-phosphor',
      className,
    )}
    {...props}
  >
    <SwitchPrimitives.Thumb className="pointer-events-none block h-3 w-3 translate-x-1 bg-lettering-muted transition-transform duration-250 ease-dark data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-phosphor" />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;
export { Switch };
