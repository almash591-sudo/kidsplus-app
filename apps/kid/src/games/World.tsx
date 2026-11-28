import { useEffect, useRef, useState } from 'react';
import { WORLD_TOPIC_ICONS } from '@kidsplus/shared/games';
import { worldOptionNumber } from '../phrases';
import { Icon } from '../ui/icons';
import {
  ask,
  nice,
  praise,
  repeatCurrentTask,
  retry,
  setTask,
  shuffled,
  type GameProps,
} from './common';
import { GameIcon } from './GameTile';
import './world.css';

type Props = GameProps<'world'>;
type Round = Props['spec']['rounds'][number];

export function WorldGame({ spec, phrases, onFinish }: Props) {
  const [page, setPage] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const note = spec.notes[page];
  const roundIndex = page - spec.notes.length;
  const next = () => {
    if (roundIndex === spec.rounds.length - 1) onFinish();
    else {
      scroller.current?.scrollTo(0, 0);
      setPage(page + 1);
    }
  };

  return (
    <div ref={scroller} className="game world-game" data-testid="game-world">
      <div className="world-panel">
        <header className="world-header">
          <span className="world-icon" aria-hidden="true">
            <GameIcon kind={WORLD_TOPIC_ICONS[spec.topic]} />
          </span>
          <div>
            <h2>{spec.heading}</h2>
            <p>
              {note
                ? `Карточка ${page + 1} из ${spec.notes.length}`
                : `Задание ${roundIndex + 1} из ${spec.rounds.length}`}
            </p>
          </div>
          <button
            type="button"
            className="world-listen"
            aria-label="Послушать ещё раз"
            onClick={() => repeatCurrentTask()}
          >
            <Icon name="ear" size={25} />
          </button>
        </header>
        {note ? (
          <WorldNote key={page} note={note} next={next} last={page === spec.notes.length - 1} />
        ) : (
          <WorldRound
            key={page}
            round={spec.rounds[roundIndex]!}
            phrases={phrases}
            next={next}
            last={roundIndex === spec.rounds.length - 1}
          />
        )}
      </div>
    </div>
  );
}

function WorldNote({
  note,
  next,
  last,
}: {
  note: Props['spec']['notes'][number];
  next: () => void;
  last: boolean;
}) {
  useEffect(() => {
    void ask(note.title, note.text);
  }, [note]);
  return (
    <>
      <article className="world-note">
        <h3>{note.title}</h3>
        <p>{note.text}</p>
      </article>
      <button type="button" className="world-next" onClick={next}>
        {last ? 'К заданиям' : 'Следующая карточка'}
      </button>
    </>
  );
}

function WorldRound({
  round,
  phrases,
  next,
  last,
}: {
  round: Round;
  phrases: Props['phrases'];
  next: () => void;
  last: boolean;
}) {
  const sequence = round.mode === 'order' ? round.steps : null;
  const [options] = useState(() => {
    const items = round.mode === 'order' ? round.steps : round.options;
    const mixed = shuffled(items);
    if (sequence && mixed.every((item, i) => item === items[i])) mixed.push(mixed.shift()!);
    return mixed;
  });
  const [placed, setPlaced] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const correct = round.mode === 'order' ? round.steps[placed.length] : round.options[0];

  useEffect(() => {
    void ask(round.prompt, ...options.flatMap((option, i) => [worldOptionNumber(i + 1), option]));
  }, [round.prompt, options]);

  function choose(option: string, button: HTMLButtonElement) {
    if (solved || wrong.includes(option) || placed.includes(option)) return;
    if (option !== correct) {
      setWrong([...wrong, option]);
      void retry(phrases);
      return;
    }
    if (sequence) {
      const updated = [...placed, option];
      setPlaced(updated);
      setWrong([]);
      if (updated.length < sequence.length) {
        nice(button);
        return;
      }
    }
    setSolved(true);
    const explain = () => ask(round.explanation);
    setTask(explain);
    void praise(phrases, undefined, [round.explanation]);
  }

  return (
    <>
      <h3 className="world-prompt">{round.prompt}</h3>
      {sequence && (
        <ol
          className="world-steps"
          data-solved={solved || undefined}
          aria-label="Порядок событий"
          aria-live="polite"
        >
          {sequence.map((step, i) => (
            <li
              key={step}
              data-placed={i < placed.length || undefined}
              aria-current={i === placed.length ? 'step' : undefined}
              aria-label={solved ? undefined : placed[i] || 'Шаг ' + (i + 1)}
            >
              <span aria-hidden="true">{i + 1}</span>
              {solved && step}
            </li>
          ))}
        </ol>
      )}
      {!solved ? (
        <div className="world-options">
          {options.map((option, i) => (
            <button
              key={option}
              type="button"
              data-testid="world-option"
              data-placed={placed.includes(option) || undefined}
              disabled={wrong.includes(option) || placed.includes(option)}
              onClick={(event) => choose(option, event.currentTarget)}
            >
              <b aria-hidden="true">{i + 1}</b>
              <span className="world-answer">{option}</span>
              {placed.includes(option) && (
                <span className="world-placed">Шаг {placed.indexOf(option) + 1}</span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="world-explanation" role="status">
            {round.explanation}
          </p>
          <button type="button" className="world-next" onClick={next}>
            {last ? 'Завершить' : 'Дальше'}
          </button>
        </>
      )}
    </>
  );
}
