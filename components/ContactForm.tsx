"use client";

import { useState, useEffect } from "react";
import { Send, CheckCircle2, AlertCircle, RefreshCw, MessageSquare } from "lucide-react";

export default function ContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [captcha, setCaptcha] = useState({ num1: 0, num2: 0, answer: 0, input: "" });

  const generateCaptcha = () => {
    const n1 = Math.floor(Math.random() * 9) + 1;
    const n2 = Math.floor(Math.random() * 9) + 1;
    setCaptcha({ num1: n1, num2: n2, answer: n1 + n2, input: "" });
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const resetForm = () => {
    setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
    setSuccess(false);
    setError("");
    generateCaptcha();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    if (parseInt(captcha.input) !== captcha.answer) {
      setError("Incorrect verification sum. Please check the numbers and try again.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          captchaAnswer: captcha.answer,
          captchaInput: captcha.input,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to send inquiry");
        generateCaptcha();
      } else {
        setSuccess(true);
      }
    } catch {
      setError("Something went wrong. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 text-center shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-full bg-green-100 border border-green-300 flex items-center justify-center text-green-700 mb-5">
          <CheckCircle2 size={34} />
        </div>
        <h3 className="font-display text-2xl mb-2 text-[#14352b]">Inquiry Received!</h3>
        <p className="text-[#4a5750] text-sm mb-4 max-w-md mx-auto leading-relaxed">
          Thank you for reaching out to House of Jesse (HOJ Hostel). We have sent an automated
          confirmation to <strong className="text-[#1b2420]">{formData.email}</strong> and our
          management team will respond shortly.
        </p>
        <div className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] text-xs text-[#1b2420] mb-6 text-left max-w-md mx-auto">
          <strong className="block text-[#14352b] mb-1">Quick Automated Reference:</strong>
          <span>
            • Weekly Rates: ₦30,000 – ₦70,000 / week
            <br />• Locations: Golden Rays Estate &amp; Greenland Estate, Olokonla, Ajah
            <br />• Returning Residents: Renew in 3 clicks on the Bookings page
          </span>
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="px-7 py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white transition font-semibold text-sm"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 relative overflow-hidden shadow-sm">
      <div className="absolute top-0 right-0 p-8 opacity-[0.04] rotate-12 -translate-y-4 translate-x-4 pointer-events-none text-[#14352b]">
        <MessageSquare size={110} />
      </div>

      <div className="mb-7">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
          Direct Message
        </span>
        <h3 className="font-display text-2xl mb-1.5 text-[#14352b]">Send us a Message</h3>
        <p className="text-[#4a5750] text-sm">
          Have a question about rooms or bookings? Fill the form below for a prompt response.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="John Doe"
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-all placeholder:text-[#5d6a63]/70"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              placeholder="john@example.com"
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-all placeholder:text-[#5d6a63]/70"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Phone (Optional)
            </label>
            <input
              type="tel"
              placeholder="+234..."
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-all placeholder:text-[#5d6a63]/70"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
              Subject *
            </label>
            <input
              type="text"
              required
              placeholder="Room Inquiry"
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-all placeholder:text-[#5d6a63]/70"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
            Your Message *
          </label>
          <textarea
            required
            rows={4}
            placeholder="Tell us how we can help you..."
            className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-all placeholder:text-[#5d6a63]/70 resize-none"
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          />
        </div>

        {/* Math Verification */}
        <div className="p-3.5 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#4a5750]">Quick check:</span>
            <div className="font-bold text-[#14352b] tracking-wider text-base bg-white px-3.5 py-1.5 rounded-lg border border-[#ddd3c6]">
              {captcha.num1} + {captcha.num2} = ?
            </div>
            <button
              type="button"
              onClick={generateCaptcha}
              aria-label="New numbers"
              className="text-[#4a5750] hover:text-[#14352b] transition p-1"
            >
              <RefreshCw size={16} />
            </button>
          </div>
          <input
            type="number"
            required
            placeholder="Sum"
            value={captcha.input}
            onChange={(e) => setCaptcha({ ...captcha, input: e.target.value })}
            className="w-24 bg-white border border-[#ddd3c6] rounded-lg px-3 py-2 text-center text-[#1b2420] font-bold focus:outline-none focus:border-[#14352b]"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-300 text-red-700 text-sm font-medium">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-3.5 rounded-full shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 text-base"
        >
          {submitting ? (
            <>
              <RefreshCw className="animate-spin" size={18} />
              Sending Inquiry...
            </>
          ) : (
            <>
              <Send size={18} />
              Send Message
            </>
          )}
        </button>

        <p className="text-[11px] text-[#4a5750] text-center mt-2">
          An automated confirmation receipt will be sent to your email immediately.
        </p>
      </form>
    </div>
  );
}
