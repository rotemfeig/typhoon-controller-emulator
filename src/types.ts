export interface ButtonPosition {
  top: number;
  left: number;
  size?: number;
  width?: number;
  height?: number;
  rotate: number;
}

export type PositionConfig = Record<string, ButtonPosition>;

export interface SnapGuide {
  type: 'vertical' | 'horizontal';
  pos: number;
}

export interface SnapResult {
  snappedTop: number;
  snappedLeft: number;
  guides: SnapGuide[];
}

export interface ControllerProps {
  activeButtons: Set<string>;
  onButtonDown: (name: string) => void;
  onButtonUp: (name: string) => void;
  configMode: boolean;
}

export interface Keybind {
  key: string;
  mode: 'press' | 'release';
}

export type KeybindMap = Record<string, Keybind>;

export interface ControllerLayout {
  x: number;
  y: number;
  scale: number;
}

export type LayoutConfig = Record<string, ControllerLayout>;

export interface VisibilityConfig {
  pop: boolean;
  left: boolean;
  right: boolean;
}
