import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const faqs = [
  {
    q: "How is Admify different from free AI chatbots or traditional agencies?",
    a: "Free AI tools only generate generic text, and traditional agencies charge high upfront retainers or push high-commission universities. Admify runs the real end-to-end admission infrastructure—connecting Students, Admins, Counselors, and University Representatives with local BDT fee settlement, document verification, and official Offer Letter delivery.",
  },
  {
    q: "Can I apply to paid universities if I don't have an international credit card?",
    a: "Yes. For universities requiring an official application fee (such as $75–$125), Admify's Admin Fee Collection Desk lets you deposit the exact amount in BDT via bKash, Nagad, Rocket, or Bank transfer and submit your TrxID so Admin can clear your institutional fee cleanly.",
  },
  {
    q: "What happens if my chosen university has no Representative on Admify?",
    a: "Your application never hits a dead end. After your documents are verified, your assigned Counselor applies externally on that university's official admission portal, logs the External Portal Reference in your dossier, and uploads your Offer Letter PDF once issued.",
  },
  {
    q: "What do I get with my 20 Free Welcome Credits?",
    a: "Every newly registered student receives 20 Welcome Credits (৳2,000 value), enough to submit 1 Direct Application to any of our 23+ $0-application-fee universities (with ৳0 agency commission split) or explore built-in copilot tools.",
  },
  {
    q: "Do I have to hire an agency or pay a monthly subscription?",
    a: "No. Admify has zero monthly or annual subscriptions. You can apply independently using Option A (Direct Applications) and only hire a verified Agency Counselor (Option B) if and when you want dedicated human guidance.",
  },
  {
    q: "What role does AI play inside Admify?",
    a: "AI works quietly in the background as a built-in productivity assistant—helping with fast shortlist filtering, BDT/USD budgeting insights, SOP structuring, and reviewer document pre-checks—while every real approval, payment, and offer decision is verified by humans.",
  },
];

function FAQ() {
  const { isLight } = useTheme();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className={`py-24 md:py-32 relative z-10 border-t ${
      isLight ? "bg-slate-50/70 border-slate-200" : "bg-[#07142D] border-slate-800/80"
    }`}>
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-20">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border mb-4 text-xs font-bold tracking-widest uppercase ${
            isLight ? "bg-white border-sky-200 text-blue-700 shadow-sm" : "bg-[#0B1228] border-cyan-500/30 text-cyan-300"
          }`}>
            <HelpCircle className="w-3.5 h-3.5" />
            Clear Answers
          </div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`text-3xl sm:text-4xl md:text-5xl font-black mb-4 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
          >
            Frequently Asked{" "}
            <span className={`bg-gradient-to-r bg-clip-text text-transparent ${isLight ? "from-sky-600 via-blue-600 to-indigo-600" : "from-cyan-400 via-blue-400 to-purple-400"}`}>
              Questions
            </span>
          </motion.h2>

          <p className={`text-base sm:text-lg font-normal leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}>
            Everything you need to know about our AI guidance, matching algorithms, and application process.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: i * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={`rounded-2xl overflow-hidden border transition-[border-color,background-color,box-shadow] duration-200 ease-out ${
                isLight
                  ? openIndex === i
                    ? "border-cyan-500 bg-white shadow-[0_8px_24px_-6px_rgba(6,182,212,0.16)]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                  : openIndex === i
                    ? "border-cyan-500/50 bg-[#0B1228] shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                    : "border-slate-800 bg-[#0B1228]/80 hover:border-slate-700"
              }`}
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? -1 : i)}
                className="w-full px-6 py-5 flex justify-between items-center text-left cursor-pointer"
              >
                <span
                  className={`font-bold text-base sm:text-lg transition-colors pr-4 ${
                    isLight
                      ? openIndex === i ? "text-blue-700" : "text-slate-900"
                      : openIndex === i ? "text-cyan-300" : "text-white"
                  }`}
                >
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${
                    isLight
                      ? openIndex === i ? "rotate-180 text-blue-600" : "text-slate-400"
                      : openIndex === i ? "rotate-180 text-cyan-400" : "text-slate-400"
                  }`}
                />
              </button>

              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className={`px-6 pb-5 pt-2 text-sm sm:text-base leading-relaxed font-normal border-t mt-1 ${
                      isLight ? "text-slate-600 border-slate-100" : "text-slate-300 border-slate-800/80"
                    }`}>
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FAQ;
