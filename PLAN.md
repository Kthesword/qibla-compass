# Qibla Compass: Build Plan

An accurate compass app with a Qibla direction feature, for **Android and iOS from one codebase**.

## 1. Tech stack (recommended)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Expo (React Native) + TypeScript** | One codebase for both platforms. Works from Windows: you can test on a real iPhone with Expo Go and build the iOS app in the cloud with EAS. No Mac needed. |
| Heading | Android: `expo-sensors` `DeviceMotion`; iOS: `expo-location` `watchHeadingAsync()` | Both are the OS's own sensor fusion (see section 2). |
| True north | `geomagnetism` (World Magnetic Model 2025, bundled) | Works in any country with no network. Valid until late 2029, then needs a package update. |
| Location | `expo-location` (GPS, cached last position) | Needed for both declination and the Qibla bearing. |
| Raw sensors | `expo-sensors` (Magnetometer) | Only to detect magnetic interference (see section 3). |
| UI | `react-native-svg` + `react-native-reanimated` | Smooth 60 fps dial rotation with no jitter. |
| Tests | Jest | Unit tests for the Qibla math against known city values. |

**Alternative:** Flutter (`flutter_compass` + `geolocator`) is just as accurate, but iOS builds need a Mac or a paid CI service. Expo suits a Windows setup better.

## 2. How accuracy is achieved

Phone compasses are only as good as the data they read. The plan doesn't compute heading from the raw magnetometer, which is noisy and wrong when the phone is tilted. Instead it uses what the operating system has already fused and calibrated:

- **iOS:** CoreLocation magnetic heading. Apple fuses the sensors and compensates for tilt.
- **Android:** the rotation-vector sensor (magnetometer, gyro and accelerometer fused). `expo-location` is not used for this: its Android heading has no gyroscope and skips changes under about 2°. It is only the fallback for phones without a gyroscope.
- **Both:** declination comes from the bundled World Magnetic Model at the current position.

Extra steps on top:

1. **True north, not magnetic north.** Declination can be 10° or more in some regions, so ignoring it is the most common source of Qibla errors.
2. **Smoothing without wrap bugs.** Low-pass filter on sin/cos of the angle, not on the raw degrees, so going from 359° to 0° doesn't make the needle spin.
3. **Calibration prompt.** When the OS reports low accuracy, show a "move your phone in a figure-8" overlay.
4. **Interference warning.** On Android, if the magnetic field strength is far from what the World Magnetic Model expects at this location, warn the user: "Move away from metal or electronics."
5. **Show accuracy honestly.** Display ±X° on screen. A good phone gives about ±3–5° when calibrated and away from metal.

## 3. Qibla calculation

The app computes the great-circle initial bearing from the user's position to the Kaaba (21.4225° N, 39.8262° E):

```
θ = atan2( sin(Δλ)·cos(φ2),  cos(φ1)·sin(φ2) − sin(φ1)·cos(φ2)·cos(Δλ) )
```

- Qibla needle angle on screen = `qiblaBearing − trueHeading`.
- Pure math: works **offline**, no API needed. GPS also works with no network; the last fix is saved on the phone for the next start.
- Unit tested against published values (for example Paris ≈ 119°, New York ≈ 58°, Jakarta ≈ 295°).
- Haptic feedback when the phone points within ±2° of Qibla.

## 4. App screens (kept minimal)

1. **Compass:** dial with N/E/S/W, degree readout, Qibla marker on the dial, accuracy badge.
2. **Qibla:** a large arrow toward Mecca, distance to Mecca in km, "aligned" state with vibration.
3. **Contact us:** a form that reaches the developer through a small server ([`server/`](server/README.md)). An unsent message stays on the phone.
4. **Your location:** GPS, or a city from a bundled list of over 18,000 places, including about 11,000 Ethiopian towns and villages (GeoNames, CC BY 4.0), when GPS isn't available.

Every screen also has a state for: location refused, off, unavailable or still searching, a phone with no compass sensor (the dial shows the Qibla from north), poor calibration, and nearby metal.

**Languages:** English and Arabic (right to left). The app follows the phone's language until the user switches with the button at the top. Texts are in `src/strings.ts`; the app name and the iPhone permission text are in `locales/`.

**Icon and splash:** drawn by `scripts/build-icons.py`.

## 5. Milestones (small steps to save AI credits)

| # | Milestone | Done when |
|---|---|---|
| 1 | Expo project scaffold + Qibla math + unit tests | `npm test` passes |
| 2 | Live true heading + basic dial | Dial matches a real compass on your phone (Expo Go) |
| 3 | Qibla screen + haptics + distance | Arrow points to Qibla in a known location |
| 4 | Smoothing, calibration prompt, interference warning | Needle steady, warnings appear near metal |
| 5 | Polish: icon, splash, dark mode, Arabic/English | Looks finished |
| 6 | EAS builds (APK/AAB + iOS) | Installable builds for both stores |

**Builds** (need a free Expo account; run `npx eas-cli@latest login` once):

- Android file to install directly: `npx eas-cli@latest build -p android --profile preview`
- Google Play: `npx eas-cli@latest build -p android --profile production`
- iPhone (needs a paid Apple Developer account): `npx eas-cli@latest build -p ios --profile production`

**How we keep cost low:** small focused files, one tiny server on Cloudflare's free plan, no paid APIs, few dependencies. You test each milestone on your phone and report back, and I only change what's needed.

## 6. What you need

- Node.js LTS on Windows
- The **Expo Go** app on your phone
- A free Expo account (for cloud builds)
- Later, to publish: Google Play ($25 one-time) and Apple Developer ($99/year)
