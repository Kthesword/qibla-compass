import * as Location from 'expo-location';

// Guards against using a name that type-checks but is undefined at runtime,
// which silently broke the fresh GPS fix.
test('the accuracy setting used for the GPS fix exists at runtime', () => {
  expect(Location.Accuracy.Balanced).toBeDefined();
});
