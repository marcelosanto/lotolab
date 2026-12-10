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

const MODALITY_BALL_COLORS: Record<
  ModalityId,
  { initialBg: string; peakBg: string; finalBg: string; initialText: string; finalText: string }
> = {
  lotofacil: {
    initialBg: '#f3e8ff',
    peakBg: '#a855f7',
    finalBg: '#7e22ce',
    initialText: '#581c87',
    finalText: '#ffffff',
  },
  megasena: {
    initialBg: '#d1fae5',
    peakBg: '#10b981',
    finalBg: '#047857',
    initialText: '#064e3b',
    finalText: '#ffffff',
  },
  quina: {
    initialBg: '#dbeafe',
    peakBg: '#3b82f6',
    finalBg: '#1d4ed8',
    initialText: '#1e3a8a',
    finalText: '#ffffff',
  },
};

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
  const palette = MODALITY_BALL_COLORS[modality];
  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' : 'w-9 h-9 text-sm';

  const colorClass = matched
    ? `${config.ballBg} ring-2 ring-amber-400 ring-offset-1 font-bold shadow-xs`
    : dimmed
      ? 'bg-slate-100 text-slate-400 border border-slate-200'
      : config.ballBg;

  const baseClass = `inline-flex items-center justify-center rounded-full font-mono tabular-nums font-semibold select-none shrink-0 ${sizeClass}`;

  if (animate && !prefersReducedMotion && !dimmed) {
    return (
      <motion.span
        initial={{
          opacity: 0,
          scale: 0.76,
          backgroundColor: palette.initialBg,
          color: palette.initialText,
        }}
        animate={{
          opacity: 1,
          scale: [0.76, 1.12, 1],
          backgroundColor: [palette.initialBg, palette.peakBg, palette.finalBg],
          color: [palette.initialText, '#ffffff', palette.finalText],
        }}
        transition={{
          duration: 0.55,
          delay: Math.min(animationIndex * 0.025, 0.42),
          ease: [0.16, 1, 0.3, 1],
        }}
        whileHover={{ scale: 1.07 }}
        title={matched ? `Dezena ${padTwoDigits(number)} sorteada` : undefined}
        className={`${baseClass} ${matched ? 'ring-2 ring-amber-400 ring-offset-1 font-bold shadow-xs' : ''}`}
      >
        {padTwoDigits(number)}
      </motion.span>
    );
  }

  return (
    <span
      title={matched ? `Dezena ${padTwoDigits(number)} sorteada` : undefined}
      className={`${baseClass} ${colorClass} transition-all duration-200`}
    >
      {padTwoDigits(number)}
    </span>
  );
}
