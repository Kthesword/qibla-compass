import { router } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { searchCities, type City } from '../cities';
import { useCompassState } from '../CompassContext';
import { COLORS } from '../theme';

export default function ChooseCity() {
  const { city: chosen, coords, chooseCity, useGps: switchToGps } = useCompassState();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const results = useMemo(() => searchCities(deferred), [deferred]);

  const pick = (city: City) => {
    const { name, country, latitude, longitude } = city;
    chooseCity({ name, country, latitude, longitude });
    router.back();
  };
  const pickGps = () => {
    switchToGps();
    router.back();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 8 }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Your location</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.close}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search for a city or country"
        placeholderTextColor={COLORS.muted}
        accessibilityLabel="Search for a city or country"
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
        selectionColor={COLORS.gold}
        style={styles.input}
      />
      <FlatList
        data={results}
        keyExtractor={(c) => c.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        ListHeaderComponent={
          query.trim() ? undefined : (
            <>
              <Row title="Use GPS" detail="Most accurate. Works without internet." selected={!chosen && coords != null} onPress={pickGps} />
              {chosen && <Row title={chosen.name} detail={chosen.country} selected onPress={() => router.back()} />}
            </>
          )
        }
        renderItem={({ item }) => (
          <Row title={item.name} detail={item.country} onPress={() => pick(item)}
            selected={chosen?.latitude === item.latitude && chosen?.longitude === item.longitude} />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {query.trim()
              ? 'No city found. Try a larger city nearby: the Qibla barely changes over short distances.'
              : 'Or search over 18,000 places, including about 11,000 towns and villages in Ethiopia. The list is stored on your phone.'}
          </Text>
        }
        ListFooterComponent={<Text style={styles.credit}>City data: GeoNames, CC BY 4.0</Text>}
      />
    </KeyboardAvoidingView>
  );
}

function Row({ title, detail, selected, onPress }: { title: string; detail: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: COLORS.surface }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, selected && { color: COLORS.gold }]}>{title}</Text>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
      {selected && <Text style={styles.selected}>In use</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  close: { minHeight: 48, justifyContent: 'center' },
  closeText: { color: COLORS.gold, fontSize: 16, fontWeight: '600' },
  input: { minHeight: 50, marginHorizontal: 20, marginVertical: 10, paddingHorizontal: 16, borderRadius: 14, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line, color: COLORS.text, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 20, paddingVertical: 8 },
  rowTitle: { color: COLORS.text, fontSize: 17, fontWeight: '500' },
  rowDetail: { color: COLORS.muted, fontSize: 14, marginTop: 1 },
  selected: { color: COLORS.gold, fontSize: 14 },
  empty: { color: COLORS.muted, fontSize: 15, lineHeight: 22, padding: 20 },
  credit: { color: COLORS.muted, fontSize: 12, paddingHorizontal: 20, paddingTop: 16 },
});
