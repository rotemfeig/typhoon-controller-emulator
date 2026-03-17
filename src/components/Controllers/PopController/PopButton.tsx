import { ReactNode } from 'react';
import useButtonHandlers from '../../../hooks/useButtonHandlers';
import { ButtonHandlerProps } from './types';

interface PopButtonProps extends ButtonHandlerProps {
  name: string;
  label: string;
  className: string;
  isActive: boolean;
  children?: ReactNode;
}

export default function PopButton({ name, label, className, isActive, onButtonDown, onButtonUp, disabled, children }: PopButtonProps) {
  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, disabled);

  return (
    <button
      className={`pctrl-btn ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    >
      {children}
    </button>
  );
}
