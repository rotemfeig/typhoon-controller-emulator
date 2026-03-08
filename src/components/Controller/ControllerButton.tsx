import { ReactNode } from 'react';
import useButtonHandlers from '../../hooks/useButtonHandlers';

interface ControllerButtonProps {
  name: string;
  label: string;
  className: string;
  classPrefix: string;
  isActive: boolean;
  onButtonDown: (name: string) => void;
  onButtonUp: (name: string) => void;
  disabled: boolean;
  children?: ReactNode;
}

export default function ControllerButton({ name, label, className, classPrefix, isActive, onButtonDown, onButtonUp, disabled, children }: ControllerButtonProps) {
  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, disabled);

  return (
    <button
      className={`${classPrefix} ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    >
      {children}
    </button>
  );
}
