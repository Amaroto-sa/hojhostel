"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import Link from "next/link";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "already" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg("No verification token found in the link.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/verify-email?token=${token}`);
        const data = await res.json();

        if (res.ok) {
          if (data.message === "already_verified") {
            setStatus("already");
          } else {
            setStatus("success");
            setTimeout(() => router.push("/login?verified=true"), 3000);
          }
        } else {
          setStatus("error");
          setErrorMsg(data.error || "Verification failed.");
        }
      } catch {
        setStatus("error");
        setErrorMsg("An unexpected error occurred. Please try again.");
      }
    };

    verify();
  }, [token, router]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 w-full max-w-md text-center shadow-sm">
        {status === "loading" && (
          <>
            <Loader2 className="animate-spin text-[#14352b] mx-auto mb-6" size={44} />
            <h1 className="font-display text-2xl text-[#14352b] mb-2">Verifying your email...</h1>
            <p className="text-[#4a5750] text-sm">Please wait a moment.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="text-emerald-700" size={34} />
            </div>
            <h1 className="font-display text-3xl text-[#14352b] mb-3">Email Verified!</h1>
            <p className="text-[#4a5750] text-sm mb-6">
              Your email has been verified successfully. You can now sign in to your HOJ Hostel
              account.
            </p>
            <p className="text-xs text-[#4a5750] mb-6">Redirecting you to login in 3 seconds...</p>
            <Link
              href="/login?verified=true"
              className="inline-block bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3 px-8 rounded-full transition-colors"
            >
              Sign In Now
            </Link>
          </>
        )}

        {status === "already" && (
          <>
            <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="text-emerald-700" size={34} />
            </div>
            <h1 className="font-display text-3xl text-[#14352b] mb-3">Already Verified</h1>
            <p className="text-[#4a5750] text-sm mb-8">
              Your email address has already been verified. Just sign in to your account.
            </p>
            <Link
              href="/login"
              className="inline-block bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3 px-8 rounded-full transition-colors"
            >
              Go to Sign In
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-red-100 border border-red-300 flex items-center justify-center mx-auto mb-5">
              <XCircle className="text-red-700" size={34} />
            </div>
            <h1 className="font-display text-3xl text-[#14352b] mb-3">Verification Failed</h1>
            <p className="text-[#4a5750] text-sm mb-8">{errorMsg}</p>
            <div className="flex flex-col gap-3">
              <Link
                href="/register"
                className="inline-block bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3 px-8 rounded-full transition-colors"
              >
                Register Again
              </Link>
              <Link href="/" className="text-[#4a5750] hover:text-[#14352b] text-sm font-medium">
                Back to Home
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center">
          <Loader2 className="animate-spin text-[#14352b]" size={40} />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
