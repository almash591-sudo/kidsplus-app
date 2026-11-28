import type { z } from 'zod';
import type { worldGame } from './games';

type WorldGame = z.infer<typeof worldGame>;
type Round = WorldGame['rounds'][number];
type Note = [title: string, text: string];
type Topic = Exclude<WorldGame['topic'], 'riddles' | 'order'>;

export interface WorldLesson {
  key: string;
  spec: WorldGame;
}

/** Первый вариант верный. В игре порядок кнопок перемешивается. */
export const choose = (prompt: string, explanation: string, ...options: string[]): Round => ({
  mode: 'choose',
  prompt,
  options,
  explanation,
});
export const order = (prompt: string, explanation: string, ...steps: string[]): Round => ({
  mode: 'order',
  prompt,
  steps,
  explanation,
});

export function topic(
  key: Topic,
  title: string,
  challenge: string,
  notes: Note[],
  practice: Round[],
  apply: Round[],
): WorldLesson[] {
  return [
    {
      key,
      spec: {
        kind: 'world',
        topic: key,
        heading: title,
        rounds: practice,
        notes: notes.map(([title, text]) => ({ title, text })),
      },
    },
    {
      key: `${key}-challenge`,
      spec: { kind: 'world', topic: key, heading: challenge, notes: [], rounds: apply },
    },
  ];
}
