import { motion, useReducedMotion } from 'motion/react';

const CONFETTI_PIECES = [
  { id: 1, x: -240, y: -190, rotate: -145, color: '#16A34A', delay: 0.0 },
  { id: 2, x: -195, y: -230, rotate: 90, color: '#2563EB', delay: 0.04 },
  { id: 3, x: -145, y: -175, rotate: -70, color: '#EAB308', delay: 0.02 },
  { id: 4, x: -100, y: -240, rotate: 160, color: '#9333EA', delay: 0.07 },
  { id: 5, x: -55, y: -200, rotate: -110, color: '#DC2626', delay: 0.03 },
  { id: 6, x: -15, y: -255, rotate: 85, color: '#0D9488', delay: 0.05 },
  { id: 7, x: 30, y: -225, rotate: -135, color: '#EA580C', delay: 0.01 },
  { id: 8, x: 80, y: -245, rotate: 120, color: '#16A34A', delay: 0.06 },
  { id: 9, x: 125, y: -195, rotate: -65, color: '#2563EB', delay: 0.04 },
  { id: 10, x: 175, y: -230, rotate: 150, color: '#EAB308', delay: 0.08 },
  { id: 11, x: 225, y: -185, rotate: -95, color: '#DB2777', delay: 0.02 },
  { id: 12, x: -220, y: -115, rotate: 130, color: '#22D3EE', delay: 0.09 },
  { id: 13, x: -130, y: -125, rotate: -155, color: '#DC2626', delay: 0.05 },
  { id: 14, x: -40, y: -145, rotate: 75, color: '#9333EA', delay: 0.08 },
  { id: 15, x: 55, y: -140, rotate: -120, color: '#16A34A', delay: 0.06 },
  { id: 16, x: 150, y: -120, rotate: 110, color: '#EAB308', delay: 0.07 },
  { id: 17, x: 235, y: -110, rotate: -80, color: '#2563EB', delay: 0.03 },
  { id: 18, x: -170, y: -65, rotate: 165, color: '#0D9488', delay: 0.1 },
  { id: 19, x: 10, y: -90, rotate: -140, color: '#EA580C', delay: 0.09 },
  { id: 20, x: 185, y: -70, rotate: 95, color: '#DB2777', delay: 0.11 },
];

export function ConfettiBurst() {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden flex items-center justify-center"
    >
      <div className="relative w-0 h-0">
        {CONFETTI_PIECES.map((piece) => (
          <motion.span
            key={piece.id}
            initial={{ x: 0, y: 20, scale: 0.4, opacity: 0, rotate: 0 }}
            animate={{
              x: piece.x,
              y: [20, piece.y, piece.y + 260],
              scale: [0.4, 1.05, 0.85],
              opacity: [0, 1, 1, 0],
              rotate: piece.rotate,
            }}
            transition={{
              duration: 1.9,
              delay: piece.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute block rounded-xs shadow-sm"
            style={{
              width: piece.id % 3 === 0 ? 10 : 8,
              height: piece.id % 2 === 0 ? 14 : 8,
              backgroundColor: piece.color,
            }}
          />
        ))}
      </div>
    </div>
  );
}
