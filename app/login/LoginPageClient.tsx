"use client";

import { useState, useEffect } from "react";
import { signIn, useSession, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";

export default function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (status === "authenticated") {
      router.push(
        session?.user?.role === "ADMIN" || session?.user?.role === "SUPER_ADMIN"
          ? "/admin"
          : "/dashboard"
      );
    }
  }, [status, router, session]);

  useEffect(() => {
    if (searchParams.get("registered") === "true") {
      setSuccessMsg(
        "Account created! Check your email for a verification link before signing in."
      );
    }
    if (searchParams.get("verified") === "true") {
      setSuccessMsg("Email verified successfully! You can now sign in.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error === "EmailNotVerified") {
        setError("EMAIL_NOT_VERIFIED");
        setLoading(false);
      } else if (res?.error) {
        setError("Invalid email or password. Please try again.");
        setLoading(false);
      } else {
        const updatedSession = await getSession();
        const role = updatedSession?.user?.role;
        router.push(role === "ADMIN" || role === "SUPER_ADMIN" ? "/admin" : "/dashboard");
        router.refresh();
      }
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
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10 relative">
      <Link
        href="/"
        className="absolute top-6 left-6 text-[#14352b] hover:text-[#a8803c] transition-colors flex items-center gap-2 text-sm font-semibold group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </Link>

      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 w-full max-w-md shadow-sm">
        <h1 className="font-display text-3xl text-[#14352b] mb-2 text-center">Welcome Back</h1>
        <p className="text-[#4a5750] text-center mb-8 text-sm">
          Sign in to your HOJ Hostel account
        </p>

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3.5 rounded-xl mb-6 text-sm text-center font-medium">
            {successMsg}
          </div>
        )}

        {error === "EMAIL_NOT_VERIFIED" ? (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-xl mb-6 text-sm text-center">
            <p className="font-bold mb-1">Email not verified</p>
            <p>
              Please check your inbox and click the verification link we sent you. Check your spam
              folder if you can&apos;t find it.
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-300 text-red-800 font-medium p-3.5 rounded-xl mb-6 text-sm text-center">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              placeholder="your@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] pr-12"
                placeholder="••••••••"
                required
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

          <div className="flex items-center justify-between text-xs mt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-[#ddd3c6] accent-[#14352b]"
              />
              <span className="text-[#4a5750] font-medium">Remember me</span>
            </label>

            <button
              type="button"
              className="text-[#14352b] font-semibold hover:underline"
              onClick={() =>
                alert("Password reset is handled by Admin. Please contact the front desk.")
              }
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3.5 rounded-full shadow-sm transition-colors mt-2 disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-[#4a5750]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[#14352b] hover:underline font-bold">
            Create one
          </Link>
        </div>
      </div>
    </div>
  );
}
