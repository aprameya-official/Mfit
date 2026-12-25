// High-quality, scalable prebuilt workout routines.

export const PREBUILT_WORKOUTS = {
    beginner: [
        {
            id: 'b1',
            title: 'Beginner Full Body',
            badge: 'Beginner',
            duration: '45 min',
            location: 'Large Gym',
            image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'Full Body A',
                    exercises: [
                        {
                            name: 'Dumbbell Goblet Squat', sets: 3, reps: '10-12',
                            targetMuscles: ['quadriceps', 'gluteal', 'core'],
                            locationAlternatives: { small_gym: 'Dumbbell Goblet Squat', home_gym: 'Bodyweight Squat', bodyweight: 'Bodyweight Squat' }
                        },
                        {
                            name: 'Dumbbell Bench Press', sets: 3, reps: '10-12',
                            targetMuscles: ['chest', 'triceps', 'deltoids'],
                            locationAlternatives: { small_gym: 'Dumbbell Bench Press', home_gym: 'Push-ups', bodyweight: 'Push-ups' }
                        },
                        {
                            name: 'Lat Pulldown', sets: 3, reps: '10-12',
                            targetMuscles: ['upper-back', 'biceps'],
                            locationAlternatives: { small_gym: 'Lat Pulldown', home_gym: 'Dumbbell Row', bodyweight: 'Inverted Row' }
                        },
                        {
                            name: 'Seated Dumbbell Shoulder Press', sets: 3, reps: '10-12',
                            targetMuscles: ['deltoids', 'triceps'],
                            locationAlternatives: { small_gym: 'Dumbbell Shoulder Press', home_gym: 'Pike Push-ups', bodyweight: 'Pike Push-ups' }
                        },
                        {
                            name: 'Side Plank with Hip Dip', sets: 3, reps: '30-45 sec',
                            targetMuscles: ['core', 'abs'],
                            locationAlternatives: { small_gym: 'Plank', home_gym: 'Plank', bodyweight: 'Plank' }
                        }
                    ]
                },
                {
                    day: 'Day 2',
                    title: 'Rest & Recover',
                    exercises: []
                },
                {
                    day: 'Day 3',
                    title: 'Full Body B',
                    exercises: [
                        {
                            name: 'Leg Press', sets: 3, reps: '10-12',
                            targetMuscles: ['quadriceps', 'gluteal'],
                            locationAlternatives: { small_gym: 'Dumbbell Lunge', home_gym: 'Walking Lunges', bodyweight: 'Walking Lunges' }
                        },
                        {
                            name: 'Incline Dumbbell Bench Press', sets: 3, reps: '10-12',
                            targetMuscles: ['chest', 'deltoids', 'triceps'],
                            locationAlternatives: { small_gym: 'Incline Dumbbell Press', home_gym: 'Decline Push-ups', bodyweight: 'Decline Push-ups' }
                        },
                        {
                            name: 'Seated Cable Row', sets: 3, reps: '10-12',
                            targetMuscles: ['upper-back', 'biceps', 'lower-back'],
                            locationAlternatives: { small_gym: 'Seated Cable Row', home_gym: 'Dumbbell Row', bodyweight: 'Inverted Row' }
                        },
                        {
                            name: 'Dumbbell Romanian Deadlift', sets: 3, reps: '10-12',
                            targetMuscles: ['hamstring', 'gluteal', 'lower-back'],
                            locationAlternatives: { small_gym: 'Dumbbell Romanian Deadlift', home_gym: 'Single Leg Glute Bridge', bodyweight: 'Single Leg Glute Bridge' }
                        },
                        {
                            name: 'Sit-Up', sets: 3, reps: '15-20',
                            targetMuscles: ['abs', 'core'],
                            locationAlternatives: { small_gym: 'Crunch', home_gym: 'Crunch', bodyweight: 'Crunch' }
                        }
                    ]
                }
            ]
        },
        {
            id: 'b2',
            title: 'Foundation Strength',
            badge: 'Beginner',
            duration: '40 min',
            location: 'Large Gym',
            image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'Upper Body Basics',
                    exercises: [
                        { name: 'Machine Chest Press', sets: 3, reps: '10', targetMuscles: ['chest', 'triceps'], locationAlternatives: { bodyweight: 'Push-ups' } },
                        { name: 'Seated Machine Row', sets: 3, reps: '10', targetMuscles: ['upper-back', 'biceps'], locationAlternatives: { bodyweight: 'Superman Holds' } },
                        { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12', targetMuscles: ['deltoids'], locationAlternatives: { bodyweight: 'Arm Circles' } }
                    ]
                },
                {
                    day: 'Day 2',
                    title: 'Lower Body Basics',
                    exercises: [
                        { name: 'Leg Extension', sets: 3, reps: '12', targetMuscles: ['quadriceps'], locationAlternatives: { bodyweight: 'Bodyweight Squat' } },
                        { name: 'Lying Leg Curl', sets: 3, reps: '12', targetMuscles: ['hamstring'], locationAlternatives: { bodyweight: 'Glute Bridge' } },
                        { name: 'Standing Calf Raise', sets: 3, reps: '15', targetMuscles: ['calves'], locationAlternatives: { bodyweight: 'Standing Calf Raise' } }
                    ]
                }
            ]
        }
    ],
    intermediate: [
        {
            id: 'i1',
            title: 'Upper / Lower Split',
            badge: 'Intermediate',
            duration: '60 min',
            location: 'Large Gym',
            image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'Upper Strength',
                    exercises: [
                        { name: 'Barbell Bench Press', sets: 4, reps: '5-8', targetMuscles: ['chest', 'triceps', 'deltoids'], locationAlternatives: { bodyweight: 'Decline Push-ups' } },
                        { name: 'Barbell Bent-Over Row', sets: 4, reps: '5-8', targetMuscles: ['upper-back', 'biceps'], locationAlternatives: { bodyweight: 'Inverted Row' } },
                        { name: 'Overhead Press', sets: 3, reps: '8-10', targetMuscles: ['deltoids', 'triceps'], locationAlternatives: { bodyweight: 'Pike Push-ups' } },
                        { name: 'Lat Pulldown', sets: 3, reps: '8-10', targetMuscles: ['upper-back', 'biceps'], locationAlternatives: { bodyweight: 'Pull-ups' } },
                        { name: 'V-Bar Tricep Pushdown', sets: 3, reps: '10-15', targetMuscles: ['triceps'], locationAlternatives: { bodyweight: 'Diamond Push-ups' } },
                        { name: 'Alternating Dumbbell Curl', sets: 3, reps: '10-15', targetMuscles: ['biceps'], locationAlternatives: { bodyweight: 'Chin-ups' } }
                    ]
                },
                {
                    day: 'Day 2',
                    title: 'Lower Strength',
                    exercises: [
                        { name: 'Barbell Back Squat', sets: 4, reps: '5-8', targetMuscles: ['quadriceps', 'gluteal'], locationAlternatives: { bodyweight: 'Pistol Squat Progressions' } },
                        { name: 'Dumbbell Romanian Deadlift', sets: 4, reps: '8-10', targetMuscles: ['hamstring', 'lower-back'], locationAlternatives: { bodyweight: 'Single Leg Glute Bridge' } },
                        { name: 'Leg Press', sets: 3, reps: '10-12', targetMuscles: ['quadriceps'], locationAlternatives: { bodyweight: 'Bulgarian Split Squat' } },
                        { name: 'Seated Leg Curl', sets: 3, reps: '10-12', targetMuscles: ['hamstring'], locationAlternatives: { bodyweight: 'Sliding Leg Curls' } },
                        { name: 'Standing Calf Raise', sets: 4, reps: '15-20', targetMuscles: ['calves'], locationAlternatives: { bodyweight: 'Single Leg Calf Raise' } }
                    ]
                }
            ]
        },
        {
            id: 'i2',
            title: 'Core & Conditioning',
            badge: 'Intermediate',
            duration: '45 min',
            location: 'Bodyweight',
            image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'HIIT & Abs',
                    exercises: [
                        { name: 'Bodyweight Squat Jump', sets: 4, reps: '15', targetMuscles: ['chest', 'quadriceps', 'core'], locationAlternatives: {} },
                        { name: 'Cradle Walk', sets: 4, reps: '40 sec', targetMuscles: ['core', 'deltoids'], locationAlternatives: {} },
                        { name: 'Lying Leg Raise', sets: 3, reps: '12-15', targetMuscles: ['abs', 'core'], locationAlternatives: { bodyweight: 'Lying Leg Raises' } },
                        { name: '90/90 Hip Crossover', sets: 3, reps: '20', targetMuscles: ['obliques', 'core'], locationAlternatives: {} }
                    ]
                }
            ]
        }
    ],
    advanced: [
        {
            id: 'a1',
            title: 'Advanced Push / Pull / Legs',
            badge: 'Advanced',
            duration: '90 min',
            location: 'Large Gym',
            image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'Push Heavy',
                    exercises: [
                        { name: 'Barbell Bench Press', sets: 5, reps: '3-5', targetMuscles: ['chest', 'triceps', 'deltoids'], locationAlternatives: { bodyweight: 'Weighted Dips' } },
                        { name: 'Seated Dumbbell Shoulder Press', sets: 4, reps: '8-10', targetMuscles: ['deltoids', 'triceps'], locationAlternatives: { bodyweight: 'Handstand Push-ups' } },
                        { name: 'Incline Dumbbell Bench Press', sets: 4, reps: '8-10', targetMuscles: ['chest', 'deltoids'], locationAlternatives: { bodyweight: 'Decline Push-ups' } },
                        { name: 'Cable Lateral Raise', sets: 4, reps: '12-15', targetMuscles: ['deltoids'], locationAlternatives: { bodyweight: 'Pike Push-ups' } },
                        { name: 'Seated Overhead Dumbbell Extension', sets: 4, reps: '10-12', targetMuscles: ['triceps'], locationAlternatives: { bodyweight: 'Tricep Extensions (Bodyweight)' } },
                        { name: 'V-Bar Tricep Pushdown', sets: 3, reps: '12-15', targetMuscles: ['triceps'], locationAlternatives: { bodyweight: 'Diamond Push-ups' } }
                    ]
                },
                {
                    day: 'Day 2',
                    title: 'Pull Heavy',
                    exercises: [
                        { name: 'Barbell Deadlift', sets: 5, reps: '3-5', targetMuscles: ['lower-back', 'hamstring', 'upper-back', 'trapezius'], locationAlternatives: { bodyweight: 'Nordic Curls' } },
                        { name: 'Wide-Grip Pull-Up', sets: 4, reps: '6-8', targetMuscles: ['upper-back', 'biceps', 'latissimus'], locationAlternatives: { bodyweight: 'Pull-ups' } },
                        { name: 'Barbell Bent-Over Row', sets: 4, reps: '8-10', targetMuscles: ['upper-back', 'biceps'], locationAlternatives: { bodyweight: 'Front Lever Progressions' } },
                        { name: 'Cable Face Pull', sets: 4, reps: '12-15', targetMuscles: ['deltoids', 'upper-back'], locationAlternatives: { bodyweight: 'Band Pull-Aparts' } },
                        { name: 'Standing Barbell Curl', sets: 4, reps: '8-10', targetMuscles: ['biceps'], locationAlternatives: { bodyweight: 'Chin-ups' } },
                        { name: 'Standing Hammer Curl', sets: 3, reps: '10-12', targetMuscles: ['biceps', 'forearm'], locationAlternatives: { bodyweight: 'Bodyweight Bicep Curls' } }
                    ]
                },
                {
                    day: 'Day 3',
                    title: 'Legs Heavy',
                    exercises: [
                        { name: 'Barbell Back Squat', sets: 5, reps: '3-5', targetMuscles: ['quadriceps', 'gluteal'], locationAlternatives: { bodyweight: 'Pistol Squats' } },
                        { name: 'Leg Press', sets: 4, reps: '8-10', targetMuscles: ['quadriceps', 'gluteal'], locationAlternatives: { bodyweight: 'Bulgarian Split Squats' } },
                        { name: 'Dumbbell Romanian Deadlift', sets: 4, reps: '8-10', targetMuscles: ['hamstring', 'lower-back'], locationAlternatives: { bodyweight: 'Single Leg RDL' } },
                        { name: 'Leg Extension', sets: 3, reps: '12-15', targetMuscles: ['quadriceps'], locationAlternatives: { bodyweight: 'Sissy Squats' } },
                        { name: 'Seated Calf Raise', sets: 4, reps: '15-20', targetMuscles: ['calves'], locationAlternatives: { bodyweight: 'Single Leg Calf Raise' } },
                        { name: 'Lying Leg Raise', sets: 4, reps: '15', targetMuscles: ['abs', 'core'], locationAlternatives: { bodyweight: 'Hanging Leg Raises' } }
                    ]
                }
            ]
        },
        {
            id: 'a2',
            title: 'Explosive Power',
            badge: 'Advanced',
            duration: '75 min',
            location: 'Large Gym',
            image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800&auto=format&fit=crop',
            workoutPlan: [
                {
                    day: 'Day 1',
                    title: 'Olympic Lifts',
                    exercises: [
                        { name: 'Barbell Thruster', sets: 5, reps: '3', targetMuscles: ['quadriceps', 'trapezius', 'gluteal', 'lower-back'], locationAlternatives: { bodyweight: 'Broad Jumps' } },
                        { name: 'Overhead Press', sets: 4, reps: '5', targetMuscles: ['deltoids', 'triceps', 'quadriceps'], locationAlternatives: { bodyweight: 'Explosive Push-ups' } },
                        { name: 'Bodyweight Squat Jump', sets: 5, reps: '5', targetMuscles: ['quadriceps', 'calves', 'gluteal'], locationAlternatives: {} }
                    ]
                }
            ]
        }
    ]
};
