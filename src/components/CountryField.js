import React, { useState } from 'react';
import { View, Modal, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { Button, Label, line } from '../training/ui';
import { Field } from '../nutrition/ui';
import { COUNTRIES, countryCode, matchesCountry, countryName } from '../utils/region';
import Kip from './Kip';
export default function CountryField({ value, onChange }) {
  const { theme: t } = useTheme();
  const [visible, open] = useState(false),
    [query, search] = useState('');
  return (
    <View style={{ gap: 6 }}>
      <Label bold size={13}>
        Country or region
      </Label>
      <Button
        icon="earth-outline"
        onPress={() => {
          search('');
          open(true);
        }}
      >
        {countryName(value) || 'Choose your country'}
      </Button>
      <Modal visible={visible} onRequestClose={() => open(false)} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: t.background }}>
          <View
            style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', gap: 14, padding: 18 }}
          >
            <View style={line}>
              <View style={{ flex: 1, gap: 6 }}>
                <Label bold size={24}>
                  Where do you live?
                </Label>
                <Label muted>
                  We use this to suggest local foods and serving units. You can change it later.
                </Label>
              </View>
              <Kip pose={15} size={92} />
            </View>
            <Field placeholder="Find country" value={query} onChange={search} />
            <FlatList
              data={COUNTRIES.filter((c) => matchesCountry(c, query))}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item) => item}
              ListEmptyComponent={<Label muted>Try another spelling or a two-letter code.</Label>}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item === value }}
                  onPress={() => {
                    onChange(item);
                    open(false);
                  }}
                  style={{
                    ...line,
                    paddingVertical: 16,
                    borderBottomColor: t.border,
                    borderBottomWidth: 1,
                  }}
                >
                  <Label size={12} bold color={t.primary} style={{ width: 27 }}>
                    {countryCode(item)}
                  </Label>
                  <Label bold size={16} style={{ flex: 1 }}>
                    {item}
                  </Label>
                  {item === value && (
                    <Label bold color={t.primary}>
                      ✓
                    </Label>
                  )}
                </Pressable>
              )}
            />
            <Button onPress={() => open(false)}>Cancel</Button>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
