import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, Image } from 'react-native';

import { Label, line, Button } from '../training/ui';
import { useTheme } from '../context/ThemeContext';
import { labelFor } from './marketIndex';
import ProductPhoto from './ProductPhoto';
import { checkOffer } from './offer';
import { countryName } from '../utils/region';
import Sheet from '../training/Sheet';

const shortcuts = [
  ['Scan meal', require('../../docs/atelier/Onboarding-icons/camera.webp'), 'Scan food'],
  ['Barcode', require('../../docs/atelier/Onboarding-icons/barcode.webp'), 'Barcode'],
  ['Read label', require('../../docs/atelier/Onboarding-icons/macros.webp'), 'Food label'],
];
export default function Market({ blank, results, scan, search, select, manual, region, more }) {
  const { theme: t } = useTheme();
  const [product, pick] = useState(null);
  const [offer, details] = useState(null);
  useEffect(() => {
    details(null);
    if (!product) return;
    let current = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    checkOffer(product, region, controller.signal)
      .then((result) => {
        if (current) details(result);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [product, region]);
  const code = offer?.mismatch ? null : offer?.barcode || product?.barcode;
  const facts = labelFor(product, region, offer);
  const menu = facts?.source === 'Menu';
  const factor = menu && !facts.unitOnly ? facts.portion / 100 : 1;
  const value = (k) => Math.round(facts[k] * factor * 10) / 10;
  const action = (fn) => () => {
    details(null);
    pick(null);
    fn();
  };
  return (
    <View style={{ gap: 14 }}>
      {blank && scan && (
        <View style={{ ...line, gap: 7 }}>
          {shortcuts.map(([label, icon, mode]) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => scan(mode)}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                gap: 5,
                paddingVertical: 11,
                opacity: pressed ? 0.65 : 1,
                borderRadius: 23,
                backgroundColor: t.surface,
              })}
            >
              <Image source={icon} style={{ height: 38, width: 38 }} resizeMode="contain" />
              <Label size={12} bold>
                {label}
              </Label>
            </Pressable>
          ))}
        </View>
      )}
      {!!results.length && (
        <>
          <View style={{ ...line, justifyContent: 'space-between' }}>
            <Label size={19} bold>
              {blank ? 'Explore foods' : 'Products'}
            </Label>
            <Label muted size={12}>
              {countryName(region)}
            </Label>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 14 }}
          >
            {results.map((item) => {
              const food = labelFor(item, region);
              return (
                <Pressable
                  key={item.url + item.name}
                  accessibilityRole="button"
                  onPress={() => {
                    details(null);
                    pick(item);
                  }}
                  style={({ pressed }) => ({ width: 142, gap: 6, opacity: pressed ? 0.65 : 1 })}
                >
                  {(!item.sourceImage || item.marketId) && (
                    <ProductPhoto item={item} style={{ width: 142, height: 128, borderRadius: 24 }} />
                  )}
                  <Label numberOfLines={3} bold size={14}>
                    {item.name}
                  </Label>
                  {food && (
                    <Label color={t.primary} size={12} bold>
                      {food.unitOnly
                        ? Math.round(food.calories) + ' kcal · 1 serving'
                        : Math.round((food.calories * food.portion) / 100) +
                          ' kcal · ' +
                          food.portion +
                          ' ' +
                          food.unit}
                    </Label>
                  )}
                </Pressable>
              );
            })}
            {more && <Button onPress={more}>More</Button>}
          </ScrollView>
        </>
      )}
      {product && (
        <Sheet title="Food details" close={() => pick(null)}>
          <View style={{ alignItems: 'center' }}>
            {(!product.sourceImage || product.marketId) && (
              <ProductPhoto key={product.url + product.name} item={product} size={180} />
            )}
          </View>
          <Label bold size={20}>
            {product.name}
          </Label>
          {typeof offer?.available === 'boolean' && (
            <Label muted>
              {offer.available ? 'In stock · delivery depends on your address' : 'Out of stock'}
            </Label>
          )}
          {offer?.mismatch && (
            <Label color={t.error}>The barcode changed. Check the package before logging.</Label>
          )}
          {facts ? (
            <>
              <Label bold>
                {value('calories')} kcal per {menu ? 'serving' : '100 ' + facts.unit}
                {menu && !facts.unitOnly ? ' · ' + facts.portion + ' ' + facts.unit : ''}
              </Label>
              <Label muted>
                Protein {value('protein')} g · Carbs {value('carbs')} g · Fat {value('fat')} g
              </Label>
              <Button primary onPress={action(() => select(facts))}>
                Review portion
              </Button>
            </>
          ) : (
            <>
              <Label muted>Confirm the exact product and nutrition label before adding.</Label>
              <Button
                primary
                icon="search"
                onPress={action(() =>
                  search(
                    code ||
                      product.name
                        .replace(/\s*\|.*/, '')
                        .replace(/\s+\d+(?:\.\d+)?\s*(?:kg|gm?|ml|l)\b.*/i, '')
                        .trim(),
                  ),
                )}
              >
                {code ? 'Find by barcode' : 'Find nutrition'}
              </Button>
            </>
          )}
          {scan && (
            <Button icon="scan" onPress={action(() => scan('Food label'))}>
              Scan nutrition label
            </Button>
          )}
          <Button onPress={action(() => manual(product.name))}>Enter values</Button>
        </Sheet>
      )}
    </View>
  );
}
