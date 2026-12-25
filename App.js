import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Lexend_300Light, Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold, Lexend_900Black } from '@expo-google-fonts/lexend';
import AppNavigator from './src/navigation/AppNavigator';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

  import { initializeExerciseDB } from './src/services/exerciseDbService';

  export default function App() {
    const [fontsLoaded] = useFonts({
      Lexend_300Light,
      Lexend_400Regular,
      Lexend_500Medium,
      Lexend_600SemiBold,
      Lexend_700Bold,
      Lexend_900Black,
    });

    React.useEffect(() => {
        // Pre-warm the ExerciseDB cache in the background
        initializeExerciseDB();
    }, []);

    if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedApp />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar barStyle={theme.statusBarStyle} backgroundColor={theme.tabBarBg} />
      <AppNavigator />
    </>
  );
}
