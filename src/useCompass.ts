import * as Location from 'expo-location';
import { DeviceMotion, Magnetometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { headingFromRotation } from './attitude';
import { HeadingSmoother } from './heading';
import { isDisturbed, magneticFieldAt, type MagneticField } from './magnetic';
import { isFresh, loadPosition, newest, savePosition, type Position } from './position';
import { angleDifference, normalizeDegrees } from './qibla';

export type PermissionState = 'pending' | 'granted' | 'denied';

export type CompassState = {
  permission: PermissionState;
  /** Smoothed heading in degrees, or null before the first reading. */
  heading: number | null;
  /** True when `heading` is relative to true north (location known). */
  isTrueNorth: boolean;
  /** OS calibration level: 3 high, 2 medium, 1 low, 0 none; null until reported. */
  accuracy: number | null;
  /** Metal or a magnet nearby is bending the compass (Android only). */
  disturbed: boolean;
  coords: { latitude: number; longitude: number } | null;
  /** True while using an older position because there is no new fix yet. */
  isOldLocation: boolean;
  error: string | null;
};

const INITIAL: CompassState = {
  permission: 'pending',
  heading: null,
  isTrueNorth: false,
  accuracy: null,
  disturbed: false,
  coords: null,
  isOldLocation: false,
  error: null,
};

const TICK_MS = 50;
/** Stop using GPS once the fix is this good; more precision doesn't change the bearing. */
const GOOD_FIX_METRES = 100;

type Removable = { remove: () => void };

/**
 * Live compass heading and position. Needs no network: the heading comes from
 * the phone's sensors, true north from a magnetic model bundled with the app,
 * and the position from GPS or the last saved fix.
 */
export function useCompass(): CompassState {
  const [state, setState] = useState<CompassState>(INITIAL);

  useEffect(() => {
    let stopped = false;
    const subs: Removable[] = [];
    const patch = (p: Partial<CompassState>) => {
      if (!stopped) setState((s) => ({ ...s, ...p }));
    };
    const keep = (sub: Removable) => {
      if (stopped) sub.remove();
      else subs.push(sub);
    };

    let position: Position | null = null;
    let field: MagneticField | null = null;
    let magnetic: number | null = null;
    let shown: number | null = null;

    // --- Position ---
    const updatePosition = (next: Position | null) => {
      const best = newest(position, next);
      if (!best || best === position) return;
      position = best;
      field = magneticFieldAt(best.latitude, best.longitude);
      shown = null; // the correction to true north changed
      patch({
        coords: { latitude: best.latitude, longitude: best.longitude },
        isOldLocation: !isFresh(best),
        error: null,
      });
    };

    let gps: Removable | null = null;
    let gpsRun = 0;
    const stopGps = () => {
      gpsRun++;
      gps?.remove();
      gps = null;
    };

    const locate = async () => {
      stopGps();
      const run = gpsRun;
      const superseded = () => stopped || run !== gpsRun;

      const last = await Location.getLastKnownPositionAsync().catch(() => null);
      const enabled = await Location.hasServicesEnabledAsync();
      if (superseded()) return;
      if (last) updatePosition(toPosition(last));
      patch({ error: enabled ? null : 'Turn on Location on your phone. Internet is not needed.' });
      if (!enabled) return;

      // High accuracy uses the GPS chip, which works without a network.
      // Keep listening, as a first fix with no network can take minutes.
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false },
        (fix) => {
          if (superseded()) return;
          const p = toPosition(fix);
          updatePosition(p);
          const metres = fix.coords.accuracy;
          if (isFresh(p) && metres != null && metres <= GOOD_FIX_METRES) {
            savePosition(p);
            stopGps();
          }
        },
      );
      if (superseded()) sub.remove();
      else gps = sub;
    };

    // --- Heading ---
    const startSensors = async () => {
      const android = Platform.OS === 'android';
      const fused = android && (await DeviceMotion.isAvailableAsync());
      if (stopped) return;
      if (fused) {
        // expo-location's Android heading skips changes under 2° and doesn't
        // use the gyroscope, so read the fused rotation sensor instead.
        DeviceMotion.setUpdateInterval(TICK_MS);
        keep(
          DeviceMotion.addListener(({ rotation }) => {
            // Missing until the first rotation reading arrives.
            if (rotation) magnetic = headingFromRotation(rotation.alpha, rotation.beta, rotation.gamma);
          }),
        );
      }
      if (android && (await Magnetometer.isAvailableAsync()) && !stopped) {
        let strength = 0;
        let disturbed = false;
        Magnetometer.setUpdateInterval(200);
        keep(
          Magnetometer.addListener(({ x, y, z }) => {
            const now = Math.hypot(x, y, z);
            strength = strength ? strength + 0.2 * (now - strength) : now;
            const next = field != null && isDisturbed(strength, field.strength, disturbed);
            if (next !== disturbed) {
              disturbed = next;
              patch({ disturbed });
            }
          }),
        );
      }
      let level: number | null = null;
      keep(
        await Location.watchHeadingAsync((h) => {
          if (!fused) magnetic = h.magHeading;
          if (h.accuracy !== level) {
            level = h.accuracy;
            patch({ accuracy: level });
          }
        }),
      );
    };

    // Smooth on a clock, not per reading: sensors go quiet when the phone is
    // still, which would otherwise leave the needle short of the real heading.
    const smoother = new HeadingSmoother(0.25);
    const timer = setInterval(() => {
      if (magnetic == null) return;
      const heading = normalizeDegrees(smoother.push(magnetic) + (field?.declination ?? 0));
      if (shown != null && Math.abs(angleDifference(shown, heading)) < 0.1) return;
      shown = heading;
      patch({ heading, isTrueNorth: field != null });
    }, TICK_MS);

    // --- Lifecycle ---
    let sensorsStarted = false;
    let starting = false;
    const start = async (askPermission: () => Promise<{ granted: boolean }>) => {
      if (starting) return;
      starting = true;
      try {
        const { granted } = await askPermission();
        patch({ permission: granted ? 'granted' : 'denied' });
        if (!granted || stopped) return;
        if (!sensorsStarted) {
          await startSensors();
          sensorsStarted = true;
        }
        if (!stopped) await locate();
      } catch (e) {
        patch({ error: e instanceof Error ? e.message : String(e) });
      } finally {
        starting = false;
      }
    };

    updatePosition(loadPosition());
    start(Location.requestForegroundPermissionsAsync);

    // Coming back to the app: the user may have travelled or changed settings.
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') start(Location.getForegroundPermissionsAsync);
      else if (next === 'background') stopGps();
    });

    return () => {
      stopped = true;
      clearInterval(timer);
      appState.remove();
      stopGps();
      subs.forEach((s) => s.remove());
    };
  }, []);

  return state;
}

function toPosition(l: Location.LocationObject): Position {
  return { latitude: l.coords.latitude, longitude: l.coords.longitude, timestamp: l.timestamp };
}
