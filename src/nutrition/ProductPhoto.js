import React, { useState, useEffect } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { resolvePhoto, trusted } from './retailPhoto';
export default function ProductPhoto(props) {
  const { item } = props;
  if (item.photoStatus === 'sample-only') return null;
  // A recycled search result must never display the previous pack while loading.
  return <Photo key={JSON.stringify([item.marketId, item.url, item.name, item.image])} {...props} />;
}
function Photo({ item, size = 86, style }) {
  const { theme: t } = useTheme();
  const [src, set] = useState(item.image);
  const [failed, fail] = useState(false);
  const [retry, again] = useState(false);
  const key = 'mfit:retail:' + (item.marketId || item.url) + '|' + item.name;
  useEffect(() => {
    let current = true;
    if ((src && !failed) || retry) return;
    (async () => {
      try {
        const cached = JSON.parse((await AsyncStorage.getItem(key)) || 'null');
        if (!current) return;
        if (!failed && cached?.expires > Date.now() && trusted(item, cached.url)) {
          set(cached.url);
          return;
        }
        const url = await resolvePhoto(item, fetch, src);
        if (!current) return;
        if (url && url !== src) {
          again(true);
          set(url);
          fail(false);
        } else if (item.image && !retry) {
          again(true);
          set(item.image);
          fail(false);
        } else {
          again(true);
          fail(true);
        }
      } catch {
        if (current) {
          again(true);
          fail(true);
        }
      }
    })();
    return () => {
      current = false;
    };
  }, [failed, src, retry, key]);
  // A withheld source URL is only an origin constraint, never a display fallback.
  if (item.sourceImage && !item.image && (!src || failed)) return null;
  return (
    <View
      style={[
        {
          ...(style ? {} : { height: size, width: size }),
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          backgroundColor: src && !failed ? '#fff' : t.surfaceLight,
          borderRadius: size > 120 ? 32 : 21,
        },
        style,
      ]}
    >
      {src && !failed ? (
        <Image
          source={{ uri: src, cache: retry ? 'reload' : 'default' }}
          accessibilityLabel={item.name}
          resizeMode="contain"
          style={{ height: '96%', width: '96%' }}
          onLoad={() => {
            if (src !== item.image)
              AsyncStorage.setItem(
                key,
                JSON.stringify({ expires: Date.now() + 7 * 86400000, url: src }),
              ).catch(() => {});
          }}
          onError={() => fail(true)}
        />
      ) : failed ? (
        <Ionicons size={25} color={t.textSecondary} name="image-outline" />
      ) : (
        <ActivityIndicator color={t.primary} />
      )}
    </View>
  );
}
