export const EXERCISE_IMAGES = {
    chest: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=800&auto=format&fit=crop',
    back: 'https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=800&auto=format&fit=crop',
    legs: 'https://images.unsplash.com/photo-1434608519344-49d77a699e1d?q=80&w=800&auto=format&fit=crop',
    shoulders: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=800&auto=format&fit=crop',
    arms: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop',
    core: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=800&auto=format&fit=crop',
    default: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop',
};

export const MUSCLE_ICONS = {
    chest: 'https://cdn-icons-png.flaticon.com/512/3220/3220645.png',
    back: 'https://cdn-icons-png.flaticon.com/512/4766/4766327.png',
    legs: 'https://cdn-icons-png.flaticon.com/512/5013/5013661.png',
    shoulders: 'https://cdn-icons-png.flaticon.com/512/2944/2944320.png',
    arms: 'https://cdn-icons-png.flaticon.com/512/2548/2548074.png',
    core: 'https://cdn-icons-png.flaticon.com/512/2852/2852535.png',
    default: 'https://cdn-icons-png.flaticon.com/512/3220/3220645.png'
};

export function getExerciseImage(muscleGroup) {
    if (!muscleGroup) return EXERCISE_IMAGES.default;
    const key = muscleGroup.toLowerCase();
    for (const [k, v] of Object.entries(EXERCISE_IMAGES)) {
        if (key.includes(k)) return v;
    }
    return EXERCISE_IMAGES.default;
}

export function getMuscleIcon(muscleGroup) {
    if (!muscleGroup) return MUSCLE_ICONS.default;
    const key = muscleGroup.toLowerCase();
    for (const [k, v] of Object.entries(MUSCLE_ICONS)) {
        if (key.includes(k)) return v;
    }
    return MUSCLE_ICONS.default;
}
