import { useEffect, useRef, useState } from 'react';
import { WORLD_TOPIC_ICONS } from '@kidsplus/shared/games';
import { Icon } from '../ui/icons';
import {
  ask,
  nice,
  praise,
  repeatCurrentTask,
  retry,
  say,
  setTask,
  shuffled,
  type GameProps,
} from './common';
import { GameIcon } from './GameTile';
import { WorldNext, WorldPicture } from './WorldVisual';
import { WorldWorkshop } from './WorldWorkshop';
import {
  WORLD_CHOOSE_GUIDE,
  WORLD_COIN_GUIDE,
  WORLD_COIN_PROMPT,
  WORLD_DAY,
  WORLD_EARTH_PICTURE,
  WORLD_NIGHT,
  WORLD_ORDER_GUIDE,
  worldNoteScene,
  worldOptionPicture,
  worldRoundForChild,
  worldRoundScene,
} from './worldPictures';
import './world.css';

type Props = GameProps<'world'>;
type Round = Props['spec']['rounds'][number];

export function WorldGame({ spec, phrases, onFinish }: Props) {
  const [page, setPage] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const listen = useRef<HTMLButtonElement>(null);
  const note = spec.notes[page];
  const activity = page === spec.notes.length ? spec.activity : undefined;
  const activityPages = spec.activity ? 1 : 0;
  const roundIndex = page - spec.notes.length - activityPages;
  const total = spec.notes.length + activityPages + spec.rounds.length;

  function next() {
    if (page === total - 1) {
      onFinish();
      return;
    }
    scroller.current?.scrollTo(0, 0);
    if (document.activeElement?.matches(':focus-visible')) {
      listen.current?.focus({ preventScroll: true });
    }
    setPage(page + 1);
  }

  return (
    <div ref={scroller} className="game world-game" data-testid="game-world">
      <div className="world-panel">
        <header className="world-header">
          <span className="world-icon" aria-hidden="true">
            <GameIcon kind={WORLD_TOPIC_ICONS[spec.topic]} />
          </span>
          <div>
            <h2>{spec.heading}</h2>
            <progress
              className="world-progress"
              aria-label="Прогресс занятия"
              max={total}
              value={page + 1}
            />
          </div>
          <button
            ref={listen}
            type="button"
            className="world-listen"
            aria-label="Послушать ещё раз"
            onClick={() => repeatCurrentTask()}
          >
            <Icon name="ear" size={25} />
          </button>
        </header>
        {note ? (
          <WorldNote
            key={page}
            note={note}
            topic={spec.topic}
            next={next}
            last={page === spec.notes.length - 1}
          />
        ) : activity ? (
          <WorldWorkshop key={page} activity={activity} phrases={phrases} next={next} />
        ) : (
          <WorldRound
            key={page}
            round={worldRoundForChild(spec.rounds[roundIndex]!)}
            phrases={phrases}
            first={roundIndex === 0}
            next={next}
            last={page === total - 1}
          />
        )}
      </div>
    </div>
  );
}

function WorldNote({
  note,
  topic,
  next,
  last,
}: {
  note: Props['spec']['notes'][number];
  topic: Props['spec']['topic'];
  next: () => void;
  last: boolean;
}) {
  const scene = worldNoteScene(note);
  const speech = scene?.[1] ?? note.text;
  useEffect(() => {
    void ask(speech);
  }, [speech]);

  return (
    <>
      <h3 className="world-note-title">{note.title}</h3>
      {scene?.[0] === WORLD_EARTH_PICTURE ? (
        <DayNight />
      ) : (
        <button
          type="button"
          className="world-scene"
          aria-label={'Послушать карточку: ' + note.title}
          onClick={() => repeatCurrentTask()}
        >
          {scene?.[2] ? (
            <img className="world-illustration" src={scene[2]} alt="" draggable={false} />
          ) : scene ? (
            <WorldPicture picture={scene[0]} />
          ) : (
            <GameIcon kind={WORLD_TOPIC_ICONS[topic]} />
          )}
          <span className="world-scene-ear">
            <Icon name="ear" size={23} />
          </span>
        </button>
      )}
      <WorldNext onClick={next}>{last ? 'К заданиям' : 'Следующая карточка'}</WorldNext>
      <details className="world-transcript">
        <summary>Текст карточки</summary>
        <p>{note.text}</p>
      </details>
    </>
  );
}

function DayNight() {
  const [night, setNight] = useState(false);

  return (
    <button
      type="button"
      className="world-scene world-day-night"
      data-night={night || undefined}
      aria-label="Повернуть Землю"
      aria-description={night ? WORLD_NIGHT : WORLD_DAY}
      onClick={() => {
        setNight(!night);
        void say(night ? WORLD_DAY : WORLD_NIGHT);
      }}
    >
      <span className="world-sun" aria-hidden="true">
        ☀️
      </span>
      <span className="world-earth" aria-hidden="true">
        <span className="world-earth-marker">🦉</span>
      </span>
      <span className="world-scene-ear">
        <Icon name="retry" size={23} />
      </span>
    </button>
  );
}

