import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  children: ReactNode;
  className?: string;
  destaque?: boolean;
}

/** Cartão de vidro. Com `destaque`, inclina levemente em 3D ao passar o mouse. */
export function CartaoVidro({ children, className, destaque = false }: Props) {
  const reduzir = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [4, -4]), { stiffness: 200, damping: 20 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-4, 4]), { stiffness: 200, damping: 20 });
  const inclinar = destaque && !reduzir;
  return (
    <motion.div
      className={cn("vidro rounded-2xl p-5", className)}
      {...(inclinar
        ? {
            style: { rotateX: rx, rotateY: ry, transformPerspective: 900 },
            onMouseMove: (e: MouseEvent<HTMLDivElement>) => {
              const r = e.currentTarget.getBoundingClientRect();
              x.set((e.clientX - r.left) / r.width - 0.5);
              y.set((e.clientY - r.top) / r.height - 0.5);
            },
            onMouseLeave: () => {
              x.set(0);
              y.set(0);
            },
          }
        : {})}
    >
      {children}
    </motion.div>
  );
}
