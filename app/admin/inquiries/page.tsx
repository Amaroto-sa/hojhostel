"use client";

import { useState, useEffect } from "react";
import {
  Mail,
  Phone,
  Calendar,
  Trash2,
  CheckCircle,
  Clock,
  Reply,
  X,
  Send,
} from "lucide-react";

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [replyModal, setReplyModal] = useState<{ open: boolean; inquiry: any | null }>({
    open: false,
    inquiry: null,
  });
  const [replyMessage, setReplyMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchInquiries();
  }, []);

  const fetchInquiries = () => {
    fetch("/api/inquiries")
      .then((res) => res.json())
      .then((data) => {
        setInquiries(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await fetch(`/api/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setInquiries(inquiries.map((inq) => (inq.id === id ? { ...inq, status } : inq)));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteInquiry = async (id: string) => {
    if (!confirm("Are you sure you want to delete this inquiry?")) return;
    try {
      await fetch(`/api/inquiries/${id}`, { method: "DELETE" });
      setInquiries(inquiries.filter((inq) => inq.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReplySubmit = async () => {
    if (!replyModal.inquiry) return;
    if (!replyMessage.trim()) return alert("Please enter a message to send.");

    setSending(true);
    try {
      const res = await fetch(`/api/inquiries/${replyModal.inquiry.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: replyMessage }),
      });

      if (!res.ok) throw new Error("Failed to send reply");

      setInquiries(
        inquiries.map((inq) =>
          inq.id === replyModal.inquiry.id ? { ...inq, status: "REPLIED" } : inq
        )
      );

      setReplyModal({ open: false, inquiry: null });
      setReplyMessage("");
      alert("Reply sent successfully via email!");
    } catch (error) {
      console.error(error);
      alert("An error occurred while sending the email reply.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-[#57534e]">Loading Inquiries...</div>;
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#e0660f] mb-1">
            Contact Form Messages
          </span>
          <h1 className="text-3xl font-display text-[#111111] mb-1">Website Inquiries</h1>
          <p className="text-[#57534e] text-sm">
            Manage and respond to messages from the contact form.
          </p>
        </div>
        <div className="bg-white border border-[#ddd3c6] px-4 py-2 rounded-full text-xs text-[#111111] font-bold flex items-center gap-2 shadow-sm">
          <Mail size={14} className="text-[#e0660f]" />
          Total: {inquiries.length}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {inquiries.length === 0 ? (
          <div className="glass p-20 text-center text-[#57534e]">
            <Mail size={40} className="mx-auto mb-4 text-[#111111]/20" />
            <p>No inquiries found.</p>
          </div>
        ) : (
          inquiries.map((inquiry) => (
            <div
              key={inquiry.id}
              className={`glass p-6 md:p-8 transition-all ${
                inquiry.status === "UNREAD" ? "border-l-4 border-l-[#111111]" : ""
              }`}
            >
              <div className="flex flex-wrap justify-between items-start gap-4 mb-5">
                <div className="space-y-1.5">
                  <h3 className="text-xl font-display text-[#111111] font-bold flex items-center gap-2">
                    {inquiry.subject}
                    {inquiry.status === "UNREAD" && (
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#111111] text-white font-bold">
                        NEW
                      </span>
                    )}
                    {inquiry.status === "REPLIED" && (
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                        REPLIED
                      </span>
                    )}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#57534e]">
                    <span className="flex items-center gap-1.5 text-[#111111] font-bold">
                      {inquiry.name}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Mail size={14} className="text-[#e0660f]" />
                      {inquiry.email}
                    </span>
                    {inquiry.phone && (
                      <span className="flex items-center gap-1.5 font-medium">
                        <Phone size={14} className="text-[#e0660f]" />
                        {inquiry.phone}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      <Calendar size={14} className="text-[#e0660f]" />
                      {new Date(inquiry.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReplyModal({ open: true, inquiry })}
                    className="px-4 py-2 rounded-full bg-[#111111] text-white hover:bg-[#000000] transition-all flex items-center gap-2 text-xs font-semibold"
                    title="Reply to Inquiry"
                  >
                    <Reply size={14} /> Reply
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(
                        inquiry.id,
                        inquiry.status === "READ" ? "UNREAD" : "READ"
                      )
                    }
                    className={`p-2 rounded-xl border transition-all ${
                      inquiry.status === "READ"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : "bg-[#f7f1ea] border-[#ddd3c6] text-[#111111] hover:bg-[#ddd3c6]/50"
                    }`}
                    title={inquiry.status === "READ" ? "Mark as Unread" : "Mark as Read"}
                  >
                    {inquiry.status === "READ" ? (
                      <CheckCircle size={16} />
                    ) : (
                      <Clock size={16} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteInquiry(inquiry.id)}
                    className="p-2 rounded-xl bg-red-50 border border-red-300 text-red-700 hover:bg-red-100 transition-all"
                    title="Delete Inquiry"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] text-sm leading-relaxed">
                {inquiry.message}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reply Modal */}
      {replyModal.open && replyModal.inquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#ddd3c6] rounded-2xl shadow-2xl w-full max-w-2xl p-6 md:p-8 relative text-[#1c1917]">
            <button
              type="button"
              onClick={() => setReplyModal({ open: false, inquiry: null })}
              className="absolute top-4 right-4 text-[#57534e] hover:text-[#111111] transition"
            >
              <X size={20} />
            </button>

            <h2 className="font-display text-2xl text-[#111111] mb-4 flex items-center gap-2">
              <Reply size={22} className="text-[#e0660f]" /> Reply via Email
            </h2>

            <div className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl p-4 mb-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534e] font-semibold w-20">To:</span>
                <span className="text-[#111111] font-bold flex-1">
                  {replyModal.inquiry.name} &lt;{replyModal.inquiry.email}&gt;
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534e] font-semibold w-20">Subject:</span>
                <span className="text-[#1c1917] font-semibold flex-1">
                  Re: {replyModal.inquiry.subject}
                </span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Your Message
              </label>
              <textarea
                rows={7}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your response here... (It will be emailed directly to them)"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] transition-colors resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReplyModal({ open: false, inquiry: null })}
                className="px-6 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold text-sm hover:bg-[#ddd3c6]/50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReplySubmit}
                disabled={sending || !replyMessage.trim()}
                className="flex-1 py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {sending ? (
                  "Sending Email..."
                ) : (
                  <>
                    <Send size={16} /> Send Email Reply
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
