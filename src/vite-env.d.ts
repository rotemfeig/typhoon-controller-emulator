/// <reference types="vite/client" />

interface ElectronAPI {
  isElectron: boolean;
  minimize: () => void;
  close: () => void;
  setFocusable: (focusable: boolean) => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
