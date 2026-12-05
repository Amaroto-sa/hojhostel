"use client";

import { useState, useEffect, useRef } from "react";
import { X, Image as ImageIcon, Bot } from "lucide-react";

export default function DraggableBot() {
  const [position, setPosition] = useState({ x: -1, y: -1 });
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const botRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"ASK" | "DONE" | "DISMISSED">("ASK");
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setSettings(data);
        if (typeof window !== "undefined") {
          setPosition({
            x: window.innerWidth - 350,
            y: window.innerHeight - 250,
          });
        }
        setLoading(false);

        if (data.system_bot_enabled === "false") {
          setDisabled(true);
          return;
        }

        if (data.pictorial_display_enabled === "true") {
          setStep("DISMISSED");
        } else {
          setTimeout(() => setIsOpen(true), 3000);
        }
      })
      .catch(() => setLoading(false));
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    setDragging(true);
    const rect = botRef.current!.getBoundingClientRect();
    setOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (dragging) {
      setPosition({
        x: e.clientX - offset.x,
        y: e.clientY - offset.y,
      });
    }
  };

  const handlePointerUp = () => setDragging(false);

  useEffect(() => {
    if (dragging) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", handlePointerUp);
    }
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [dragging, offset]);

  async function handleResponse(isYes: boolean) {
    if (isYes) {
      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "pictorial_display_enabled", value: "true" }),
      });
    }
    setStep("DONE");
  }

  if (loading || disabled) return null;

  const botName = settings.bot_greeting_name || "Miss Azubuike";

  return (
    <div
      ref={botRef}
      onPointerDown={handlePointerDown}
      style={{
        position: "fixed",
        left: position.x >= 0 ? position.x : "auto",
        top: position.y >= 0 ? position.y : "auto",
        touchAction: "none",
      }}
      className="z-[9999] cursor-grab active:cursor-grabbing flex flex-col items-end gap-3 drop-shadow-xl"
    >
      {isOpen && step !== "DISMISSED" && (
        <div className="bg-white border border-[#ddd3c6] shadow-xl rounded-2xl p-5 w-[300px] border-b-4 border-b-[#111111] text-[#1c1917] relative">
          <button
            type="button"
            onClick={() => setStep("DISMISSED")}
            className="absolute top-3 right-3 text-[#57534e] hover:text-[#111111] transition z-20"
          >
            <X size={16} />
          </button>
          <div className="flex gap-3 items-start mb-4 relative z-10">
            <div className="w-11 h-11 rounded-full bg-[#111111] flex items-center justify-center text-[#ff7a1a] shrink-0">
              <Bot size={22} />
            </div>
            <div className="pt-0.5">
              <h4 className="text-[#111111] font-display font-bold text-sm leading-tight">
                Admin Assistant
              </h4>
              <p className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Active
              </p>
            </div>
          </div>

          <div className="text-sm text-[#1c1917] mb-5 leading-relaxed font-medium">
            {step === "ASK" ? (
              <p>
                Hi <b className="text-[#111111]">{botName}</b>,{" "}
                {settings.bot_greeting_text || "are photos ready for rooms?"}
              </p>
            ) : (
              <p>
                Preference saved.
                <br />
                <span className="text-xs text-[#57534e] mt-2 block font-normal">
                  You can update display settings anytime in Admin Site Settings.
                </span>
              </p>
            )}
          </div>

          {step === "ASK" ? (
            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => handleResponse(true)}
                className="flex-[3] py-2.5 rounded-full bg-[#111111] text-white font-semibold hover:bg-[#000000] transition flex items-center justify-center gap-1.5 text-xs"
              >
                <ImageIcon size={14} /> Yes, display photos
              </button>
              <button
                type="button"
                onClick={() => handleResponse(false)}
                className="flex-[2] py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold hover:bg-[#ddd3c6]/50 transition text-xs"
              >
                Not yet
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setStep("DISMISSED")}
              className="w-full py-2.5 rounded-full bg-[#111111] text-white font-semibold hover:bg-[#000000] transition text-xs"
            >
              Close window
            </button>
          )}
        </div>
      )}

      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 rounded-2xl bg-[#111111] border border-[#ff7a1a]/50 shadow-lg flex items-center justify-center text-[#ff7a1a] hover:bg-[#000000] transition-all cursor-pointer z-50 float-right self-end"
      >
        {isOpen ? <X size={24} /> : <Bot size={28} />}
      </div>
    </div>
  );
}
