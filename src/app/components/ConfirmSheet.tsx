import { Button } from "@/components/ui/button";
import { BottomSheet } from "./BottomSheet";

interface ConfirmSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
}

export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  destructive,
  busy,
  onConfirm,
}: ConfirmSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={message}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            className="h-12"
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    />
  );
}
