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

type IllustratedNote = [title: string, picture: string, speech: string, image?: string];
export type IllustratedRound = [round: Round, scene: string, pictures: string[]];

export function illustratedLesson(
  key: string,
  topic: WorldGame['topic'],
  heading: string,
  note: IllustratedNote | null,
  rounds: IllustratedRound[],
  activity?: WorldGame['activity'],
) {
  const spec: WorldGame = {
    kind: 'world',
    topic,
    heading,
    notes: note ? [{ title: note[0], text: note[2] }] : [],
    rounds: rounds.map(([round]) => round),
    ...(activity ? { activity } : {}),
  };
  return { lesson: { key, spec }, note, rounds };
}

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
