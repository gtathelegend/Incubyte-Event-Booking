import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../api/client";
import { Alert } from "../../components/common/Alert";
import { useAuth } from "../../context/AuthContext";

interface LocationState {
  message?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const stateMessage = (location.state as LocationState | null)?.message ?? null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(stateMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setError(null);
    setInfoMessage(null);
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate("/events", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-3xl border border-[#0D0D0C]/12 bg-white/90 shadow-sm">
        <div className="relative vela-grad-peach px-8 pt-8 pb-10">
          <div className="vela-grain pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/56">
              Welcome back
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#0D0D0C]">
              Sign in to EventHub
            </h1>
            <p className="mt-1 text-sm text-[#0D0D0C]/65">
              Access upcoming events and manage your bookings.
            </p>
          </div>
        </div>

        <div className="p-8">
          {infoMessage && (
            <div className="mb-4">
              <Alert variant="success" message={infoMessage} onDismiss={() => setInfoMessage(null)} />
            </div>
          )}

          {error && (
            <div className="mb-4">
              <Alert variant="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login_email" className="block text-sm font-medium text-[#0D0D0C]">
                Email
              </label>
              <input
                id="login_email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                placeholder="jane@example.com"
              />
            </div>

            <div>
              <label htmlFor="login_password" className="block text-sm font-medium text-[#0D0D0C]">
                Password
              </label>
              <input
                id="login_password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-[7px] bg-[#0D0D0C] px-4 py-2.5 text-sm font-semibold text-[#FBF6EF] shadow-xs transition-colors hover:bg-[#0D0D0C]/85 focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#0D0D0C]/60">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-[#0D0D0C] underline underline-offset-4 hover:opacity-75">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