function CoinBoard() {
  const [paid, setPaid] = useState<number[]>([]);

  return (
    <div className="world-coin-board" role="group" aria-label="Семь монет для покупки карандаша">
      <span className="world-coin-price" aria-label="Карандаш за пять монет">
        <span aria-hidden="true">
          ✏️ <b>5</b>
        </span>
      </span>
      <span aria-live="polite" className="world-visually-hidden">
        Монет осталось: {7 - paid.length}
      </span>
      <div className="world-pocket">
        {Array.from({ length: 7 }, (_, i) => (
          <button
            type="button"
            className="world-coin-button"
            aria-label={'Монета ' + (i + 1)}
            aria-pressed={paid.includes(i)}
            key={i}
            onClick={(event) => {
              if (paid.includes(i)) setPaid(paid.filter((coin) => coin !== i));
              else if (paid.length < 5) {
                setPaid([...paid, i]);
                nice(event.currentTarget);
              }
            }}
          >
            <span className="world-coin" aria-hidden="true" />
            {paid.includes(i) && <Icon name="check" size={16} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function WorldRound({
  round,
  phrases,
  first,
  next,
  last,
}: {
  round: Round;
  phrases: Props['phrases'];
  first: boolean;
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
  const [solved, setSolved] = useState<string | null>(null);
  const correct = round.mode === 'order' ? round.steps[placed.length] : round.options[0];
  const coinBoard = round.mode === 'choose' && round.prompt === WORLD_COIN_PROMPT;
  const scene = worldRoundScene(round);
  const hint = round.hint;
  const guide = coinBoard ? WORLD_COIN_GUIDE : sequence ? WORLD_ORDER_GUIDE : WORLD_CHOOSE_GUIDE;

  useEffect(() => {
    void ask(round.prompt, ...(first || coinBoard ? [guide] : []));
  }, [round.prompt, first, guide, coinBoard]);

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
    setSolved(option);
    setTask(() => say(round.explanation));
    void praise(phrases, undefined, [round.explanation]);
  }

  return (
    <>
      <h3 className="world-note-title">{sequence ? 'Что за чем?' : 'Выбери картинку'}</h3>
      {coinBoard && !solved && <CoinBoard />}
      {(scene || hint) && !solved && (
        <div className="world-question-tools">
          {scene && (
            <button
              type="button"
              className="world-question-scene"
              aria-label="Послушать вопрос"
              onClick={() => repeatCurrentTask()}
            >
              <WorldPicture picture={scene} />
              <Icon name="ear" size={23} />
            </button>
          )}
          {hint && (
            <button
              type="button"
              className="world-question-hint"
              aria-label="Послушать подсказку"
              onClick={() => void say(hint)}
            >
              <Icon name="bulb" size={24} />
            </button>
          )}
        </div>
      )}
      {sequence && (
        <ol className="world-steps" aria-label="Порядок событий" aria-live="polite">
          {sequence.map((step, i) => {
            const filled = i < placed.length;
            const picture = filled ? worldOptionPicture(round, step) : undefined;
            return (
              <li
                key={step}
                data-placed={filled || undefined}
                aria-current={i === placed.length ? 'step' : undefined}
                aria-label={filled ? step : 'Шаг ' + (i + 1)}
              >
                {picture ? (
                  <WorldPicture picture={picture} />
                ) : filled ? (
                  <Icon name="check" size={20} />
                ) : (
                  i + 1
                )}
              </li>
            );
          })}
        </ol>
      )}
      {solved ? (
        <>
          <div className="world-result" role="status">
            <Icon name="check" size={27} />
            <span>Верно!</span>
            {!sequence && <WorldPicture picture={worldOptionPicture(round, solved) ?? '⭐'} />}
          </div>
          <WorldNext onClick={next}>{last ? 'Завершить' : 'Дальше'}</WorldNext>
        </>
      ) : (
        <div
          className="world-options"
          data-columns={options.length === 2 || options.length === 4 ? 2 : 3}
        >
          {options.map((option) => {
            const picture = worldOptionPicture(round, option);
            const tried = wrong.includes(option);
            const filled = placed.includes(option);
            return (
              <div className="world-option-tile" key={option} data-placed={filled || undefined}>
                <button
                  type="button"
                  className="world-pick"
                  data-testid="world-option"
                  aria-label={option}
                  disabled={tried || filled}
                  onClick={(event) => choose(option, event.currentTarget)}
                >
                  {picture ? (
                    <WorldPicture picture={picture} />
                  ) : (
                    <span className="world-answer">{option}</span>
                  )}
                  {(tried || filled) && (
                    <span className="world-mark" data-correct={filled || undefined}>
                      <Icon name={filled ? 'check' : 'close'} size={15} />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="world-option-ear"
                  aria-label={'Послушать вариант: ' + option}
                  onClick={() => void say(option)}
                >
                  <Icon name="ear" size={21} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <details className="world-transcript">
        <summary>{solved ? 'Текст объяснения' : 'Текст задания'}</summary>
        {solved ? (
          <p>{round.explanation}</p>
        ) : (
          <>
            <p>{round.prompt}</p>
            <ul>
              {options.map((option) => (
                <li key={option}>{option}</li>
              ))}
            </ul>
            {hint && <p>Подсказка. {hint}</p>}
          </>
        )}
      </details>
    </>
  );
}
