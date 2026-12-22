import * as Location from 'expo-location';
import { Accelerometer, DeviceMotion, Magnetometer } from 'expo-sensors';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { headingFromRotation, headingFromVectors } from './attitude';
import { loadCity, saveCity, type City } from './cities';
import { HeadingSmoother } from './heading';
import { isDisturbed, magneticFieldAt, type MagneticField } from './magnetic';
import { isFresh, loadPosition, newest, savePosition, type Position } from './position';
import { angleDifference, normalizeDegrees } from './qibla';

export type PermissionState = 'pending' | 'granted' | 'denied';

export type CompassState = {
  permission: PermissionState;
  /** Smoothed heading in degrees, or null before the first reading. */
  heading: number | null;
  /** Why there is no heading: no compass in this phone, or (iPhone) no permission. */
  headingProblem: 'noSensor' | 'needsPermission' | null;
  /** True when `heading` is relative to true north (location known). */
  isTrueNorth: boolean;
  /** OS calibration level: 3 high, 2 medium, 1 low, 0 none; null until reported. */
  accuracy: number | null;
  /** Metal or a magnet nearby is bending the compass (Android only). */
  disturbed: boolean;
  coords: { latitude: number; longitude: number } | null;
  /** The city the user picked instead of GPS, if any. */
  city: City | null;
  /** True while using an older GPS position because there is no new fix yet. */
  isOldLocation: boolean;
  /** Why GPS can't give a position. */
  locationProblem: 'off' | 'unavailable' | null;
};

export type CompassControls = {
  /** Uses this city instead of GPS, until `useGps` is called. */
  chooseCity: (city: City) => void;
  useGps: () => void;
};

const INITIAL: CompassState = {
  permission: 'pending',
  heading: null,
  headingProblem: null,
  isTrueNorth: false,
  accuracy: null,
  disturbed: false,
  coords: null,
  city: null,
  isOldLocation: false,
  locationProblem: null,
};

const TICK_MS = 50;
/** Stop using GPS once the fix is this good; more precision doesn't change the bearing. */
const GOOD_FIX_METRES = 100;

type Removable = { remove: () => void };

/**
 * Live compass heading and position. Needs no network: the heading comes from
 * the phone's sensors, true north from a magnetic model bundled with the app,
 * and the position from GPS, the last saved fix or a city from a bundled list.
 */
