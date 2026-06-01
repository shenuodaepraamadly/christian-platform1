"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const MARQUEE_ITEMS = [
  "عظات",
  "كتب روحية",
  "ترانيم",
  "اقتباسات",
  "أباء الكنيسة",
  "أڤا هيرمينا",
  "منصة مسيحية",
];

function MarqueeRow({
  reverse = false,
  className = "",
}: {
  reverse?: boolean;
  className?: string;
}) {
  const content = MARQUEE_ITEMS.join("  •  ");
  const duplicated = `${content}  •  ${content}  •  ${content}  •  `;

  return (
    <div className={cn("overflow-hidden py-3", className)}>
      <div
        className={cn(
          "flex w-max gap-8 whitespace-nowrap px-4 text-4xl font-bold uppercase tracking-widest text-white/10 sm:text-5xl",
          reverse
            ? "animate-auth-marquee [animation-direction:reverse]"
            : "animate-auth-marquee"
        )}
      >
        <span>{duplicated}</span>
        <span aria-hidden>{duplicated}</span>
      </div>
    </div>
  );
}

export function AuthParallaxBackground() {
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-0 flex flex-col justify-center gap-6 opacity-60"
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.6 }}
      transition={{ duration: 1.2, ease: "easeOut" }}
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      >
        <MarqueeRow />
      </motion.div>
      <motion.div
        className="mt-8"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      >
        <MarqueeRow reverse />
      </motion.div>
      <motion.div
        className="mt-4 opacity-70"
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      >
        <MarqueeRow />
      </motion.div>
    </motion.div>
  );
}
