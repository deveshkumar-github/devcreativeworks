import { motion } from "motion/react";

const PHONE = "917013906671";

function WhatsAppLogo({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.004 2.667C8.65 2.667 2.67 8.647 2.67 16c0 2.353.615 4.651 1.784 6.675L2.56 29.44l6.935-1.82A13.27 13.27 0 0 0 16.004 29.333C23.357 29.333 29.337 23.353 29.337 16S23.357 2.667 16.004 2.667Zm7.78 18.893c-.332.936-1.933 1.788-2.664 1.894-.683.1-1.545.142-2.495-.16-.576-.183-1.316-.427-2.263-.836-3.98-1.718-6.58-5.736-6.778-6-.198-.265-1.617-2.152-1.617-4.104 0-1.953 1.023-2.913 1.387-3.31.363-.397.793-.496 1.057-.496.265 0 .529.003.76.014.244.012.571-.093.893.681.331.794 1.125 2.747 1.224 2.946.1.198.166.43.033.695-.132.265-.198.43-.397.661-.198.232-.417.518-.595.695-.198.198-.405.414-.174.811.232.397 1.031 1.701 2.214 2.756 1.522 1.356 2.805 1.777 3.202 1.976.397.198.628.165.86-.1.231-.264.992-1.157 1.257-1.554.264-.397.529-.331.893-.198.364.132 2.315 1.092 2.712 1.29.397.199.661.298.76.463.1.166.1.959-.232 1.895Z" />
    </svg>
  );
}

export function WhatsAppFab() {
  return (
    <motion.a
      href={`https://wa.me/${PHONE}?text=${encodeURIComponent("Hi Dev Creative Works, I'd like to discuss a project.")}`}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp Us"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.5, type: "spring", stiffness: 240, damping: 20 }}
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-50 group"
    >
      <span className="relative flex items-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white pl-3.5 pr-3.5 sm:pr-5 py-3 shadow-[0_14px_34px_-10px_rgba(37,211,102,0.55)] ring-1 ring-white/25 transition-colors">
        <WhatsAppLogo className="w-5 h-5 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold tracking-tight">WhatsApp Us</span>
      </span>
    </motion.a>
  );
}