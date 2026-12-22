// Shared payment channel metadata & styling across Student Wallet, Direct App Fee Checkout, and Admin Verification

export const PAYMENT_CHANNELS = [
  {
    id: "bKash",
    altId: "bKash Merchant",
    name: "bKash",
    label: "bKash Merchant",
    accountTitle: "Admify Global Merchant",
    accountNumber: "01711-223344",
    copyValue: "01711223344",
    type: "Merchant Payment",
    accentHex: "#E2136E",
    badgeClass: "bg-[#E2136E]/15 text-[#ff6ea8] border-[#E2136E]/40",
    activeRingClass: "border-[#E2136E] bg-[#E2136E]/10 shadow-[0_0_24px_rgba(226,19,110,0.2)]",
    steps: [
      "Open your bKash app and select Payment (or dial *247#).",
      "Enter Merchant number 01711-223344 and exact payable BDT amount.",
      "Enter reference/counter 1, confirm with PIN, and copy the TrxID.",
    ],
  },
  {
    id: "Nagad",
    altId: "Nagad",
    name: "Nagad",
    label: "Nagad Merchant",
    accountTitle: "Admify Global Desk",
    accountNumber: "01811-223344",
    copyValue: "01811223344",
    type: "Merchant Pay",
    accentHex: "#F6921E",
    badgeClass: "bg-[#F6921E]/15 text-[#ffb65c] border-[#F6921E]/40",
    activeRingClass: "border-[#F6921E] bg-[#F6921E]/10 shadow-[0_0_24px_rgba(246,146,30,0.2)]",
    steps: [
      "Open Nagad app and tap Merchant Pay.",
      "Send the exact BDT amount to 01811-223344.",
      "Save the TrxID from the confirmation receipt.",
    ],
  },
  {
    id: "Rocket",
    altId: "Rocket",
    name: "Rocket",
    label: "DBBL Rocket",
    accountTitle: "Admify Billing",
    accountNumber: "01911-223344-5",
    copyValue: "019112233445",
    type: "Personal / Bill Pay",
    accentHex: "#8C3494",
    badgeClass: "bg-[#8C3494]/20 text-[#dc8ce4] border-[#8C3494]/45",
    activeRingClass: "border-[#A855F7] bg-[#8C3494]/15 shadow-[0_0_24px_rgba(140,52,148,0.22)]",
    steps: [
      "Open Dutch-Bangla Rocket app or dial *322#.",
      "Transfer exact BDT amount to 01911-223344-5.",
      "Copy the Transaction ID shown in the confirmation SMS.",
    ],
  },
  {
    id: "Bank Transfer",
    altId: "Bank Deposit",
    name: "Bank Transfer",
    label: "City Bank PLC",
    accountTitle: "Admify Education Tech",
    accountNumber: "1102938475001",
    copyValue: "1102938475001",
    type: "BEFTN / NPSB / Cash Deposit",
    routing: "Routing: 225261727 • Gulshan Ave Branch",
    accentHex: "#06B6D4",
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40",
    activeRingClass: "border-cyan-400 bg-cyan-500/10 shadow-[0_0_24px_rgba(6,182,212,0.2)]",
    steps: [
      "Transfer via NPSB/BEFTN or deposit at any City Bank PLC branch.",
      "Account No: 1102938475001 (Admify Education Tech).",
      "Enter bank slip reference / NPSB TrxID and upload deposit slip.",
    ],
  },
];

export const getPaymentChannelStyle = (method = "") => {
  const clean = String(method || "").toLowerCase();
  return (
    PAYMENT_CHANNELS.find(
      (c) =>
        clean.includes(c.id.toLowerCase()) ||
        clean.includes(c.name.toLowerCase()) ||
        clean.includes(c.altId.toLowerCase())
    ) || PAYMENT_CHANNELS[3]
  );
};
