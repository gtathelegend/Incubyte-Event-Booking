import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../../api/client";
import { Alert } from "../../components/common/Alert";
import { useAuth } from "../../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): string | null => {
    if (!fullName.trim()) {
      return "Full name is required.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
    }
    if (password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (password !== confirmPassword) {
      return "Passwords do not match.";
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate("/login", {
        state: { message: "Account created successfully. Please sign in." },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to create account. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-3xl border border-[#0D0D0C]/12 bg-white/90 shadow-sm">
        <div className="relative vela-grad-lemon px-8 pt-8 pb-10">
          <div className="vela-grain pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/56">
              Get started
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#0D0D0C]">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[#0D0D0C]/65">
              Join EventHub to discover and book live events.
            </p>
          </div>
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-4">
              <Alert variant="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium text-[#0D0D0C]">
                Full name
              </label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                placeholder="Jane Doe"
              />
            </div>

            <div>
              <label htmlFor="register_email" className="block text-sm font-medium text-[#0D0D0C]">
                Email
              </label>
              <input
                id="register_email"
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
              <label htmlFor="register_password" className="block text-sm font-medium text-[#0D0D0C]">
                Password
              </label>
              <input
                id="register_password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                placeholder="At least 8 characters"
              />
            </div>

            <div>
              <label htmlFor="confirm_password" className="block text-sm font-medium text-[#0D0D0C]">
                Confirm password
              </label>
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 block w-full rounded-[7px] border border-[#0D0D0C]/20 bg-white px-3 py-2 text-sm shadow-xs focus:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                placeholder="Re-enter password"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-[7px] bg-[#0D0D0C] px-4 py-2.5 text-sm font-semibold text-[#FBF6EF] shadow-xs transition-colors hover:bg-[#0D0D0C]/85 focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#0D0D0C]/60">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#0D0D0C] underline underline-offset-4 hover:opacity-75">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
