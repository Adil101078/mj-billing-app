import { useCallback, type ReactNode } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { useBackHandler } from "../shell/useAndroidBackButton";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** App replacement for pop-ups: slides up from the bottom; phone Back closes it. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  footer,
  className,
  children,
}: BottomSheetProps) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  useBackHandler(open, close);

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false} repositionInputs={false}>
      <DrawerContent className={cn("max-h-[92dvh]", className)}>
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-lg">{title}</DrawerTitle>
          {description ? (
            <DrawerDescription>{description}</DrawerDescription>
          ) : (
            <DrawerDescription className="sr-only">{title}</DrawerDescription>
          )}
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2">{children}</div>
        {footer && (
          <DrawerFooter className="pb-[calc(1rem+env(safe-area-inset-bottom))]">{footer}</DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
}
