/**
 * Common Food Database for Mfit
 * ~200 common foods with nutritional info per 100g
 * Includes macros (protein, carbs, fat) and 10 key micronutrients.
 */

// Helper to add default 0s to missing micros if needed
const addMicros = (food) => ({
    fiber: 0, sugar: 0, sodium: 0, calcium: 0, vitaminD: 0,
    vitaminC: 0, iron: 0, potassium: 0, magnesium: 0, zinc: 0,
    ...food
});

const FOOD_DATABASE = [
    // ── Proteins ──
    addMicros({ name: 'Chicken Breast (Grilled)', calories: 165, protein: 31, carbs: 0, fat: 3.6, sodium: 74, potassium: 256, magnesium: 29, iron: 1, zinc: 1, category: 'protein', icon: 'restaurant' }),
    addMicros({ name: 'Chicken Thigh (Skinless)', calories: 209, protein: 26, carbs: 0, fat: 10.9, sodium: 84, potassium: 223, magnesium: 20, iron: 1.1, zinc: 2, category: 'protein', icon: 'restaurant' }),
    addMicros({ name: 'Egg (Whole, Boiled)', calories: 155, protein: 13, carbs: 1.1, fat: 11, sodium: 124, calcium: 50, vitaminD: 87, iron: 1.2, potassium: 126, zinc: 1.1, category: 'protein', icon: 'egg' }),
    addMicros({ name: 'Egg White (Boiled)', calories: 52, protein: 11, carbs: 0.7, fat: 0.2, sodium: 166, potassium: 163, magnesium: 11, category: 'protein', icon: 'egg' }),
    addMicros({ name: 'Salmon Fillet', calories: 208, protein: 20, carbs: 0, fat: 13, sodium: 59, potassium: 363, magnesium: 27, iron: 0.3, vitaminD: 500, category: 'protein', icon: 'fish' }),
    addMicros({ name: 'Tuna (Canned)', calories: 116, protein: 26, carbs: 0, fat: 1, sodium: 338, potassium: 237, iron: 1.5, zinc: 0.8, category: 'protein', icon: 'fish' }),
    addMicros({ name: 'Shrimp (Cooked)', calories: 99, protein: 24, carbs: 0.2, fat: 0.3, sodium: 111, calcium: 70, potassium: 259, magnesium: 39, zinc: 1.6, category: 'protein', icon: 'fish' }),
    addMicros({ name: 'Paneer', calories: 265, protein: 18, carbs: 1.2, fat: 21, sodium: 18, calcium: 480, potassium: 104, magnesium: 24, zinc: 2, category: 'protein', icon: 'cube' }),
    addMicros({ name: 'Tofu (Firm)', calories: 144, protein: 17, carbs: 3, fat: 8, fiber: 2.3, sodium: 14, calcium: 683, iron: 2.7, magnesium: 58, zinc: 1.6, category: 'protein', icon: 'cube' }),
    addMicros({ name: 'Greek Yogurt', calories: 59, protein: 10, carbs: 3.6, fat: 0.4, sugar: 3.2, sodium: 36, calcium: 110, potassium: 141, magnesium: 11, zinc: 0.5, category: 'protein', icon: 'nutrition' }),
    addMicros({ name: 'Cottage Cheese', calories: 98, protein: 11, carbs: 3.4, fat: 4.3, sugar: 2.7, sodium: 364, calcium: 83, potassium: 104, category: 'protein', icon: 'cube' }),
    addMicros({ name: 'Whey Protein Scoop', calories: 120, protein: 24, carbs: 3, fat: 1.5, sugar: 1, sodium: 50, calcium: 100, potassium: 150, category: 'protein', icon: 'flask' }),
    addMicros({ name: 'Turkey Breast', calories: 135, protein: 30, carbs: 0, fat: 1, sodium: 54, potassium: 240, magnesium: 28, zinc: 1.8, category: 'protein', icon: 'restaurant' }),
    addMicros({ name: 'Lamb (Lean)', calories: 258, protein: 25, carbs: 0, fat: 17, sodium: 72, potassium: 310, iron: 1.9, zinc: 4.8, category: 'protein', icon: 'restaurant' }),
    addMicros({ name: 'Beef (Lean Ground)', calories: 250, protein: 26, carbs: 0, fat: 15, sodium: 76, potassium: 318, iron: 2.6, zinc: 6.3, category: 'protein', icon: 'restaurant' }),
    addMicros({ name: 'Lentils (Dal, Cooked)', calories: 116, protein: 9, carbs: 20, fat: 0.4, fiber: 8, sugar: 1.8, sodium: 2, calcium: 19, iron: 3.3, potassium: 369, magnesium: 36, zinc: 1.3, category: 'protein', icon: 'leaf' }),
    addMicros({ name: 'Chickpeas (Cooked)', calories: 164, protein: 8.9, carbs: 27, fat: 2.6, fiber: 7.6, sugar: 4.8, sodium: 7, calcium: 49, iron: 2.9, potassium: 291, magnesium: 48, zinc: 1.5, category: 'protein', icon: 'leaf' }),
    addMicros({ name: 'Black Beans (Cooked)', calories: 132, protein: 8.9, carbs: 24, fat: 0.5, fiber: 8.7, sugar: 0.3, sodium: 1, calcium: 27, iron: 2.1, potassium: 355, magnesium: 43, zinc: 1.1, category: 'protein', icon: 'leaf' }),
    addMicros({ name: 'Soy Chunks', calories: 345, protein: 52, carbs: 33, fat: 0.5, fiber: 13, sodium: 10, calcium: 277, iron: 15, potassium: 1797, magnesium: 280, zinc: 4.1, category: 'protein', icon: 'leaf' }),

    // ── Grains & Carbs ──
    addMicros({ name: 'White Rice (Cooked)', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, sugar: 0.1, sodium: 1, calcium: 10, iron: 1.2, potassium: 35, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Brown Rice (Cooked)', calories: 111, protein: 2.6, carbs: 23, fat: 0.9, fiber: 1.8, sugar: 0.4, sodium: 5, calcium: 10, iron: 0.4, potassium: 43, magnesium: 43, zinc: 0.6, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Oats (Dry)', calories: 389, protein: 17, carbs: 66, fat: 7, fiber: 11, sugar: 0.9, sodium: 2, calcium: 54, iron: 4.7, potassium: 429, magnesium: 177, zinc: 4, category: 'carbs', icon: 'cafe' }),
    addMicros({ name: 'Quinoa (Cooked)', calories: 120, protein: 4.4, carbs: 21, fat: 1.9, fiber: 2.8, sugar: 0.9, sodium: 7, calcium: 17, iron: 1.5, potassium: 172, magnesium: 64, zinc: 1.1, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Whole Wheat Bread', calories: 247, protein: 13, carbs: 41, fat: 3.4, fiber: 7, sugar: 5, sodium: 400, calcium: 161, iron: 2.5, potassium: 248, magnesium: 82, zinc: 2, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'White Bread', calories: 265, protein: 9, carbs: 49, fat: 3.2, fiber: 2.7, sugar: 5, sodium: 491, calcium: 260, iron: 3.6, potassium: 115, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Roti / Chapati', calories: 120, protein: 3.7, carbs: 18, fat: 3.7, fiber: 2, sugar: 0.5, sodium: 120, calcium: 20, iron: 1, potassium: 50, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Naan Bread', calories: 262, protein: 9, carbs: 45, fat: 5, fiber: 2.5, sugar: 2, sodium: 350, calcium: 80, iron: 2, potassium: 100, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Pasta (Cooked)', calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.2, sugar: 0.4, sodium: 6, calcium: 7, iron: 0.6, potassium: 24, magnesium: 18, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Sweet Potato', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fiber: 3, sugar: 4.2, sodium: 55, calcium: 30, iron: 0.6, potassium: 337, magnesium: 25, vitaminC: 2.4, category: 'carbs', icon: 'nutrition' }),
    addMicros({ name: 'Potato (Boiled)', calories: 87, protein: 1.9, carbs: 20, fat: 0.1, fiber: 1.8, sugar: 0.9, sodium: 4, calcium: 5, iron: 0.3, potassium: 379, magnesium: 20, vitaminC: 13, category: 'carbs', icon: 'nutrition' }),
    addMicros({ name: 'Corn (Boiled)', calories: 96, protein: 3.4, carbs: 21, fat: 1.5, fiber: 2.4, sugar: 4.5, sodium: 1, calcium: 3, iron: 0.4, potassium: 270, magnesium: 37, vitaminC: 6.8, category: 'carbs', icon: 'nutrition' }),
    addMicros({ name: 'Granola', calories: 471, protein: 10, carbs: 64, fat: 20, fiber: 5, sugar: 24, sodium: 290, calcium: 60, iron: 3, potassium: 300, magnesium: 90, category: 'carbs', icon: 'cafe' }),
    addMicros({ name: 'Poha (Flattened Rice)', calories: 130, protein: 2.5, carbs: 27, fat: 1.2, fiber: 1.2, sugar: 0.5, sodium: 5, calcium: 15, iron: 20, potassium: 65, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Upma', calories: 150, protein: 4, carbs: 22, fat: 5, fiber: 2, sugar: 1, sodium: 300, calcium: 20, iron: 1.5, potassium: 80, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Idli (1 piece)', calories: 39, protein: 2, carbs: 8, fat: 0.1, fiber: 0.5, sugar: 0, sodium: 40, calcium: 5, iron: 0.2, potassium: 15, category: 'carbs', icon: 'restaurant' }),
    addMicros({ name: 'Dosa (Plain)', calories: 133, protein: 4, carbs: 21, fat: 4, fiber: 1, sugar: 0.2, sodium: 94, calcium: 20, iron: 0.5, potassium: 50, category: 'carbs', icon: 'restaurant' }),

    // ── Fruits ──
    addMicros({ name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, sugar: 12, sodium: 1, calcium: 5, iron: 0.3, potassium: 358, magnesium: 27, vitaminC: 8.7, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Apple', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4, sugar: 10, sodium: 1, calcium: 6, iron: 0.1, potassium: 107, magnesium: 5, vitaminC: 4.6, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Mango', calories: 60, protein: 0.8, carbs: 15, fat: 0.4, fiber: 1.6, sugar: 14, sodium: 1, calcium: 11, iron: 0.2, potassium: 168, magnesium: 10, vitaminC: 36.4, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Orange', calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4, sugar: 9, sodium: 0, calcium: 40, iron: 0.1, potassium: 181, magnesium: 10, vitaminC: 53.2, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Strawberries', calories: 32, protein: 0.7, carbs: 8, fat: 0.3, fiber: 2, sugar: 4.9, sodium: 1, calcium: 16, iron: 0.4, potassium: 153, magnesium: 13, vitaminC: 58.8, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Blueberries', calories: 57, protein: 0.7, carbs: 14, fat: 0.3, fiber: 2.4, sugar: 10, sodium: 1, calcium: 6, iron: 0.3, potassium: 77, magnesium: 6, vitaminC: 9.7, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Grapes', calories: 69, protein: 0.7, carbs: 18, fat: 0.2, fiber: 0.9, sugar: 15, sodium: 2, calcium: 10, iron: 0.4, potassium: 191, magnesium: 7, vitaminC: 3.2, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Watermelon', calories: 30, protein: 0.6, carbs: 8, fat: 0.2, fiber: 0.4, sugar: 6, sodium: 1, calcium: 7, iron: 0.2, potassium: 112, magnesium: 10, vitaminC: 8.1, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Papaya', calories: 43, protein: 0.5, carbs: 11, fat: 0.3, fiber: 1.7, sugar: 8, sodium: 8, calcium: 20, iron: 0.3, potassium: 182, magnesium: 21, vitaminC: 60.9, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Pineapple', calories: 50, protein: 0.5, carbs: 13, fat: 0.1, fiber: 1.4, sugar: 10, sodium: 1, calcium: 13, iron: 0.3, potassium: 109, magnesium: 12, vitaminC: 47.8, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Pomegranate', calories: 83, protein: 1.7, carbs: 19, fat: 1.2, fiber: 4, sugar: 14, sodium: 3, calcium: 10, iron: 0.3, potassium: 236, magnesium: 12, vitaminC: 10.2, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Guava', calories: 68, protein: 2.6, carbs: 14, fat: 1, fiber: 5.4, sugar: 9, sodium: 2, calcium: 18, iron: 0.3, potassium: 417, magnesium: 22, vitaminC: 228.3, category: 'fruits', icon: 'nutrition' }),
    addMicros({ name: 'Avocado', calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7, sugar: 0.7, sodium: 7, calcium: 12, iron: 0.5, potassium: 485, magnesium: 29, vitaminC: 10, category: 'fruits', icon: 'leaf' }),
    addMicros({ name: 'Dates (Dried)', calories: 282, protein: 2.5, carbs: 75, fat: 0.4, fiber: 8, sugar: 63, sodium: 2, calcium: 39, iron: 1, potassium: 656, magnesium: 43, zinc: 0.3, category: 'fruits', icon: 'nutrition' }),

    // ── Vegetables ──
    addMicros({ name: 'Broccoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, sugar: 1.7, sodium: 33, calcium: 47, iron: 0.7, potassium: 316, magnesium: 21, vitaminC: 89.2, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Spinach (Raw)', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, sugar: 0.4, sodium: 79, calcium: 99, iron: 2.7, potassium: 558, magnesium: 79, vitaminC: 28.1, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Cauliflower', calories: 25, protein: 1.9, carbs: 5, fat: 0.3, fiber: 2, sugar: 1.9, sodium: 30, calcium: 22, iron: 0.4, potassium: 299, magnesium: 15, vitaminC: 48.2, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Cucumber', calories: 15, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5, sugar: 1.7, sodium: 2, calcium: 16, iron: 0.3, potassium: 147, magnesium: 13, vitaminC: 2.8, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Tomato', calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, sugar: 2.6, sodium: 5, calcium: 10, iron: 0.3, potassium: 237, magnesium: 11, vitaminC: 13.7, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Carrot', calories: 41, protein: 0.9, carbs: 10, fat: 0.2, fiber: 2.8, sugar: 4.7, sodium: 69, calcium: 33, iron: 0.3, potassium: 320, magnesium: 12, vitaminC: 5.9, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Bell Pepper', calories: 31, protein: 1, carbs: 6, fat: 0.3, fiber: 2.1, sugar: 4.2, sodium: 4, calcium: 10, iron: 0.4, potassium: 211, magnesium: 12, vitaminC: 127.7, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Mushrooms', calories: 22, protein: 3.1, carbs: 3.3, fat: 0.3, fiber: 1, sugar: 2, sodium: 5, calcium: 3, iron: 0.5, potassium: 318, magnesium: 9, zinc: 0.5, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Onion', calories: 40, protein: 1.1, carbs: 9, fat: 0.1, fiber: 1.7, sugar: 4.2, sodium: 4, calcium: 23, iron: 0.2, potassium: 146, magnesium: 10, vitaminC: 7.4, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Green Beans', calories: 31, protein: 1.8, carbs: 7, fat: 0.1, fiber: 3.4, sugar: 1.4, sodium: 6, calcium: 37, iron: 1, potassium: 209, magnesium: 25, vitaminC: 16.3, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Cabbage', calories: 25, protein: 1.3, carbs: 6, fat: 0.1, fiber: 2.5, sugar: 3.2, sodium: 18, calcium: 40, iron: 0.5, potassium: 170, magnesium: 12, vitaminC: 36.6, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Peas (Green)', calories: 81, protein: 5.4, carbs: 14, fat: 0.4, fiber: 5.1, sugar: 5.7, sodium: 5, calcium: 25, iron: 1.5, potassium: 244, magnesium: 33, vitaminC: 40, category: 'vegetables', icon: 'leaf' }),
    addMicros({ name: 'Bhindi / Okra', calories: 33, protein: 1.9, carbs: 7, fat: 0.2, fiber: 3.2, sugar: 1.5, sodium: 7, calcium: 82, iron: 0.6, potassium: 299, magnesium: 57, vitaminC: 23, category: 'vegetables', icon: 'leaf' }),

    // ── Dairy ──
    addMicros({ name: 'Whole Milk', calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, sugar: 5.1, sodium: 43, calcium: 113, potassium: 132, magnesium: 10, vitaminD: 40, zinc: 0.4, category: 'dairy', icon: 'water' }),
    addMicros({ name: 'Skim Milk', calories: 34, protein: 3.4, carbs: 5, fat: 0.1, sugar: 5.1, sodium: 44, calcium: 122, potassium: 156, magnesium: 11, vitaminD: 40, zinc: 0.4, category: 'dairy', icon: 'water' }),
    addMicros({ name: 'Curd / Yogurt', calories: 60, protein: 3.5, carbs: 4.7, fat: 3.3, sugar: 4.7, sodium: 46, calcium: 121, potassium: 155, magnesium: 12, zinc: 0.6, category: 'dairy', icon: 'nutrition' }),
    addMicros({ name: 'Buttermilk (Chaas)', calories: 40, protein: 3.3, carbs: 4.8, fat: 0.9, sugar: 4.8, sodium: 105, calcium: 116, potassium: 151, magnesium: 11, category: 'dairy', icon: 'water' }),
    addMicros({ name: 'Cheese (Cheddar)', calories: 403, protein: 25, carbs: 1.3, fat: 33, sugar: 0.5, sodium: 621, calcium: 721, iron: 0.7, potassium: 98, magnesium: 28, zinc: 3.1, category: 'dairy', icon: 'cube' }),
    addMicros({ name: 'Mozzarella', calories: 280, protein: 28, carbs: 3.1, fat: 17, sugar: 1, sodium: 627, calcium: 731, potassium: 95, magnesium: 26, zinc: 2.9, category: 'dairy', icon: 'cube' }),
    addMicros({ name: 'Butter', calories: 717, protein: 0.9, carbs: 0.1, fat: 81, sodium: 11, calcium: 24, potassium: 24, vitaminD: 60, category: 'dairy', icon: 'cube' }),
    addMicros({ name: 'Ghee', calories: 875, protein: 0, carbs: 0, fat: 100, sodium: 0, calcium: 4, potassium: 5, category: 'dairy', icon: 'flask' }),
    addMicros({ name: 'Cream Cheese', calories: 342, protein: 6, carbs: 4, fat: 34, sugar: 3.2, sodium: 321, calcium: 98, potassium: 138, magnesium: 9, category: 'dairy', icon: 'cube' }),

    // ── Nuts & Seeds ──
    addMicros({ name: 'Almonds', calories: 579, protein: 21, carbs: 22, fat: 50, fiber: 12.5, sugar: 4.4, sodium: 1, calcium: 269, iron: 3.7, potassium: 733, magnesium: 270, zinc: 3.1, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Cashews', calories: 553, protein: 18, carbs: 30, fat: 44, fiber: 3.3, sugar: 5.9, sodium: 12, calcium: 37, iron: 6.7, potassium: 660, magnesium: 292, zinc: 5.8, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Peanuts', calories: 567, protein: 26, carbs: 16, fat: 49, fiber: 8.5, sugar: 4.7, sodium: 18, calcium: 92, iron: 4.6, potassium: 705, magnesium: 168, zinc: 3.3, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Walnuts', calories: 654, protein: 15, carbs: 14, fat: 65, fiber: 6.7, sugar: 2.6, sodium: 2, calcium: 98, iron: 2.9, potassium: 441, magnesium: 158, zinc: 3.1, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Peanut Butter', calories: 588, protein: 25, carbs: 20, fat: 50, fiber: 6, sugar: 9, sodium: 428, calcium: 43, iron: 1.9, potassium: 649, magnesium: 154, zinc: 2.5, category: 'nuts', icon: 'flask' }),
    addMicros({ name: 'Chia Seeds', calories: 486, protein: 17, carbs: 42, fat: 31, fiber: 34.4, sugar: 0, sodium: 16, calcium: 631, iron: 7.7, potassium: 407, magnesium: 335, zinc: 4.6, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Flax Seeds', calories: 534, protein: 18, carbs: 29, fat: 42, fiber: 27.3, sugar: 1.5, sodium: 30, calcium: 255, iron: 5.7, potassium: 813, magnesium: 392, zinc: 4.3, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Pumpkin Seeds', calories: 559, protein: 30, carbs: 11, fat: 49, fiber: 6, sugar: 1.4, sodium: 7, calcium: 46, iron: 8.8, potassium: 809, magnesium: 592, zinc: 7.8, category: 'nuts', icon: 'leaf' }),
    addMicros({ name: 'Sunflower Seeds', calories: 584, protein: 21, carbs: 20, fat: 51, fiber: 8.6, sugar: 2.6, sodium: 9, calcium: 78, iron: 5.3, potassium: 645, magnesium: 325, zinc: 5, category: 'nuts', icon: 'leaf' }),

    // ── Beverages ──
    addMicros({ name: 'Black Coffee', calories: 2, protein: 0.3, carbs: 0, fat: 0, sodium: 2, potassium: 49, magnesium: 3, category: 'beverages', icon: 'cafe' }),
    addMicros({ name: 'Green Tea', calories: 1, protein: 0, carbs: 0, fat: 0, sodium: 1, potassium: 8, magnesium: 1, category: 'beverages', icon: 'cafe' }),
    addMicros({ name: 'Masala Chai', calories: 72, protein: 2, carbs: 10, fat: 2.5, sugar: 9, sodium: 25, calcium: 60, potassium: 80, category: 'beverages', icon: 'cafe' }),
    addMicros({ name: 'Orange Juice', calories: 45, protein: 0.7, carbs: 10, fat: 0.2, fiber: 0.2, sugar: 8, sodium: 1, calcium: 11, potassium: 200, vitaminC: 50, category: 'beverages', icon: 'nutrition' }),
    addMicros({ name: 'Coconut Water', calories: 19, protein: 0.7, carbs: 3.7, fat: 0.2, fiber: 1.1, sugar: 2.6, sodium: 105, calcium: 24, potassium: 250, magnesium: 25, vitaminC: 2.4, category: 'beverages', icon: 'water' }),
    addMicros({ name: 'Protein Shake', calories: 150, protein: 30, carbs: 5, fat: 2, sugar: 2, sodium: 120, calcium: 150, potassium: 250, category: 'beverages', icon: 'flask' }),
    addMicros({ name: 'Smoothie (Fruit)', calories: 68, protein: 1, carbs: 17, fat: 0.2, fiber: 2, sugar: 14, sodium: 5, calcium: 20, potassium: 180, vitaminC: 30, category: 'beverages', icon: 'nutrition' }),
    addMicros({ name: 'Lassi (Sweet)', calories: 105, protein: 3.2, carbs: 16, fat: 3, sugar: 15, sodium: 40, calcium: 100, potassium: 140, category: 'beverages', icon: 'water' }),

    // ── Meals, Snacks, Fats, Supplements & Desserts (simplified micros for aggregates) ──
    addMicros({ name: 'Chicken Biryani', calories: 200, protein: 10, carbs: 25, fat: 7, fiber: 1.5, sugar: 2, sodium: 350, calcium: 30, iron: 1.5, potassium: 150, category: 'meals', icon: 'restaurant' }),
    addMicros({ name: 'Rajma Chawal', calories: 170, protein: 7, carbs: 28, fat: 3, fiber: 5, sugar: 2, sodium: 280, calcium: 40, iron: 2, potassium: 220, category: 'meals', icon: 'restaurant' }),
    addMicros({ name: 'Dal Makhani', calories: 150, protein: 6, carbs: 16, fat: 7, fiber: 4, sugar: 1, sodium: 280, calcium: 35, iron: 2, potassium: 200, category: 'meals', icon: 'restaurant' }),
    addMicros({ name: 'Caesar Salad', calories: 170, protein: 7, carbs: 8, fat: 13, fiber: 2, sugar: 2, sodium: 400, calcium: 60, iron: 1, potassium: 180, category: 'meals', icon: 'leaf' }),
    addMicros({ name: 'Pizza Slice (Cheese)', calories: 266, protein: 11, carbs: 33, fat: 10, fiber: 2.5, sugar: 3.6, sodium: 598, calcium: 188, iron: 2.5, potassium: 172, category: 'meals', icon: 'pizza' }),
    addMicros({ name: 'Protein Bar', calories: 200, protein: 20, carbs: 22, fat: 6, fiber: 5, sugar: 8, sodium: 180, calcium: 100, iron: 2, potassium: 120, category: 'snacks', icon: 'fitness' }),
    addMicros({ name: 'Dark Chocolate (70%)', calories: 598, protein: 8, carbs: 46, fat: 43, fiber: 11, sugar: 24, sodium: 20, calcium: 73, iron: 12, potassium: 715, magnesium: 228, zinc: 3.3, category: 'snacks', icon: 'cube' }),
    addMicros({ name: 'Olive Oil (1 tbsp)', calories: 119, protein: 0, carbs: 0, fat: 14, sodium: 0, category: 'fats', icon: 'flask' }),
    addMicros({ name: 'Multivitamin', calories: 5, protein: 0, carbs: 1, fat: 0, sodium: 0, calcium: 1000, vitaminD: 1000, vitaminC: 500, iron: 18, magnesium: 400, zinc: 15, category: 'supplements', icon: 'medical' }),
    addMicros({ name: 'Ice Cream (Vanilla)', calories: 207, protein: 3.5, carbs: 24, fat: 11, fiber: 0.7, sugar: 21, sodium: 80, calcium: 128, potassium: 199, category: 'desserts', icon: 'ice-cream' }),
];

export const FOOD_CATEGORIES = [
    { key: 'all', label: 'All', icon: 'grid' },
    { key: 'protein', label: 'Protein', icon: 'fitness' },
    { key: 'carbs', label: 'Carbs', icon: 'restaurant' },
    { key: 'fruits', label: 'Fruits', icon: 'nutrition' },
    { key: 'vegetables', label: 'Veggies', icon: 'leaf' },
    { key: 'dairy', label: 'Dairy', icon: 'water' },
    { key: 'nuts', label: 'Nuts', icon: 'leaf' },
    { key: 'meals', label: 'Meals', icon: 'restaurant' },
    { key: 'snacks', label: 'Snacks', icon: 'cafe' },
    { key: 'beverages', label: 'Drinks', icon: 'cafe' },
    { key: 'supplements', label: 'Supps', icon: 'flask' },
];

export function searchFoods(query, category = 'all') {
    let results = [...FOOD_DATABASE, ...customFoods];
    if (category && category !== 'all') {
        results = results.filter(f => f.category === category);
    }
    if (query && query.trim().length > 0) {
        const q = query.toLowerCase().trim();
        results = results.filter(f => f.name.toLowerCase().includes(q));
    }
    return results;
}

// ── Custom Food Cache (AI-analyzed foods persisted via AsyncStorage) ──

import AsyncStorage from '@react-native-async-storage/async-storage';

const CUSTOM_FOODS_KEY = '@mfit_custom_foods';
let customFoods = [];

export async function loadCustomFoods() {
    try {
        const stored = await AsyncStorage.getItem(CUSTOM_FOODS_KEY);
        if (stored) {
            customFoods = JSON.parse(stored);
        }
    } catch (e) {
        console.warn('[FoodDB] Failed to load custom foods:', e);
    }
    return customFoods;
}

export async function addCustomFood(food) {
    // Avoid duplicates by name
    const exists = customFoods.some(f => f.name.toLowerCase() === food.name.toLowerCase())
        || FOOD_DATABASE.some(f => f.name.toLowerCase() === food.name.toLowerCase());
    if (!exists) {
        customFoods.push(food);
        try {
            await AsyncStorage.setItem(CUSTOM_FOODS_KEY, JSON.stringify(customFoods));
        } catch (e) {
            console.warn('[FoodDB] Failed to save custom food:', e);
        }
    }
    return food;
}

export function getCustomFoods() {
    return customFoods;
}

export default FOOD_DATABASE;
