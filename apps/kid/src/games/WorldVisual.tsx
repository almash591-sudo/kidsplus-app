import { Fragment } from 'react';
import { Icon } from '../ui/icons';

export function WorldPicture({ picture }: { picture: string }) {
  const coins = /^(\d+) 🪙$/u.exec(picture);
  const count = coins ? Number(coins[1]) : 0;
  if (count > 0 && count <= 10) {
    return (
      <span
        className="world-picture world-coin-picture"
        data-testid="world-picture"
        aria-hidden="true"
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="world-coin" />
        ))}
      </span>
    );
  }
  return (
    <span
      className="world-picture"
      data-testid="world-picture"
      data-wide={picture.length > 7 || undefined}
      aria-hidden="true"
    >
      {picture.includes('🪙')
        ? picture.split('🪙').map((part, index) => (
            <Fragment key={index}>
              {index > 0 && <span className="world-coin world-coin-inline" />}
              {part}
            </Fragment>
          ))
        : picture}
    </span>
  );
}

export function WorldNext({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button type="button" className="world-next" onClick={onClick}>
      {children}
      <Icon name="next" size={24} />
    </button>
  );
}
