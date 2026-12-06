import {
  DNA_TO_MRNA,
  findLatestBaseInDiscard,
  getExpectedMrnaBase,
  getUncompletedCodonCount,
  getValidFrameshiftTargets,
  getValidPointMutationTargets,
} from './constants.ts';
import type { GameCard, Player } from './types.ts';

/**
 * Evaluates whether a bot should spend its whole turn on a Mulligan
 * (when holding 2-3 cards and none of them match any of the next 3 upcoming DNA bases).
 */
export function shouldBotMulligan(bot: Player): boolean {
  if (bot.hand.length === 0) return false;
  const startIdx = bot.placedMrna.length;
  const upcomingNeeded = new Set(
    bot.strip.dnaBases.slice(startIdx, startIdx + 3).map((b) => DNA_TO_MRNA[b]),
  );

  for (const card of bot.hand) {
    if (card.kind === 'MUTATION') return false;
    if (upcomingNeeded.has(card.base)) return false;
  }

  return bot.hand.length >= 2;
}

/**
 * Picks the next best card for a bot to play during PLAY_PHASE.
 */
export function chooseBotPlayCard(
  bot: Player,
  allPlayers: Player[],
  baseCardsPlayedThisTurn: number,
  discardPile: GameCard[] = [],
):
  | { type: 'BASE'; card: GameCard }
  | { type: 'FRAMESHIFT'; card: GameCard; targetPlayerId: string }
  | { type: 'POINT_MUTATION'; card: GameCard; targetPlayerId: string; giveCardId: string }
  | { type: 'REPAIR_ENZYME'; card: GameCard }
  | null {
  // 1. Prioritize playing matching mRNA bases in left-to-right order (up to 3 per turn)
  if (baseCardsPlayedThisTurn < 3) {
    const expected = getExpectedMrnaBase(bot);
    if (expected) {
      const match = bot.hand.find((c) => c.kind === 'BASE' && c.base === expected);
      if (match) {
        return { type: 'BASE', card: match };
      }

      // If bot holds Proofread/Repair Enzyme AND the latest discarded base matches its exact next needed base, recover it!
      const repairCard = bot.hand.find(
        (c) => c.kind === 'MUTATION' && c.mutation === 'REPAIR_ENZYME',
      );
      const latestDiscardBase = findLatestBaseInDiscard(discardPile);
      if (repairCard && latestDiscardBase?.kind === 'BASE' && latestDiscardBase.base === expected) {
        return { type: 'REPAIR_ENZYME', card: repairCard };
      }
    }
  }

  // 2. Check if bot has a Frameshift card and an opponent has an uncompleted codon
  const frameshiftCard = bot.hand.find(
    (c) => c.kind === 'MUTATION' && c.mutation === 'FRAMESHIFT',
  );
  if (frameshiftCard) {
    const targets = getValidFrameshiftTargets(allPlayers, bot.id);
    if (targets.length > 0) {
      const sorted = [...targets].sort((a, b) => {
        const diffProgress = b.placedMrna.length - a.placedMrna.length;
        if (diffProgress !== 0) return diffProgress;
        return getUncompletedCodonCount(b) - getUncompletedCodonCount(a);
      });
      return {
        type: 'FRAMESHIFT',
        card: frameshiftCard,
        targetPlayerId: sorted[0].id,
      };
    }
  }

  // 3. Check if bot has a Point Mutation card and another card it doesn't urgently need
  const pointMutationCard = bot.hand.find(
    (c) => c.kind === 'MUTATION' && c.mutation === 'POINT_MUTATION',
  );
  if (pointMutationCard) {
    const targets = getValidPointMutationTargets(allPlayers, bot.id);
    const otherCards = bot.hand.filter((c) => c.id !== pointMutationCard.id);
    if (targets.length > 0 && otherCards.length > 0) {
      const giveCard = chooseLeastUsefulCard(bot, otherCards);
      const leader = [...targets].sort((a, b) => b.placedMrna.length - a.placedMrna.length)[0];
      return {
        type: 'POINT_MUTATION',
        card: pointMutationCard,
        targetPlayerId: leader.id,
        giveCardId: giveCard.id,
      };
    }
  }

  return null;
}

/**
 * Picks which card to discard when bot ends turn with 4 cards (keeps cards needed soonest and values Repair shield).
 */
export function chooseLeastUsefulCard(bot: Player, candidates: GameCard[]): GameCard {
  const remainingNeeded = bot.strip.dnaBases
    .slice(bot.placedMrna.length)
    .map((dna) => DNA_TO_MRNA[dna]);

  let worstCard = candidates[0];
  let worstScore = Number.POSITIVE_INFINITY;

  for (const card of candidates) {
    let score = 0;
    if (card.kind === 'MUTATION') {
      score = card.mutation === 'REPAIR_ENZYME' ? 40 : 25;
    } else {
      const firstNeededIdx = remainingNeeded.indexOf(card.base);
      if (firstNeededIdx === -1) {
        score = -100;
      } else {
        score = 100 - firstNeededIdx * 8;
      }
    }
    if (score < worstScore) {
      worstScore = score;
      worstCard = card;
    }
  }

  return worstCard;
}
