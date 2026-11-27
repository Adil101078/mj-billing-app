import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";

interface LoginScreenProps {
  /** Called after a successful password login (Task 11 offers fingerprint login here). */
  onLoggedIn?: (email: string, password: string) => void;
  /** Shown above the form when fingerprint login is on. */
  fingerprint?: ReactNode;
}

/** App login: logo, email, password. Errors are shown by the auth context as messages. */
export function LoginScreen({ onLoggedIn, fingerprint }: LoginScreenProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email.trim(), password);
      onLoggedIn?.(email.trim(), password);
    } catch {
      // The auth context shows the error
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background px-6 pb-[env(safe-area-inset-bottom)] pt-[calc(env(safe-area-inset-top)+3rem)]">
      <div className="flex flex-col items-center text-center">
        <img src="/favicon.png" alt="M J Jewellers" className="h-28 w-auto object-contain" />
        <p className="mt-2 text-lg text-muted-foreground">Billing System</p>
      </div>

      {fingerprint && <div className="mt-8">{fingerprint}</div>}

      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            className="h-12 text-base"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              className="h-12 pr-12 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-muted-foreground"
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
