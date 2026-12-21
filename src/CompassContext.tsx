import { createContext, useContext, type ReactNode } from 'react';
import { useCompass, type CompassState } from './useCompass';

const CompassContext = createContext<CompassState | null>(null);

/** Shares one set of sensor subscriptions between all screens. */
export function CompassProvider({ children }: { children: ReactNode }) {
  return <CompassContext.Provider value={useCompass()}>{children}</CompassContext.Provider>;
}

export function useCompassState(): CompassState {
  const state = useContext(CompassContext);
  if (!state) throw new Error('useCompassState must be used inside CompassProvider');
  return state;
}
