export interface ButtonHandlerProps {
  onButtonDown: (name: string) => void;
  onButtonUp: (name: string) => void;
  disabled: boolean;
}
