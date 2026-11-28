import { useEffect, useState } from 'react';
import { Icon } from '../ui/icons';
import { ask, say } from './common';
import {
  PREDICTION_CHANGED,
  PREDICTION_CONFIRMED,
  WORLD_EXPERIMENTS,
  type WorldExperiment as ExperimentKind,
} from './worldExperimentData';
import { WorldNext } from './WorldVisual';
import './world-experiment.css';

export function WorldExperiment({
  activity,
  next,
}: {
  activity: ExperimentKind;
  next: () => void;
}) {
  const experiment = WORLD_EXPERIMENTS[activity];
  const [prediction, setPrediction] = useState<number | null>(null);
  const [observations, setObservations] = useState<number[]>([]);
  const [comparing, setComparing] = useState(false);
  const predicting = prediction === null;
  const ready = observations.length === experiment.trials.length;
  const confirmed = prediction === experiment.resultIndex;

  useEffect(() => {
    if (comparing) {
      void ask(confirmed ? PREDICTION_CONFIRMED : PREDICTION_CHANGED, experiment.summary);
    } else {
      void ask(predicting ? experiment.prompt : experiment.test);
    }
  }, [comparing, predicting, confirmed, experiment]);

  return (
    <>
      <h3 className="world-note-title">
        {predicting ? 'Угадай, что случится' : comparing ? 'Сравни результаты' : 'Проверь догадку'}
      </h3>
      <div className="world-experiment-trials" role="group" aria-label="Опыт">
        {experiment.trials.map(({ label, observation }, index) => {
          const observed = observations.includes(index);
          const predicted = index === prediction;
          const description =
            [predicted ? 'Твоя догадка.' : '', observed ? observation : '']
              .filter(Boolean)
              .join(' ') || undefined;
          const action = predicting ? 'Догадка' : observed ? 'Послушать результат' : 'Проверить';
          return (
            <button
              key={label}
              type="button"
              className="world-experiment-trial"
              data-observed={observed || undefined}
              aria-label={action + ': ' + label}
              aria-description={description}
              onClick={() => {
                if (predicting) {
                  setPrediction(index);
                  return;
                }
                if (!observed) setObservations([...observations, index]);
                void say(observation);
              }}
            >
              <span
                className="world-experiment-scene"
                data-experiment={activity}
                data-first={index === 0 || undefined}
                aria-hidden="true"
              >
                {activity === 'drops' ? (
                  <>
                    <span className="world-experiment-sample" />
                    <span className="world-experiment-drop" />
                  </>
                ) : (
                  <>
                    <span className="world-experiment-sun" />
                    <span className="world-experiment-shadow" />
                    <span className="world-experiment-post" />
                  </>
                )}
              </span>
              <span className="world-experiment-icons" aria-hidden="true">
                {predicted && <Icon name="bulb" size={21} />}
                <Icon name={observed ? 'ear' : predicting ? 'search' : 'play'} size={21} />
              </span>
            </button>
          );
        })}
      </div>
      {comparing ? (
        <>
          <div className="world-experiment-result" role="status">
            <Icon name="search" size={22} />
            {confirmed ? 'Догадка совпала' : 'Опыт показал другой ответ'}
          </div>
          <WorldNext onClick={next}>К вопросу</WorldNext>
        </>
      ) : (
        ready && <WorldNext onClick={() => setComparing(true)}>Сравнить</WorldNext>
      )}
    </>
  );
}
