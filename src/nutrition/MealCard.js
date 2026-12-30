import React from 'react';
import { Image, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import PlanCard from '../components/PlanCard';
import { Label, line, Button } from '../training/ui';
import FoodPhoto, { hasFoodPhoto } from './FoodPhoto';
import photos from './planPhotos';

// For custom recipes show an ingredient when the dish itself is not in the planner.
const ingredients = [
  [/\b(chicken|poultry)\b/, 'grilled chicken'],
  [/\bsalmon\b/, 'salmon rice bowl'],
  [/\btuna\b/, 'tuna toast'],
  [/\bpaneer\b/, 'paneer tikka'],
  [/\btempeh\b/, 'tempeh rice bowl'],
  [/\btofu\b/, 'tofu scramble'],
  [/\bchickpeas?\b|\bchana\b/, 'crisp chickpeas'],
  [/\b(lentils?|dal)\b/, 'lentil tomato bowl'],
  [/\bquinoa\b/, 'lemon quinoa salad'],
  [/\b(oats?|oatmeal|porridge)\b/, 'banana oat bowl'],
  [/\bsmoothie\b/, 'tofu berry smoothie'],
  [/\byogh?urt\b/, 'yogurt & berries'],
  [/\bgranola\b/, 'berry granola'],
  [/\bavocado\b/, 'avocado toast'],
  [/\bbroccoli\b/, 'broccoli bowl'],
  [/\bbananas?\b/, 'banana'],
  [/\bapples?\b/, 'apple'],
  [/\bpasta\b/, 'tomato pasta'],
  [/\beggs?\b|\bomelett?e?\b/, 'boiled egg'],
  [/\b(idli|idlis)\b/, 'idli'],
  [/\bdosas?\b/, 'dosa'],
  [/\b(naan|naans)\b/, 'naan bread'],
  [/\b(roti|rotis|chapati|chapatis)\b/, 'chapati'],
  [/\bbiryani\b/, 'vegetable biryani'],
];
function photoFor(item) {
  if (item?.barcode || item?.brand) return null;
  const name = String(item?.name || '')
    .trim()
    .toLowerCase();
  const match = photos.get(name) || photos.get(ingredients.find(([re]) => re.test(name))?.[1]);
  if (match) return match;
  if (Array.isArray(item?.ingredients)) {
    for (const entry of item.ingredients) {
      const photo = photos.get(
        String(entry?.name || entry)
          .trim()
          .toLowerCase(),
      );
      if (photo) return photo;
    }
  }
  return null;
}
export function hasMealPhoto(item) {
  return hasFoodPhoto(item) || !!photoFor(item);
}
export function MealPhoto({ item, size = 82, style }) {
  const { theme: t } = useTheme();
  const frame = {
    width: size,
    height: size,
    borderRadius: 16,
    backgroundColor: t.surfaceLight,
    overflow: 'hidden',
    ...style,
  };
  if (hasFoodPhoto(item)) return <FoodPhoto item={item} style={frame} />;
  const source = photoFor(item);
  return source ? (
    <Image source={source} resizeMode="cover" style={frame} />
  ) : (
    <View style={[frame, { alignItems: 'center', justifyContent: 'center' }]}>
      <Ionicons name="restaurant-outline" color={t.primary} size={size * 0.42} />
    </View>
  );
}
export function MealCard({ food, log, swap, logged, swapping, children }) {
  const { theme: t } = useTheme();
  const slot = food.mealSlot || food.meal || 'Meal';
  return (
    <PlanCard selected={swapping}>
      <View style={{ ...line, gap: 13 }}>
        <MealPhoto item={food} />
        <View style={{ flex: 1, gap: 5 }}>
          <Label bold size={11} color={t.primary} style={{ letterSpacing: 0.85 }}>
            {[slot.toUpperCase(), food.time].filter(Boolean).join(' · ')}
          </Label>
          <Label bold size={17}>
            {food.name}
          </Label>
          <Label muted size={13}>
            {[
              food.calories != null && Math.round(food.calories) + ' kcal',
              food.protein != null && Number(Number(food.protein).toFixed(1)) + ' g protein',
              food.prepTime,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Label>
        </View>
      </View>
      {(swap || log) && (
        <View style={line}>
          {swap && (
            <Button
              style={{ flex: 1 }}
              icon="swap-horizontal"
              label={'Swap ' + slot}
              onPress={swap}
              active={swapping}
            >
              {swapping ? 'Close' : 'Swap'}
            </Button>
          )}
          {log && (
            <Button
              style={{ flex: 1 }}
              icon={logged ? 'checkmark' : 'add'}
              label={(logged ? 'Logged ' : 'Log ') + food.name}
              active
              disabled={logged}
              onPress={log}
            >
              {logged ? 'Logged' : 'Log'}
            </Button>
          )}
        </View>
      )}
      {children}
    </PlanCard>
  );
}

export function DayCard({ date, meals, workout, selected, onPress }) {
  const { theme: t } = useTheme();
  const main = meals.find((m) => m.mealSlot === 'lunch') || meals[0];
  const secondary =
    meals.find((m) => m.mealSlot === 'dinner' && m !== main) || meals.find((m) => m !== main);
  const total = meals.reduce((n, m) => n + Number(m.calories || 0), 0);
  const d = new Date(date + 'T12:00:00');
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={'Review ' + date}
    >
      <PlanCard selected={selected} style={{ ...line, gap: 11 }}>
        <View style={{ alignItems: 'center', width: 34 }}>
          <Label muted bold size={12}>
            {d.toLocaleDateString('en-US', { weekday: 'short' })}
          </Label>
          <Label bold color={t.primary} size={21}>
            {d.getDate()}
          </Label>
        </View>
        {main && (
          <View style={{ width: 70, height: 68 }}>
            <MealPhoto item={main} size={60} />
            {secondary && (
              <MealPhoto
                item={secondary}
                size={39}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  borderRadius: 20,
                  borderWidth: 2,
                  borderColor: t.surface,
                }}
              />
            )}
          </View>
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <Label bold size={16}>
            {workout?.title || main?.name || 'No meals planned'}
          </Label>
          {!!(workout || secondary) && (
            <Label muted size={13}>
              {workout ? (workout.exercises?.length || 0) + ' exercises' : secondary.name}
            </Label>
          )}
          {!!main && (
            <Label bold color={t.primary} size={12}>
              {meals.length +
                (meals.length === 1 ? ' meal' : ' meals') +
                ' · ' +
                Math.round(total) +
                ' kcal'}
            </Label>
          )}
        </View>
        <Ionicons name="chevron-forward" size={17} color={t.textSecondary} />
      </PlanCard>
    </Pressable>
  );
}
