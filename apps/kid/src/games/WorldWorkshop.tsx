import { useEffect, useState } from 'react';
import { Icon } from '../ui/icons';
import { ask, nice, retry, say, shuffled, type GameProps } from './common';
import {
  BUDGET_ITEMS,
  BUDGET_SPEECH,
  BUDGET_TOTAL,
  DETECTIVE_CARDS,
  DETECTIVE_READ,
  DETECTIVE_TASKS,
  WATER_CELLS,
  WATER_COLUMNS,
  WATER_MAPS,
  WATER_REPAIR,
  type WorldActivity,
} from './worldActivityData';
import { WorldNext, WorldPicture } from './WorldVisual';
import { WorldExperiment } from './WorldExperiment';
import './world-workshop.css';

type WorkshopProps = {
  phrases: GameProps<'world'>['phrases'];
  next: () => void;
};

export function WorldWorkshop({ activity, ...props }: WorkshopProps & { activity: WorldActivity }) {
  switch (activity) {
    case 'budget':
      return <BudgetWorkshop next={props.next} />;
    case 'water':
      return <WaterWorkshop {...props} />;
    case 'detective':
      return <DetectiveWorkshop {...props} />;
    case 'drops':
    case 'shadows':
      return <WorldExperiment activity={activity} next={props.next} />;
  }
}

