import { useOnboarding } from '../context/OnboardingContext';
const words = {
  'My plan': ['Mi plan', 'मेरी योजना'],
  Progress: ['Progreso', 'प्रगति'],
  Profile: ['Perfil', 'प्रोफ़ाइल'],
  Exercises: ['Ejercicios', 'व्यायाम'],
  'Start workout': ['Empezar', 'कसरत शुरू करें'],
  'Fast workout': ['Entreno rápido', 'त्वरित कसरत'],
  'New routine': ['Nueva rutina', 'नई दिनचर्या'],
  'Programs & saved routines': ['Programas y rutinas', 'कार्यक्रम और दिनचर्या'],
  Today: ['Hoy', 'आज'],
  Nutrition: ['Nutrición', 'पोषण'],
  'Save or share plan': ['Guardar o compartir', 'योजना सहेजें या साझा करें'],
  'Restart rotation at day 1': ['Reiniciar ciclo', 'पहले दिन से फिर शुरू करें'],
  'Up next': ['Siguiente', 'अगला'],
  'Workout reminders': ['Recordatorios', 'कसरत अनुस्मारक'],
  'Goals & Targets': ['Objetivos', 'लक्ष्य'],
  'Dietary Preferences': ['Preferencias alimentarias', 'आहार प्राथमिकताएँ'],
  'Help Center': ['Ayuda', 'सहायता'],
  'Edit Profile': ['Editar perfil', 'प्रोफ़ाइल बदलें'],
  'Programs & routines': ['Progreso y rutinas', 'प्रगति और दिनचर्या'],
  'Measurements & calendar': ['Medidas y calendario', 'माप और कैलेंडर'],
  'Training review & coaching': ['Resumen y entrenador', 'समीक्षा और प्रशिक्षण'],
  'Calendar & measurements': ['Calendario y medidas', 'कैलेंडर और माप'],
  'Muscle recovery & distribution': ['Recuperación y distribución', 'मांसपेशियों की रिकवरी और वितरण'],
  Connections: ['Conexiones', 'कनेक्शन'],
  Workouts: ['Entrenamientos', 'कसरत'],
  'All stats': ['Estadísticas', 'आँकड़े'],
  'Training journal': ['Diario', 'प्रशिक्षण डायरी'],
  'Muscle recovery': ['Recuperación', 'रिकवरी'],
  'Training review': ['Resumen', 'प्रशिक्षण समीक्षा'],
  'Finish workout': ['Finalizar', 'कसरत पूरी करें'],
  'Next exercise': ['Siguiente', 'अगला व्यायाम'],
  'Add set': ['Otra serie', 'सेट जोड़ें'],
  'Videos only': ['Con vídeo', 'केवल वीडियो'],
  'All guides': ['Guías', 'सभी गाइड'],
  Muscle: ['Músculo', 'मांसपेशी'],
  Equipment: ['Equipo', 'उपकरण'],
  Cardio: ['Cardio', 'कार्डियो'],
  'Set reminder': ['Programar', 'अनुस्मारक लगाएँ'],
  'Turn off': ['Desactivar', 'बंद करें'],
  'Import routines': ['Importar rutinas', 'दिनचर्या आयात करें'],
  'Export workout': ['Exportar', 'कसरत निर्यात करें'],
  'Back to my plan': ['Volver al plan', 'योजना पर वापस जाएँ'],
  'Workout saved': ['Guardado', 'कसरत सहेजी गई'],
  Save: ['Guardar', 'सहेजें'],
  'Save & start': ['Guardar e iniciar', 'सहेजें और शुरू करें'],
  'Add exercise': ['Añadir ejercicio', 'व्यायाम जोड़ें'],
  'Routine editor': ['Editar rutina', 'दिनचर्या संपादक'],
  'Rest complete': ['Descanso terminado', 'आराम पूरा हुआ'],
  'Ready to train? Open your next workout.': [
    '¿Listo para entrenar? Abre tu siguiente sesión.',
    'अपनी अगली कसरत शुरू करें।',
  ],
};
export function localize(language, key) {
  const translation = Object.prototype.hasOwnProperty.call(words, key) ? words[key] : null;
  return translation?.[language === 'es' ? 0 : language === 'hi' ? 1 : -1] || key;
}
export function useWords() {
  const { prefs } = useOnboarding();
  return (key) => (typeof key === 'string' ? localize(prefs.language, key) : key);
}
