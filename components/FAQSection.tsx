"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "What are your accommodation rates?",
    answer: (
      <div className="space-y-3">
        <p>Our rooms are charged weekly.</p>
        <div>
          <strong className="text-[#111111] block mb-1">Premium Rooms</strong>
          <ul className="list-disc pl-5 space-y-1">
            <li>Single Room (Private) – ₦70,000/week</li>
            <li>Single Room (Private) – ₦40,000/week</li>
          </ul>
        </div>
        <div>
          <strong className="text-[#111111] block mb-1">
            Shared Rooms – ₦40,000/week per person
          </strong>
          <ul className="list-disc pl-5 space-y-1">
            <li>2 persons in a room</li>
            <li>3 persons in a room</li>
            <li>4 persons in a room</li>
          </ul>
        </div>
        <div>
          <strong className="text-[#111111] block mb-1">
            Shared Rooms – ₦30,000/week per person
          </strong>
          <ul className="list-disc pl-5 space-y-1">
            <li>2 persons in a room</li>
            <li>3 persons in a room</li>
            <li>4 persons in a room</li>
          </ul>
        </div>
        <p className="mt-2 italic text-[#57534e]">
          If you intend to stay for one month, simply multiply the weekly rate by 4 weeks.
        </p>
      </div>
    ),
  },
  {
    question: "Where are your hostels located?",
    answer: (
      <div className="space-y-2">
        <p>Our primary hostels in Olokonla, Ajah, Lagos are at:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Golden Rays Estate, Olokonla, Ajah, Lagos.</li>
          <li>Greenland Estate, Olokonla, Ajah, Lagos.</li>
        </ul>
        <p>
          You can also view new and upcoming properties on our{" "}
          <Link href="/locations" className="text-[#E04600] font-semibold underline">
            Locations page
          </Link>
          .
        </p>
      </div>
    ),
  },
  {
    question: "Can I reserve a room before I arrive?",
    answer: (
      <p>
        No. Rooms are allocated on a first come, first served basis. Availability changes
        regularly, so we advise you to check live availability or contact us when you are ready to
        move in.
      </p>
    ),
  },
  {
    question: "Do you offer discounts?",
    answer: (
      <p>
        Yes. Discounts may be available depending on your stay duration and room availability.
        Returning residents who extend their stay 5 times also automatically receive a 3% loyalty
        discount on subsequent renewals. Please contact us to discuss longer stays.
      </p>
    ),
  },
  {
    question: "Do you have any other hostel locations?",
    answer: (
      <p>
        We operate our properties in the Ajah axis of Lagos (including Olokonla and our upcoming
        locations). Any newly launched locations are always announced on our website and social
        media pages.
      </p>
    ),
  },
  {
    question: "What is included in the accommodation?",
    answer: (
      <div className="space-y-2">
        <p>Our hostels are designed to provide a comfortable living experience. Amenities include:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>High-speed internet (Wi-Fi)</li>
          <li>Solar / inverter backup</li>
          <li>Generator backup</li>
          <li>Functional kitchen</li>
          <li>Clean and secure environment with CCTV surveillance</li>
        </ul>
        <p className="text-xs text-[#57534e]">Amenities may vary slightly by location.</p>
      </div>
    ),
  },
  {
    question: "Who can stay in the hostel?",
    answer: (
      <p>
        Our accommodation is suitable for students, interns, NYSC members, young professionals,
        starters, and travelers looking for safe and affordable short- or medium-term accommodation.
      </p>
    ),
  },
  {
    question: "How do I make payment?",
    answer: (
      <p>
        Payment is made before check-in. Once you submit a booking request and it is approved, our
        team automatically sends our official bank account details via email and WhatsApp. After
        transfer, share your payment receipt on WhatsApp (+234 814 541 6775) for confirmation.
      </p>
    ),
  },
  {
    question: "Can I inspect the hostel before paying?",
    answer: (
      <p>
        Yes. We encourage prospective guests to inspect the property before making payment, subject
        to scheduling and current room availability.
      </p>
    ),
  },
  {
    question: "How do I know if a room is available?",
    answer: (
      <p>
        Room availability changes frequently. You can check our real-time room map on the{" "}
        <Link href="/availability" className="text-[#E04600] font-semibold underline">
          Availability page
        </Link>{" "}
        or call/WhatsApp us on <strong>08145416775</strong> to confirm current availability before
        visiting.
      </p>
    ),
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="scroll-mt-24" id="faq">
      <div className="mb-8">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
          Helpful Information
        </span>
        <h2 className="font-display text-3xl md:text-4xl text-[#111111] tracking-tight mb-2">
          Frequently Asked Questions
        </h2>
        <p className="text-[#57534e] max-w-2xl">
          Find quick answers to common questions about staying with us.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={index}
              className="bg-white overflow-hidden rounded-2xl border border-[#ddd3c6] shadow-sm transition-all duration-300"
            >
              <button
                type="button"
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
                onClick={() => toggleFAQ(index)}
              >
                <span className="font-display font-semibold text-lg text-[#111111] pr-4">
                  {faq.question}
                </span>
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border shrink-0 transition-transform duration-300 ${
                    isOpen
                      ? "rotate-180 bg-[#111111] text-white border-[#111111]"
                      : "bg-[#f7f1ea] text-[#111111] border-[#ddd3c6]"
                  }`}
                >
                  <ChevronDown size={18} />
                </div>
              </button>

              <div
                className={`transition-all duration-300 ease-in-out ${
                  isOpen ? "max-h-[800px] opacity-100 pb-6 px-6" : "max-h-0 opacity-0 px-6"
                }`}
              >
                <div className="text-[#1c1917] text-sm md:text-base leading-relaxed border-t border-[#ddd3c6] pt-4 mt-1">
                  {faq.answer}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
