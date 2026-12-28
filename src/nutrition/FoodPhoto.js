import React, { useId } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Image as SvgImage, ClipPath, Polygon, G, Defs } from 'react-native-svg';
import { catalog } from './catalog';

function assetKey(item) {
  return item?.imageKey || catalog[item?.catalogId]?.imageKey;
}
export function hasFoodPhoto(item) {
  return Boolean(item?.photo || item?.imageUrl || assetKey(item));
}

export default function FoodPhoto({ item, style, ...props }) {
  const id = 'mask' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const key = assetKey(item);
  const uri = item?.photo || item?.imageUrl;
  const getAsset = key && require('./catalogAssets')[key];
  const source = uri ? { uri } : getAsset?.();
  if (!source) return null;
  const clip = !uri && item.barcode && require('./catalogMasks.json')[key];
  if (!clip) {
    return (
      <Image
        source={source}
        accessibilityLabel={item.photoSubject || item.name}
        resizeMode={item.barcode ? 'contain' : 'cover'}
        style={style}
        {...props}
      />
    );
  }
  const [points, transform, width, height] = clip;
  return (
    <View accessible accessibilityLabel={item.name} style={[styles.container, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <ClipPath id={id}>
            <Polygon points={points} />
          </ClipPath>
        </Defs>
        <G transform={transform}>
          <SvgImage href={source} width={width} height={height} clipPath={'url(#' + id + ')'} />
        </G>
      </Svg>
    </View>
  );
}
const styles = StyleSheet.create({ container: { overflow: 'hidden' } });
