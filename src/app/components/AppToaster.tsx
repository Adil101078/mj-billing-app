import { useToast } from "@/hooks/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";

/** Messages as small bars at the bottom, above the bottom menu (snackbar style). */
export function AppToaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider duration={3000}>
      {toasts.map(({ id, title, description, action, ...props }) => (
        <Toast key={id} {...props} className="p-4 pr-8">
          <div className="grid gap-0.5">
            {title && <ToastTitle>{title}</ToastTitle>}
            {description && <ToastDescription>{description}</ToastDescription>}
          </div>
          {action}
          <ToastClose />
        </Toast>
      ))}
      {/* Above the lock/login cover (z-[200]) so sign-in errors stay visible */}
      <ToastViewport className="bottom-[calc(4.5rem+env(safe-area-inset-bottom))] top-auto z-[300] flex-col px-3 py-2" />
    </ToastProvider>
  );
}
