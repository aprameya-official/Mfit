import React from 'react';
import { Image } from 'react-native';
import ProductPhoto from './ProductPhoto';
import matches from './marketMatches.json';
import commerce from './commercePhotos.json';
import { listingPhoto } from './listingPhoto';
import { barcodeKey } from './dedupe';
const photos = new Map(
  Object.entries(matches).map(([code, value]) => ['IN:' + barcodeKey(code), value]),
);

// Device captures belong to the user. Catalog photos must come from the exact commerce listing.
const personal = (item) => /^(data:image\/|blob:|file:|content:|ph:)/i.test(item?.photo || '');
export function commercePhoto(item) {
  const id = (item?.market || 'IN') + ':' + barcodeKey(item?.barcode);
  return listingPhoto(item) || photos.get(id) || commerce[id];
}
export function hasFoodPhoto(item) {
  return personal(item) || !!commercePhoto(item);
}
export default function FoodPhoto({ item, style, ...props }) {
  if (personal(item))
    return (
      <Image
        source={{ uri: item.photo }}
        accessibilityLabel={item.name}
        resizeMode="cover"
        style={style}
        {...props}
      />
    );
  const match = commercePhoto(item);
  return match ? <ProductPhoto key={match.url} item={match} style={style} /> : null;
}
