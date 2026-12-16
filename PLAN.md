# Qibla Compass: Build Plan

An accurate compass app with a Qibla direction feature, for **Android and iOS from one codebase**.

## 1. Tech stack (recommended)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Expo (React Native) + TypeScript** | One codebase for both platforms. Works from Windows: you can test on a real iPhone with Expo Go and build the iOS app in the cloud with EAS. No Mac needed. |
| Heading | `expo-location` → `watchHeadingAsync()` | Gives **true heading** (corrected for magnetic declination) plus an accuracy level, straight from the OS sensor fusion (see section 2). |
| Location | `expo-location` (GPS, cached last position) | Needed for both declination and the Qibla bearing. |
| Raw sensors | `expo-sensors` (Magnetometer) | Only to detect magnetic interference (see section 3). |
| UI | `react-native-svg` + `react-native-reanimated` | Smooth 60 fps dial rotation with no jitter. |
| Tests | Jest | Unit tests for the Qibla math against known city values. |

**Alternative:** Flutter (`flutter_compass` + `geolocator`) is just as accurate, but iOS builds need a Mac or a paid CI service. Expo suits a Windows setup better.

## 2. How accuracy is achieved

Phone compasses are only as good as the data they read. The plan doesn't compute heading from the raw magnetometer, which is noisy and wrong when the phone is tilted. Instead it uses what the operating system has already fused and calibrated:

- **iOS:** CoreLocation `trueHeading`. Apple fuses magnetometer, gyroscope and accelerometer, compensates for tilt and applies declination.
- **Android:** the rotation-vector sensor (magnetometer, gyro and accelerometer fused) plus `GeomagneticField` declination.

Extra steps on top:

1. **True north, not magnetic north.** Declination can be 10° or more in some regions, so ignoring it is the most common source of Qibla errors.
2. **Smoothing without wrap bugs.** Low-pass filter on sin/cos of the angle, not on the raw degrees, so going from 359° to 0° doesn't make the needle spin.
3. **Calibration prompt.** When the OS reports low accuracy, show a "move your phone in a figure-8" overlay.
4. **Interference warning.** If the magnetic field strength is outside the normal Earth range (about 25–65 µT), warn the user: "Move away from metal or electronics."
5. **Show accuracy honestly.** Display ±X° on screen. A good phone gives about ±3–5° when calibrated and away from metal.

## 3. Qibla calculation

The app computes the great-circle initial bearing from the user's position to the Kaaba (21.4225° N, 39.8262° E):

```
θ = atan2( sin(Δλ)·cos(φ2),  cos(φ1)·sin(φ2) − sin(φ1)·cos(φ2)·cos(Δλ) )
```

- Qibla needle angle on screen = `qiblaBearing − trueHeading`.
- Pure math: works **offline**, no API needed.
- Unit tested against published values (for example Paris ≈ 119°, New York ≈ 58°, Jakarta ≈ 295°).
- Haptic feedback when the phone points within ±2° of Qibla.

## 4. App screens (kept minimal)

1. **Compass:** dial with N/E/S/W, degree readout, Qibla marker on the dial, accuracy badge.
2. **Qibla:** a large arrow toward Mecca, distance to Mecca in km, "aligned" state with vibration.
3. **Permissions and calibration overlays:** location permission explainer, figure-8 calibration animation.

## 5. Milestones (small steps to save AI credits)

| # | Milestone | Done when |
|---|---|---|
| 1 | Expo project scaffold + Qibla math + unit tests | `npm test` passes |
| 2 | Live true heading + basic dial | Dial matches a real compass on your phone (Expo Go) |
| 3 | Qibla screen + haptics + distance | Arrow points to Qibla in a known location |
| 4 | Smoothing, calibration prompt, interference warning | Needle steady, warnings appear near metal |
| 5 | Polish: icon, splash, dark mode, Arabic/English | Looks finished |
| 6 | EAS builds (APK/AAB + iOS) | Installable builds for both stores |

**How we keep cost low:** small focused files, no backend, no paid APIs, few dependencies. You test each milestone on your phone and report back, and I only change what's needed.

## 6. What you need

- Node.js LTS on Windows
- The **Expo Go** app on your phone
- A free Expo account (for cloud builds)
- Later, to publish: Google Play ($25 one-time) and Apple Developer ($99/year)
