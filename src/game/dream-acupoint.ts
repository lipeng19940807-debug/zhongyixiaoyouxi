import type { Game } from './model.js';
import { changeDream } from './model.js';
import { learningChange } from './learning.js';

// Positions on the existing copper-model.webp, relative to the original image.
export const DREAM_NEEDLE_POINT = { id: 'st36', label: '丙', area: '小腿', x: 61.3, y: 65.1 } as const;
export const DREAM_ACUPOINT_CHOICES = [
  { id: 'hand', label: '甲', area: '手部', x: 30.5, y: 51.7 },
  { id: 'foot', label: '乙', area: '足背', x: 38.2, y: 79.2 },
  DREAM_NEEDLE_POINT,
] as const;
export type DreamAcupointChoice = (typeof DREAM_ACUPOINT_CHOICES)[number]['id'];

const REWARD_ID = 'dream-acupoint:ST36';
export const DREAM_ACUPOINT_XP = 10;

export function hasDreamAcupointReward(game: Game): boolean {
  return game.transactions.includes(REWARD_ID);
}

export function identifyDreamAcupoint(game: Game, sessionId: string, choice: DreamAcupointChoice): Game {
  const session = game.dreamSessions?.[sessionId];
  if (choice !== 'st36' || game.route !== 'dream' || game.activeDreamId !== sessionId || !session ||
      session.skill !== 'needle' || session.paused || (session.phase !== 'ready' && session.phase !== 'active') ||
      session.needle.reason || session.needle.shots.length > 0) return game;

  const rewarded = hasDreamAcupointReward(game);
  if (rewarded && session.needle.identified) return game;

  const next = changeDream(game, current => ({ ...current, needle: { ...current.needle, identified: true } }));
  if (!rewarded) {
    if (next.learning) {
      learningChange(next, {
        id: REWARD_ID,
        currency: 'experience',
        amount: DREAM_ACUPOINT_XP,
        title: '认穴 · 足三里',
        source: 'lesson',
        ref: 'ST36',
      });
    } else {
      next.xp += DREAM_ACUPOINT_XP;
    }
    next.transactions.push(REWARD_ID);
  }
  return next;
}
