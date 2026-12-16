import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { HeadingSmoother } from './heading';

export type PermissionState = 'pending' | 'granted' | 'denied';

export type CompassState = {
  permission: PermissionState;
  /** Smoothed heading in degrees, or null before the first reading. */
  heading: number | null;
  /** True when `heading` is relative to true north (location known). */
  isTrueNorth: boolean;
  /** OS calibration level: 3 high, 2 medium, 1 low, 0 none. */
  accuracy: number;
  coords: { latitude: number; longitude: number } | null;
  error: string | null;
};

const INITIAL: CompassState = {
  permission: 'pending',
  heading: null,
  isTrueNorth: false,
  accuracy: 0,
  coords: null,
  error: null,
};

/**
 * Live, smoothed compass heading from the OS sensor fusion
 * (CoreLocation on iOS, rotation-vector sensor on Android),
 * plus the user's position for true north and Qibla.
 */
export function useCompass(): CompassState {
  const [state, setState] = useState<CompassState>(INITIAL);
  const smoother = useRef(new HeadingSmoother(0.2));

  useEffect(() => {
    let cancelled = false;
    const subs: Location.LocationSubscription[] = [];
    const patch = (p: Partial<CompassState>) => {
      if (!cancelled) setState((s) => ({ ...s, ...p }));
    };

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          patch({ permission: 'denied' });
          return;
        }
        patch({ permission: 'granted' });

        let lastSource: 'true' | 'mag' | null = null;
        const headingSub = await Location.watchHeadingAsync((h) => {
          const useTrue = h.trueHeading >= 0;
          const source = useTrue ? 'true' : 'mag';
          // Switching magnetic -> true north jumps by the declination; restart the filter.
          if (source !== lastSource) smoother.current.reset();
          lastSource = source;
          const heading = smoother.current.push(useTrue ? h.trueHeading : h.magHeading);
          patch({ heading, isTrueNorth: useTrue, accuracy: h.accuracy });
        });
        if (cancelled) headingSub.remove();
        else subs.push(headingSub);

        // A cached fix gives an instant result; then refine with a fresh one.
        const last = await Location.getLastKnownPositionAsync();
        if (last) patch({ coords: pick(last) });
        const fresh = await Location.getCurrentPositionAsync({
          accuracy: Location.LocationAccuracy.Balanced,
        });
        patch({ coords: pick(fresh) });
      } catch (e) {
        patch({ error: e instanceof Error ? e.message : String(e) });
      }
    })();

    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, []);

  return state;
}

function pick(l: Location.LocationObject) {
  return { latitude: l.coords.latitude, longitude: l.coords.longitude };
}