function BudgetWorkshop({ next }: Pick<WorkshopProps, 'next'>) {
  const [allocated, setAllocated] = useState({ lunch: 0, saving: 0, stickers: 0, bus: 0 });
  const [surprise, setSurprise] = useState(false);
  const coins = BUDGET_TOTAL - Object.values(allocated).reduce((sum, count) => sum + count, 0);
  const essentialsPaid = allocated.lunch === 2 && allocated.saving === 2;
  const complete = essentialsPaid && (surprise ? allocated.bus === 1 : allocated.stickers === 1);
  const instruction = surprise
    ? complete
      ? BUDGET_SPEECH.done
      : BUDGET_SPEECH.surprise
    : complete
      ? BUDGET_SPEECH.ready
      : BUDGET_SPEECH.start;

  useEffect(() => {
    void ask(instruction);
  }, [instruction]);

  return (
    <>
      <h3 className="world-note-title">{surprise ? 'Понадобился билет' : 'Разложи монеты'}</h3>
      <div className="world-workshop-wallet" aria-label="Кошелёк" role="group">
        <span aria-hidden="true">👛</span>
        <span aria-live="polite" className="world-visually-hidden">
          В кошельке {coins} монет
        </span>
        {Array.from({ length: BUDGET_TOTAL }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="world-coin"
            data-spent={i >= coins || undefined}
          />
        ))}
      </div>
      <div className="world-budget-items">
        {BUDGET_ITEMS.slice(0, surprise ? 4 : 3).map(({ key, title, picture, cost }) => {
          const count = allocated[key];
          return (
            <div
              className="world-budget-item"
              key={key}
              data-funded={count === cost || undefined}
              role="group"
              aria-label={title}
            >
              <WorldPicture picture={picture} />
              <div className="world-budget-slots" aria-hidden="true">
                {Array.from({ length: cost }, (_, i) => (
                  <span className="world-coin" key={i} data-spent={i >= count || undefined} />
                ))}
              </div>
              <span className="world-visually-hidden" aria-live="polite">
                {count} из {cost} монет
              </span>
              <div className="world-budget-controls">
                <button
                  type="button"
                  aria-label={title + ': вернуть монету'}
                  disabled={!count}
                  onClick={() => setAllocated({ ...allocated, [key]: count - 1 })}
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={title + ': положить монету'}
                  disabled={count === cost}
                  onClick={(event) => {
                    if (!coins) {
                      void say(BUDGET_SPEECH.empty);
                      return;
                    }
                    setAllocated({ ...allocated, [key]: count + 1 });
                    nice(event.currentTarget);
                  }}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {complete && (
        <WorldNext onClick={surprise ? next : () => setSurprise(true)}>
          {surprise ? 'К вопросу' : 'Дальше'}
        </WorldNext>
      )}
    </>
  );
}

const pipeDirection = (from: number, to: number) => {
  if (to === from + 1) return 'right';
  if (to === from - 1) return 'left';
  if (to === from + WATER_COLUMNS) return 'down';
  if (to === from - WATER_COLUMNS) return 'up';
  return undefined;
};

function WaterWorkshop({ phrases, next }: WorkshopProps) {
  const [mapIndex, setMapIndex] = useState(0);
  const [length, setLength] = useState(1);
  const [leaking, setLeaking] = useState(false);
  const map = WATER_MAPS[mapIndex]!;
  const route = map.route.slice(0, length);
  const complete = length === map.route.length;
  const instruction = leaking ? WATER_REPAIR : complete ? map.success : map.prompt;

  useEffect(() => {
    void ask(instruction);
  }, [instruction]);

  function connect(index: number, button: HTMLButtonElement) {
    if (complete || route.includes(index)) return;
    if (index !== map.route[length]) {
      void retry(phrases);
      return;
    }
    if (map.cells[index] === 'leak' && !leaking) {
      setLeaking(true);
      return;
    }
    setLeaking(false);
    setLength(length + 1);
    nice(button);
  }

  return (
    <>
      <h3 className="world-note-title">{leaking ? 'Почини трубу' : 'Проведи воду к дому'}</h3>
      <div className="world-water-board" role="group" aria-label="Карта водопровода">
        {map.cells.map((cell, index) => {
          const { label, picture } = WATER_CELLS[cell];
          const position = route.indexOf(index);
          const repairHere = leaking && index === map.route[length];
          const tip = !complete && !leaking && position === length - 1;
          const incoming = position > 0 ? pipeDirection(index, route[position - 1]!) : undefined;
          const outgoing =
            position >= 0 && position < length - 1
              ? pipeDirection(index, route[position + 1]!)
              : undefined;
          const tilePicture = repairHere ? '🔧' : picture;
          return (
            <button
              key={index}
              type="button"
              className="world-water-cell"
              data-testid={'world-water-cell-' + index}
              data-cell={cell}
              data-wet={position >= 0 || undefined}
              data-tip={tip || undefined}
              data-repair={repairHere || undefined}
              aria-label={
                repairHere ? 'Починить трубу' : (position >= 0 ? 'Соединено: ' : '') + label
              }
              disabled={position >= 0 || complete}
              onClick={(event) => connect(index, event.currentTarget)}
            >
              {incoming && (
                <span className="world-pipe" data-direction={incoming} aria-hidden="true" />
              )}
              {outgoing && (
                <span className="world-pipe" data-direction={outgoing} aria-hidden="true" />
              )}
              {tilePicture && <WorldPicture picture={tilePicture} />}
              {tip && (
                <span className="world-water-drop" aria-hidden="true">
                  💧
                </span>
              )}
            </button>
          );
        })}
      </div>
      {complete && (
        <WorldNext
          onClick={() => {
            if (mapIndex === WATER_MAPS.length - 1) next();
            else {
              setMapIndex(mapIndex + 1);
              setLength(1);
            }
          }}
        >
          {mapIndex === WATER_MAPS.length - 1 ? 'К вопросу' : 'Другой дом'}
        </WorldNext>
      )}
    </>
  );
}

function DetectiveWorkshop({ phrases, next }: WorkshopProps) {
  const [opened, setOpened] = useState<number[]>([]);
  const [stage, setStage] = useState(-1);

  useEffect(() => {
    if (stage < 0) void ask(DETECTIVE_READ);
  }, [stage]);

  if (stage >= 0) {
    return (
      <DetectiveResponse
        key={stage}
        task={DETECTIVE_TASKS[stage]!}
        phrases={phrases}
        last={stage === DETECTIVE_TASKS.length - 1}
        next={stage === DETECTIVE_TASKS.length - 1 ? next : () => setStage(stage + 1)}
      />
    );
  }

  return (
    <>
      <h3 className="world-note-title">Открой подсказки</h3>
      <div className="world-clues">
        {DETECTIVE_CARDS.map(({ label, picture, speech }, i) => (
          <button
            key={label}
            className="world-clue"
            type="button"
            aria-label={label}
            aria-pressed={opened.includes(i)}
            onClick={() => {
              if (!opened.includes(i)) setOpened([...opened, i]);
              void say(speech);
            }}
          >
            <WorldPicture picture={picture} />
            <Icon name={opened.includes(i) ? 'check' : 'ear'} size={22} />
          </button>
        ))}
      </div>
      {opened.length === DETECTIVE_CARDS.length && (
        <WorldNext onClick={() => setStage(0)}>Сообщить семье</WorldNext>
      )}
    </>
  );
}

function DetectiveResponse({
  task,
  phrases,
  next,
  last,
}: WorkshopProps & { task: (typeof DETECTIVE_TASKS)[number]; last: boolean }) {
  const [options] = useState(() => shuffled<{ label: string; picture: string }>(task.options));
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const instruction = solved ? task.success : task.prompt;

  useEffect(() => {
    void ask(instruction);
  }, [instruction]);

  return (
    <>
      <h3 className="world-note-title">Что сообщить семье?</h3>
      <div className="world-detective-scene">
        <WorldPicture picture={task.scene} />
      </div>
      {solved ? (
        <>
          <div className="world-result" role="status">
            <Icon name="check" /> Верно!
            <WorldPicture picture={task.options[0].picture} />
          </div>
          <WorldNext onClick={next}>{last ? 'К вопросу' : 'А завтра?'}</WorldNext>
        </>
      ) : (
        <div className="world-options">
          {options.map((option) => (
            <div key={option.label} className="world-option-tile">
              <button
                type="button"
                className="world-pick"
                aria-label={option.label}
                disabled={wrong.includes(option.label)}
                onClick={(event) => {
                  if (option === task.options[0]) {
                    nice(event.currentTarget);
                    setSolved(true);
                  } else {
                    void retry(phrases);
                    setWrong([...wrong, option.label]);
                  }
                }}
              >
                <WorldPicture picture={option.picture} />
                {wrong.includes(option.label) && (
                  <span className="world-mark">
                    <Icon name="close" size={15} />
                  </span>
                )}
              </button>
              <button
                className="world-option-ear"
                type="button"
                aria-label={'Послушать вариант: ' + option.label}
                onClick={() => void say(option.label)}
              >
                <Icon name="ear" size={21} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