export function useCompass(): CompassState & CompassControls {
  const [state, setState] = useState<CompassState>(INITIAL);
  const controls = useRef<CompassControls | null>(null);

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
    let city: City | null = null;
    let field: MagneticField | null = null;
    let magnetic: number | null = null;
    let shown: number | null = null;

    // --- Position ---
    /** Shows the place in use: the chosen city, else the best GPS position. */
    const showPlace = () => {
      const place = city ?? position;
      field = place && magneticFieldAt(place.latitude, place.longitude);
      shown = null; // the correction to true north changed
      patch({
        city,
        coords: place && { latitude: place.latitude, longitude: place.longitude },
        isOldLocation: !city && position != null && !isFresh(position),
      });
    };

    const updatePosition = (next: Position | null) => {
      const best = newest(position, next);
      if (!best || best === position) return;
      position = best;
      if (!city) showPlace();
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
      if (city) return;
      const run = gpsRun;
      const superseded = () => stopped || run !== gpsRun;
      try {
        const last = await Location.getLastKnownPositionAsync().catch(() => null);
        const enabled = await Location.hasServicesEnabledAsync();
        if (superseded()) return;
        if (last) updatePosition(toPosition(last));
        patch({ locationProblem: enabled ? null : 'off' });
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
      } catch {
        // For example an Android phone without Google Play services.
        if (!superseded()) patch({ locationProblem: 'unavailable' });
      }
    };

    // --- Heading ---
    /** Reads Android's sensors directly; they need no permission. */
    const startAndroidSensors = async () => {
      const [fused, compass, gravity] = await Promise.all([
        DeviceMotion.isAvailableAsync(),
        Magnetometer.isAvailableAsync(),
        Accelerometer.isAvailableAsync(),
      ]);
      if (stopped) return;
      // The fused sensor can exist without a compass, but then has no real north.
      if (!compass || !(fused || gravity)) {
        patch({ headingProblem: 'noSensor' });
        return;
      }
      // expo-location's Android heading skips changes under 2° and doesn't
      // use the gyroscope, so work it out from the sensors instead.
      let up: { x: number; y: number; z: number } | null = null;
      if (fused) {
        DeviceMotion.setUpdateInterval(TICK_MS);
        keep(
          DeviceMotion.addListener(({ rotation }) => {
            // Missing until the first rotation reading arrives.
            if (rotation) magnetic = headingFromRotation(rotation.alpha, rotation.beta, rotation.gamma);
          }),
        );
      } else {
        Accelerometer.setUpdateInterval(TICK_MS);
        keep(Accelerometer.addListener((reading) => (up = reading)));
      }

      let strength = 0;
      let disturbed = false;
      Magnetometer.setUpdateInterval(fused ? 200 : TICK_MS);
      const blend = fused ? 0.2 : 0.05; // about one second either way
      keep(
        Magnetometer.addListener((reading) => {
          if (up) magnetic = headingFromVectors(up, reading) ?? magnetic;
          const now = Math.hypot(reading.x, reading.y, reading.z);
          strength = strength ? strength + blend * (now - strength) : now;
          const next = field != null && isDisturbed(strength, field.strength, disturbed);
          if (next !== disturbed) {
            disturbed = next;
            patch({ disturbed });
          }
        }),
      );
    };

    /** The OS heading: the source on iPhone, and the calibration level on both. */
    let watching = false;
    const watchOsHeading = async () => {
      if (watching) return;
      watching = true;
      const ios = Platform.OS === 'ios';
      const failed = () => {
        if (ios && magnetic == null) patch({ headingProblem: 'noSensor' });
      };
      let level: number | null = null;
      try {
        keep(
          await Location.watchHeadingAsync((h) => {
            if (ios) magnetic = h.magHeading;
            if (h.accuracy !== level) {
              level = h.accuracy;
              patch({ accuracy: level });
            }
          }, failed),
        );
      } catch {
        failed();
      }
    };

    // Smooth on a clock, not per reading: sensors go quiet when the phone is
    // still, which would otherwise leave the needle short of the real heading.
    const smoother = new HeadingSmoother(0.25);
    const timer = setInterval(() => {
      if (magnetic == null) return;
      const heading = normalizeDegrees(smoother.push(magnetic) + (field?.declination ?? 0));
      if (shown != null && Math.abs(angleDifference(shown, heading)) < 0.1) return;
      shown = heading;
      patch({ heading, headingProblem: null, isTrueNorth: field != null });
    }, TICK_MS);

    // --- Lifecycle ---
    let starting = false;
    let again: (() => Promise<{ granted: boolean }>) | null = null;
    const start = async (askPermission: () => Promise<{ granted: boolean }>) => {
      if (starting) {
        again = askPermission;
        return;
      }
      starting = true;
      try {
        const granted = await askPermission().then((r) => r.granted, () => false);
        patch({ permission: granted ? 'granted' : 'denied' });
        if (stopped) return;
        if (granted) {
          patch(Platform.OS === 'ios' && magnetic == null ? { headingProblem: null } : {});
          await watchOsHeading();
          await locate();
        } else if (Platform.OS === 'ios' && magnetic == null) {
          patch({ headingProblem: 'needsPermission' });
        }
      } finally {
        starting = false;
        const next = again;
        again = null;
        if (next && !stopped) start(next);
      }
    };

    position = loadPosition();
    city = loadCity();
    showPlace();
    if (Platform.OS === 'android') {
      startAndroidSensors().catch(() => patch({ headingProblem: 'noSensor' }));
    }
    start(Location.requestForegroundPermissionsAsync);

    // Coming back to the app: the user may have travelled or changed settings.
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') start(Location.getForegroundPermissionsAsync);
      else if (next === 'background') stopGps();
    });

    controls.current = {
      chooseCity(next) {
        stopGps();
        city = next;
        saveCity(next);
        showPlace();
      },
      useGps() {
        city = null;
        saveCity(null);
        showPlace();
        start(Location.requestForegroundPermissionsAsync);
      },
    };

    return () => {
      stopped = true;
      controls.current = null;
      clearInterval(timer);
      appState.remove();
      stopGps();
      subs.forEach((s) => s.remove());
    };
  }, []);

  const chooseCity = useCallback((city: City) => controls.current?.chooseCity(city), []);
  const useGps = useCallback(() => controls.current?.useGps(), []);
  return { ...state, chooseCity, useGps };
}

function toPosition(l: Location.LocationObject): Position {
  return { latitude: l.coords.latitude, longitude: l.coords.longitude, timestamp: l.timestamp };
}
