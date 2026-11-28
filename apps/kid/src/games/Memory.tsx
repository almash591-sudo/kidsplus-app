import { mediaUrl } from '@kidsplus/shared/api';
import { useEffect, useRef, useState } from 'react';
import { fx } from '../fx';
import { afterSpeech, praise, say, shuffled, type GameProps } from './common';
import { CachedImg } from '../ui/CachedImg';
import { GameTableHeader } from './GameTableHeader';
import { MEMORY_THEMES, memoryHint } from './memoryThemes';

type Card = { key: number; pair: number } & (
  { id: string } | { slot: number; label: string; explanation: string }
);

function buildCards({ imageIds, theme }: GameProps<'memory'>['spec']): Card[] {
  if (!theme) {
    return shuffled(
      imageIds.flatMap((id, pair) => [0, 1].map((k) => ({ key: pair * 2 + k, id, pair }))),
    );
  }
  const deck = MEMORY_THEMES[theme];
  const pairs = shuffled(deck.pairs.map((_, index) => index)).slice(0, deck.pairsPerGame);
  return shuffled(
    pairs.flatMap((pair) => {
      const { item, scene, explanation } = deck.pairs[pair]!;
      return [item, scene].map((label, side) => ({
        key: pair * 2 + side,
        pair,
        slot: pair + side * deck.pairs.length,
        label,
        explanation,
      }));
    }),
  );
}

/** Найди пару: открываем по две карточки; совпали — остаются открытыми. */
export function Memory({ spec, phrases, onFinish }: GameProps<'memory'>) {
  const [cards] = useState(() => buildCards(spec));
  const { theme } = spec;
  const total = cards.length / 2;
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const field = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const element = field.current!;
    const observer = new ResizeObserver(() =>
      setArea({ w: element.clientWidth, h: element.clientHeight }),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
    };
  }, []);
  const { cols, rows, size } = gridFor(cards.length, area.w - 16, area.h - 20);

  const flip = (i: number) => {
    if (busy.current) return;
    const card = cards[i]!;
    const description = 'label' in card ? card : undefined;
    if (found.has(card.pair)) {
      if (description) void say(description.explanation);
      return;
    }
    if (open.includes(i)) {
      if (description) void say(description.label);
      return;
    }
    const next = [...open, i];
    fx.flip();
    setOpen(next);
    if (next.length < 2) {
      if (description) void say(description.label);
      return;
    }
    busy.current = true;
    if (cards[next[0]!]!.pair === card.pair) {
      const all = new Set(found).add(card.pair);
      setFound(all);
      setOpen([]);
      const finished = all.size === total;
      busy.current = finished;
      const speech = praise(phrases, undefined, description ? [description.explanation] : []);
      if (finished) {
        if (description) void afterSpeech(speech, 1200, 7500).then(onFinish);
        else timer.current = setTimeout(onFinish, 1200);
      }
    } else {
      if (description) void say(description.label);
      timer.current = setTimeout(
        () => {
          setOpen([]);
          busy.current = false;
        },
        description ? 1600 : 1000,
      );
    }
  };

  return (
    <div className="fairy-table-game" data-testid="game-memory" data-theme={theme}>
      <GameTableHeader
        kind="memory"
        title={theme ? MEMORY_THEMES[theme].title : 'Найди пару'}
        hint={memoryHint(theme)}
        done={found.size}
        total={total}
      />
      <div className="game-table-field" ref={field}>
        <div
          className="memory-grid fairy-memory-grid"
          style={
            {
              gridTemplateColumns: `repeat(${cols}, auto)`,
              '--card-w': `${Math.min(190, size)}px`,
              '--card-h': `${Math.min(190, size)}px`,
            } as React.CSSProperties
          }
          data-cols={cols}
          data-rows={rows}
        >
          {cards.map((c, i) => {
            const matched = found.has(c.pair);
            const shown = open.includes(i) || matched;
            const status = matched ? ': пара найдена' : shown ? ': открыта' : '';
            const label = `Карточка ${i + 1}${status}`;
            return (
              <button
                key={c.key}
                type="button"
                className={
                  matched ? 'memory-card open found' : shown ? 'memory-card open' : 'memory-card'
                }
                data-testid="memory-card"
                data-pair={c.pair}
                style={{ '--i': i } as React.CSSProperties}
                aria-label={shown && 'label' in c ? `${label}. ${c.label}` : label}
                aria-pressed={shown}
                aria-disabled={matched && !theme}
                onClick={() => flip(i)}
              >
                {shown &&
                  ('id' in c ? (
                    <CachedImg src={mediaUrl(c.id)} alt="" draggable={false} />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="memory-picture"
                      style={{
                        backgroundPosition: `${(c.slot % 3) * 50}% ${(Math.floor(c.slot / 3) * 100) / 3}%`,
                      }}
                    />
                  ))}
                {matched && (
                  <span className="memory-found-mark" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Сетка с самыми крупными карточками для области w × h. */
export function gridFor(n: number, w: number, h: number, gap = 12) {
  let best = { cols: 1, rows: n, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows);
    if (size > best.size) best = { cols, rows, size: Math.floor(size) };
  }
  return best;
}
