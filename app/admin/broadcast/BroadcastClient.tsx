"use client";

import { useState } from "react";
import {
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Info,
  Users,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";

interface AudienceCounts {
  activeCount: number;
  checkedOutCount: number;
  overdueCount: number;
  allResidentsCount: number;
  bookingsCount: number;
}

export default function BroadcastClient({
  initialHistory,
  audienceCounts,
  defaultTemplateName,
}: {
  initialHistory: any[];
  audienceCounts: AudienceCounts;
  defaultTemplateName: string;
}) {
  const [history, setHistory] = useState(initialHistory);
  const [activeTab, setActiveTab] = useState<"compose" | "history">("compose");

  // Form state — default to TEMPLATE_MESSAGE so all announcements use Meta's approved template automatically
  const [messageType, setMessageType] = useState<"TEMPLATE_MESSAGE" | "RAW_TEMPLATE" | "CUSTOM">(
    "TEMPLATE_MESSAGE"
  );
  const [templateName, setTemplateName] = useState(defaultTemplateName || "appointment_reminder");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("ACTIVE_RESIDENTS");
  const [customNumbers, setCustomNumbers] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "warning" | "error"; msg: string } | null>(
    null
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: messageType,
          templateName:
            messageType === "TEMPLATE_MESSAGE" || messageType === "RAW_TEMPLATE"
              ? templateName
              : undefined,
          message: messageType !== "RAW_TEMPLATE" ? message : undefined,
          targetAudience: audience,
          customNumbers: audience === "CUSTOM_NUMBERS" ? customNumbers : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to send broadcast");

      if (data.data?.history) {
        setHistory(data.data.history);
      }

      if (data.data.sent === 0 && data.data.failed > 0) {
        setFeedback({
          type: "error",
          msg: `0 of ${data.data.total} messages sent. Meta API Error: ${
            data.data.sampleError || "Check if your Meta template is Active."
          }`,
        });
      } else if (data.data.failed > 0) {
        setFeedback({
          type: "warning",
          msg: `Sent to ${data.data.sent} of ${data.data.total} recipients (${data.data.failed} failed: ${
            data.data.sampleError || "see history"
          }).`,
        });
      } else {
        setFeedback({
          type: "success",
          msg: `Broadcast delivered to ${data.data.sent} out of ${data.data.total} recipients!`,
        });
        if (messageType !== "RAW_TEMPLATE") setMessage("");
      }
    } catch (err: any) {
      setFeedback({ type: "error", msg: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDisabled =
    isSubmitting ||
    (messageType === "RAW_TEMPLATE" ? !templateName.trim() : !message.trim()) ||
    (audience === "CUSTOM_NUMBERS" && !customNumbers.trim());

  return (
    <div>
      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-white/10 mb-8 pb-px">
        <button
          onClick={() => setActiveTab("compose")}
          className={`pb-3 px-2 text-sm font-semibold transition-colors relative ${
            activeTab === "compose" ? "text-[#ff7a1a]" : "text-[#b1b1ba] hover:text-white"
          }`}
        >
          Compose Message
          {activeTab === "compose" && (
            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-[#ff7a1a] rounded-t-full shadow-[0_0_10px_rgba(255,122,26,0.5)]"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 px-2 text-sm font-semibold transition-colors relative flex items-center gap-2 ${
            activeTab === "history" ? "text-[#ff7a1a]" : "text-[#b1b1ba] hover:text-white"
          }`}
        >
          Broadcast History
          <span className="px-2 py-0.5 text-[11px] rounded-full bg-white/10 text-gray-300">
            {history.length}
          </span>
          {activeTab === "history" && (
            <div className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-[#ff7a1a] rounded-t-full shadow-[0_0_10px_rgba(255,122,26,0.5)]"></div>
          )}
        </button>
      </div>

      {/* Compose View */}
      {activeTab === "compose" && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#121216] rounded-2xl border border-white/5 p-6 shadow-card">
              <form onSubmit={handleSend} className="space-y-6">
                {feedback && (
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-3 ${
                      feedback.type === "success"
                        ? "bg-green-500/10 border-green-500/20 text-green-400"
                        : feedback.type === "warning"
                        ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-300"
                        : "bg-red-500/10 border-red-500/20 text-red-400"
                    }`}
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 className="shrink-0 mt-0.5" size={18} />
                    ) : (
                      <AlertCircle className="shrink-0 mt-0.5" size={18} />
                    )}
                    <p className="text-sm font-medium leading-relaxed">{feedback.msg}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-[#f5f5f7] mb-2">Target Audience</label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    className="w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a] transition-colors"
                  >
                    <option value="ACTIVE_RESIDENTS">
                      Active Residents ({audienceCounts.activeCount})
                    </option>
                    <option value="CHECKED_OUT_RESIDENTS">
                      Checked-Out / Former Residents ({audienceCounts.checkedOutCount})
                    </option>
                    <option value="OVERDUE_RESIDENTS">
                      Overdue Residents ({audienceCounts.overdueCount})
                    </option>
                    <option value="ALL_RESIDENTS">
                      All Residents — Active, Overdue &amp; Checked-Out ({audienceCounts.allResidentsCount})
                    </option>
                    <option value="BOOKINGS">
                      All Booking Contacts ({audienceCounts.bookingsCount})
                    </option>
                    <option value="ALL">Everyone (Residents + Bookings + Profiles)</option>
                    <option value="CUSTOM_NUMBERS">Custom Phone Numbers (Manual Entry)</option>
                  </select>
                </div>

                {audience === "CUSTOM_NUMBERS" && (
                  <div>
                    <label className="block text-sm font-medium text-[#f5f5f7] mb-2">
                      Enter Phone Numbers
                    </label>
                    <textarea
                      required
                      value={customNumbers}
                      onChange={(e) => setCustomNumbers(e.target.value)}
                      placeholder="Enter phone numbers separated by commas or newlines (e.g. 08012345678, 09087654321)"
                      rows={3}
                      className="w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a] transition-colors resize-none"
                    />
                  </div>
                )}

                {/* Primary Announcement Box */}
                {messageType !== "RAW_TEMPLATE" && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-[#f5f5f7]">
                        Announcement Message
                      </label>
                      {messageType === "TEMPLATE_MESSAGE" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                          <Sparkles size={11} /> Reaches All Residents
                        </span>
                      )}
                    </div>
                    <textarea
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="e.g., Water supply will be temporarily off tomorrow from 8am to 12pm for routine maintenance."
                      rows={5}
                      maxLength={900}
                      className="w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a] transition-colors resize-none"
                    />
                    <div className="flex items-center justify-between mt-2 text-xs text-[#b1b1ba]">
                      <span className="flex items-center gap-1">
                        <Info size={13} className="text-[#ff7a1a]" />
                        {messageType === "TEMPLATE_MESSAGE"
                          ? `Sent via Meta template "${templateName}" so residents receive it even if they haven't messaged first.`
                          : "24-hour session mode: only works if the recipient messaged your WhatsApp within the last 24 hours."}
                      </span>
                      <span>{message.length}/900</span>
                    </div>
                  </div>
                )}

                {messageType === "RAW_TEMPLATE" && (
                  <div>
                    <label className="block text-sm font-medium text-[#f5f5f7] mb-2">
                      Raw Meta Template Name
                    </label>
                    <input
                      type="text"
                      required
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="e.g., hello_world"
                      className="w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a] transition-colors"
                    />
                    <p className="text-xs text-[#b1b1ba] mt-2">
                      Sends a parameter-free approved template (e.g., <code>hello_world</code>) for testing.
                    </p>
                  </div>
                )}

                {/* Collapsible Advanced Delivery Options */}
                <div className="border border-white/5 rounded-xl bg-white/[0.02] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#b1b1ba] hover:text-white transition-colors"
                  >
                    <span>Advanced Delivery Settings (Template: {templateName})</span>
                    {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {showAdvanced && (
                    <div className="px-4 pb-4 pt-2 border-t border-white/5 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMessageType("TEMPLATE_MESSAGE");
                            if (templateName === "hello_world") setTemplateName(defaultTemplateName);
                          }}
                          className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition ${
                            messageType === "TEMPLATE_MESSAGE"
                              ? "bg-[#ff7a1a]/15 border-[#ff7a1a] text-[#ff7a1a]"
                              : "bg-[#0a0a0c] border-white/10 text-[#b1b1ba]"
                          }`}
                        >
                          Template Broadcast
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessageType("RAW_TEMPLATE")}
                          className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition ${
                            messageType === "RAW_TEMPLATE"
                              ? "bg-[#ff7a1a]/15 border-[#ff7a1a] text-[#ff7a1a]"
                              : "bg-[#0a0a0c] border-white/10 text-[#b1b1ba]"
                          }`}
                        >
                          Raw Template (Test)
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessageType("CUSTOM")}
                          className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition ${
                            messageType === "CUSTOM"
                              ? "bg-[#ff7a1a]/15 border-[#ff7a1a] text-[#ff7a1a]"
                              : "bg-[#0a0a0c] border-white/10 text-[#b1b1ba]"
                          }`}
                        >
                          24h Free-Form Text
                        </button>
                      </div>

                      {messageType === "TEMPLATE_MESSAGE" && (
                        <div>
                          <label className="block text-xs text-[#b1b1ba] mb-1.5">
                            Meta Template Name (with &#123;&#123;1&#125;&#125; Name &amp; &#123;&#123;2&#125;&#125; Message)
                          </label>
                          <input
                            type="text"
                            value={templateName}
                            onChange={(e) => setTemplateName(e.target.value)}
                            className="w-full bg-[#0a0a0c] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ff7a1a]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  disabled={isDisabled}
                  type="submit"
                  className="w-full bg-[#ff7a1a] hover:bg-[#ff9f5a] text-black font-bold py-3.5 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
                      Sending WhatsApp Broadcast...
                    </>
                  ) : (
                    <>
                      <Send size={18} /> Send Broadcast
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="hidden lg:block">
            <div className="bg-[#121216] rounded-2xl border border-white/5 p-6 shadow-card sticky top-24">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <MessageSquare size={18} className="text-[#ff7a1a]" /> WhatsApp Preview
              </h3>

              <div className="bg-[#efeae2] rounded-xl p-4 min-h-[260px] relative overflow-hidden shadow-inner flex flex-col justify-end">
                <div className="relative z-10 bg-white p-3.5 rounded-tr-lg rounded-bl-lg rounded-br-lg shadow-sm max-w-[92%] self-start text-sm text-gray-800 break-words mb-2 leading-relaxed">
                  {messageType === "RAW_TEMPLATE" ? (
                    <span className="italic text-gray-500">
                      [Meta Template: {templateName || "template_name"}]
                    </span>
                  ) : messageType === "TEMPLATE_MESSAGE" ? (
                    <>
                      <span className="font-medium">Hello [Resident Name],</span>{" "}
                      <span>
                        {message
                          ? message.replace(/[\r\n\t]+/g, " ")
                          : "Your announcement message will appear here..."}
                      </span>{" "}
                      <span className="text-gray-600">Warm regards, HOJ Hostel Management</span>
                    </>
                  ) : (
                    message || "Your message will appear here..."
                  )}
                  <div className="text-[10px] text-gray-400 text-right mt-1.5">12:00 PM ✓✓</div>
                </div>
              </div>
              <p className="text-xs text-[#b1b1ba] mt-3 leading-relaxed">
                Note: Line breaks are automatically normalized into spaces so Meta Cloud API accepts your message cleanly.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* History View */}
      {activeTab === "history" && (
        <div className="bg-[#121216] rounded-2xl border border-white/5 overflow-hidden shadow-card">
          {history.length === 0 ? (
            <div className="p-12 text-center">
              <Clock className="w-12 h-12 text-white/20 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white">No broadcasts yet</h3>
              <p className="text-[#b1b1ba] text-sm mt-1">Your broadcast history will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/[0.02]">
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Date &amp; Time
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Message
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Audience
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold text-[#b1b1ba] uppercase tracking-wider">
                      Delivery Stats
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.map((item, i) => (
                    <tr key={item.id || i} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#f5f5f7]">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#b1b1ba]">
                        <span className="px-2 py-1 rounded bg-white/5 border border-white/10 text-xs">
                          {item.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-[#f5f5f7] max-w-[260px]">
                        <div className="truncate" title={item.message}>
                          {item.message}
                        </div>
                        {item.errors && item.errors.length > 0 && (
                          <div className="text-[11px] text-red-400 mt-1 truncate" title={item.errors[0].error}>
                            Err: {item.errors[0].error}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-[#b1b1ba]">
                        <div className="flex items-center gap-1.5">
                          <Users size={14} /> {item.totalRecipients}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 text-xs rounded-full font-medium ${
                            item.status === "COMPLETED"
                              ? "bg-green-500/10 text-green-400"
                              : item.status === "FAILED"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-yellow-500/10 text-yellow-400"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs">
                        <div className="flex gap-3 text-[#b1b1ba]">
                          <span className="text-blue-400" title="Sent">
                            {item.stats.sent} S
                          </span>
                          <span className="text-gray-300" title="Delivered">
                            {item.stats.delivered} D
                          </span>
                          <span className="text-green-400" title="Read">
                            {item.stats.read} R
                          </span>
                          <span className="text-red-400" title="Failed">
                            {item.stats.failed} F
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
