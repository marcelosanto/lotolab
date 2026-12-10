import { motion, useReducedMotion } from 'motion/react';
import { ModalityId } from '../types/lottery';
import { MODALITIES, padTwoDigits } from '../utils/lotteryConfig';

interface LotteryBallProps {
  number: number;
  modality: ModalityId;
  matched?: boolean;
  dimmed?: boolean;
  size?: 'sm' | 'md';
  animate?: boolean;
  animationIndex?: number;
}

export function LotteryBall({
  number,
  modality,
  matched = false,
  dimmed = false,
  size = 'md',
  animate = false,
  animationIndex = 0,
}: LotteryBallProps) {
  const prefersReducedMotion = useReducedMotion();
  const config = MODALITIES[modality];
  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm';

  const colorClass = matched
    ? `${config.ballBg} ring-2 ring-amber-400 ring-offset-1 font-bold shadow-xs`
    : dimmed
      ? 'bg-slate-100 text-slate-400 border border-slate-200'
      : config.ballBg;

  const baseClass = `inline-flex items-center justify-center rounded-full font-mono tabular-nums font-semibold select-none shrink-0 ${sizeClass} ${colorClass}`;

  if (animate && !prefersReducedMotion) {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.78 }}
        animate={{ opacity: 1, scale: [0.78, 1.12, 1] }}
        transition={{
          duration: 0.45,
          delay: Math.min(animationIndex * 0.025, 0.4),
          ease: [0.16, 1, 0.3, 1],
        }}
        title={matched ? `Dezena ${padTwoDigits(number)} sorteada` : undefined}
        className={baseClass}
      >
        {padTwoDigits(number)}
      </motion.span>
    );
  }

  return (
    <span
      title={matched ? `Dezena ${padTwoDigits(number)} sorteada` : undefined}
      className={`${baseClass} transition-transform duration-150`}
    >
      {padTwoDigits(number)}
    </span>
  );
}
