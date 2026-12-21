import { createContext, useContext, type ReactNode } from 'react';
import { useCompass, type CompassControls, type CompassState } from './useCompass';

/** Exported so screens can be shown with made-up readings. */
export const CompassContext = createContext<(CompassState & CompassControls) | null>(null);

/** Shares one set of sensor subscriptions between all screens. */
export function CompassProvider({ children }: { children: ReactNode }) {
  return <CompassContext.Provider value={useCompass()}>{children}</CompassContext.Provider>;
}

export function useCompassState(): CompassState & CompassControls {
  const state = useContext(CompassContext);
  if (!state) throw new Error('useCompassState must be used inside CompassProvider');
  return state;
}
