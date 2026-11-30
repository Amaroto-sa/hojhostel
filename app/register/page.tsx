"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { status } = useSession();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/dashboard");
    }
  }, [status, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!agreed) {
      setError("You must agree to the Terms & Conditions");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registration failed");
        setLoading(false);
        return;
      }

      router.push("/login?registered=true");
    } catch {
      setError("An unexpected error occurred");
      setLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#14352b]" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 relative">
      <Link
        href="/"
        className="absolute top-6 left-6 text-[#14352b] hover:text-[#a8803c] transition-colors flex items-center gap-2 text-sm font-semibold group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </Link>

      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 w-full max-w-md shadow-sm">
        <h1 className="font-display text-3xl text-[#14352b] mb-2 text-center">Create Account</h1>
        <p className="text-[#4a5750] text-center mb-8 text-sm">
          Join HOJ Hostel to book and manage your stay
        </p>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-800 font-medium p-3.5 rounded-xl mb-6 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              placeholder="John Doe"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              placeholder="john@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Phone Number (Optional)
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              placeholder="+234..."
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] pr-12"
                placeholder="••••••••"
                required
                minLength={6}
              />
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#4a5750] hover:text-[#14352b] transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Confirm Password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              placeholder="••••••••"
              required
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#ddd3c6] accent-[#14352b]"
            />
            <span className="text-xs text-[#4a5750] leading-normal">
              I agree to the{" "}
              <span className="text-[#14352b] font-semibold">Terms &amp; Conditions</span> and{" "}
              <span className="text-[#14352b] font-semibold">House Rules</span>.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3.5 rounded-full shadow-sm transition-colors mt-2 disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Creating Account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-[#4a5750]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#14352b] hover:underline font-bold">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
