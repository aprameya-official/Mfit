import CountryField from '../components/CountryField';
import {Page as CountryPage} from '../training/ui';
import { TabGlyph } from '../training/Motion';
import Diary from '../nutrition/Diary';
import { FoodProgress, Milestones } from '../nutrition/Progress';
import { FoodSettings, Groups } from '../nutrition/Settings';
import { NutritionSetup } from '../nutrition/Setup';
import { FoodDetail, LogFood } from '../nutrition/Food';
import Scan from '../nutrition/Scan';
import { useWords } from '../training/language';
import Rotation from '../training/Rotation';
import Coach from '../training/Coach';
import Journal from '../training/Journal';
import Exchange from '../training/Exchange';
import ConfirmDetails from '../training/ConfirmDetails';
import Ready from '../training/Ready';
import Recovery from '../training/Recovery';
import { Exercises, Detail } from '../training/Exercises';

import { Plan, Settings } from '../training/Plan';
import { Library, Program, Routine } from '../training/Library';
import Trends from '../training/Trends';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator, CardStyleInterpolators } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { AccountSync } from '../sync/AccountSync';
import { OnboardingProvider, useOnboarding } from '../context/OnboardingContext';
import { WorkoutLogProvider } from '../context/WorkoutLogContext';
import { FoodLogProvider } from '../context/FoodLogContext';
import { PhysiqueProvider } from '../context/PhysiqueContext';
import { useAuth } from '../context/AuthContext';

// Auth
import SplashScreen from '../screens/SplashScreen';
import SignUpScreen from '../screens/SignUpScreen';
import LoginScreen from '../screens/LoginScreen';

// New Onboarding (24 screens)
import WelcomeScreen from '../screens/onboarding/WelcomeScreen';
import GenderScreen from '../screens/onboarding/GenderScreen';
import ExperienceScreen from '../screens/onboarding/ExperienceScreen';
import WorkoutFrequencyScreen from '../screens/onboarding/WorkoutFrequencyScreen';
import FitnessGoalScreen from '../screens/onboarding/FitnessGoalScreen';
import WorkoutLocationScreen from '../screens/onboarding/WorkoutLocationScreen';
import FocusAreasScreen from '../screens/onboarding/FocusAreasScreen';
import MotivationalScreen from '../screens/onboarding/MotivationalScreen';
import HealthConnectScreen from '../screens/onboarding/HealthConnectScreen';
import AgeScreen from '../screens/onboarding/AgeScreen';
import HeightScreen from '../screens/onboarding/HeightScreen';
import WeightScreen from '../screens/onboarding/WeightScreen';
import GoalWeightScreen from '../screens/onboarding/GoalWeightScreen';
import DietaryPreferenceScreen from '../screens/onboarding/DietaryPreferenceScreen';
import FoodAllergiesScreen from '../screens/onboarding/FoodAllergiesScreen';
import PredictionScreen from '../screens/onboarding/PredictionScreen';
import WorkoutDaysScreen from '../screens/onboarding/WorkoutDaysScreen';
import WorkoutDurationScreen from '../screens/onboarding/WorkoutDurationScreen';
import PlanTypeScreen from '../screens/onboarding/PlanTypeScreen';
import SocialProofScreen from '../screens/onboarding/SocialProofScreen';
import MotivationalQuestion1 from '../screens/onboarding/MotivationalQuestion1';
import MotivationalQuestion2 from '../screens/onboarding/MotivationalQuestion2';
import ReviewsScreen from '../screens/onboarding/ReviewsScreen';
import AIGeneratingScreen from '../screens/onboarding/AIGeneratingScreen';
import PlanReadyScreen from '../screens/onboarding/PlanReadyScreen';
import ReminderScreen from '../screens/onboarding/ReminderScreen';

// Main App
import DashboardScreen from '../screens/DashboardScreen';
import ExerciseLibraryScreen from '../screens/ExerciseLibraryScreen';
import WorkoutDetailsScreen from '../screens/WorkoutDetailsScreen';
import ActiveSessionScreen from '../screens/ActiveSessionScreen';
import WorkoutSuccessScreen from '../screens/WorkoutSuccessScreen';
import FoodScannerScreen from '../screens/FoodScannerScreen';
import NutritionalAnalysisScreen from '../screens/NutritionalAnalysisScreen';
import NutritionPlanScreen from '../screens/NutritionPlanScreen';
import ProgressScreen from '../screens/ProgressScreen';
import ProfileScreen from '../screens/ProfileScreen';
import GoalSelectionScreen from '../screens/GoalSelectionScreen';
import DietaryPreferencesScreen from '../screens/DietaryPreferencesScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ConnectedDevicesScreen from '../screens/ConnectedDevicesScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import ContactUsScreen from '../screens/ContactUsScreen';

import FoodSearchScreen from '../screens/FoodSearchScreen';
import WaterLoggingScreen from '../screens/WaterLoggingScreen';
import WeightLoggingScreen from '../screens/WeightLoggingScreen';
import PhysiqueScannerScreen from '../screens/PhysiqueScannerScreen';
import PhysiqueAnalysisScreen from '../screens/PhysiqueAnalysisScreen';
import FastWorkoutScreen from '../screens/FastWorkoutScreen';

const AuthStackNav = createStackNavigator();
const OnboardingStackNav = createStackNavigator();
const AppStackNav = createStackNavigator();
const Tab = createBottomTabNavigator();

const tabConfig = {
  Home: { icon: 'calendar', iconOutline: 'calendar-outline' },
  Exercises: { icon: 'barbell', iconOutline: 'barbell-outline' },
  Account: { icon: 'person', iconOutline: 'person-outline' },
  Progress: { icon: 'stats-chart', iconOutline: 'stats-chart-outline' },
  Fuel: { icon: 'restaurant', iconOutline: 'restaurant-outline' },
};

function DashboardTabs() {
  const tr = useWords();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const cfg = tabConfig[route.name];
          return (
            <TabGlyph focused={focused} icon={focused ? cfg.icon : cfg.iconOutline} color={color} />
          );
        },
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: theme.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          height: 66 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 12,
        },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.tabBarInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: 'Manrope_700Bold',
          letterSpacing: 0.2,
          marginTop: 3,
        },
      })}
    >
      <Tab.Screen name="Home" component={Plan} options={{ title: tr('Today') }} />
      <Tab.Screen name="Fuel" component={Diary} options={{ title: tr('Nutrition') }} />
      <Tab.Screen name="Progress" component={Trends} options={{ title: tr('Progress') }} />
      <Tab.Screen name="Exercises" component={Exercises} options={{ title: tr('Train') }} />
      <Tab.Screen name="Account" component={ProfileScreen} options={{ title: tr('Profile') }} />
    </Tab.Navigator>
  );
}

function AuthStack() {
  const { theme } = useTheme();
  return (
    <AuthStackNav.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { height: '100%', backgroundColor: theme.navCardBg },
        headerStyle: { backgroundColor: theme.navCardBg },
        headerTintColor: theme.textPrimary,
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
      }}
    >
      <AuthStackNav.Screen name="Splash" component={SplashScreen} />
      <AuthStackNav.Screen name="OnboardingWelcome" component={WelcomeScreen} />
      <AuthStackNav.Screen name="SignUp" component={SignUpScreen} />
      <AuthStackNav.Screen name="Login" component={LoginScreen} />
    </AuthStackNav.Navigator>
  );
}

function OnboardingStack() {
  const { prefs } = useOnboarding();
  const { theme } = useTheme();

  return (
    <OnboardingStackNav.Navigator
      initialRouteName={prefs.lastOnboardingScreen || 'OnboardingGender'}
      screenOptions={{
        headerShown: false,
        cardStyle: { height: '100%', backgroundColor: theme.navCardBg },
        headerStyle: { backgroundColor: theme.navCardBg },
        headerTintColor: theme.textPrimary,
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
      }}
    >
      <OnboardingStackNav.Screen name="OnboardingGender" component={GenderScreen} />
      <OnboardingStackNav.Screen name="OnboardingExperience" component={ExperienceScreen} />
      <OnboardingStackNav.Screen name="OnboardingFrequency" component={WorkoutFrequencyScreen} />
      <OnboardingStackNav.Screen name="OnboardingGoal" component={FitnessGoalScreen} />
      <OnboardingStackNav.Screen name="OnboardingLocation" component={WorkoutLocationScreen} />
      <OnboardingStackNav.Screen name="OnboardingFocusAreas" component={FocusAreasScreen} />
      <OnboardingStackNav.Screen name="OnboardingMotivational" component={MotivationalScreen} />
      <OnboardingStackNav.Screen name="OnboardingHealthConnect" component={HealthConnectScreen} />
      <OnboardingStackNav.Screen name="OnboardingAge" component={AgeScreen} />
      <OnboardingStackNav.Screen name="OnboardingHeight" component={HeightScreen} />
      <OnboardingStackNav.Screen name="OnboardingWeight" component={WeightScreen} />
      <OnboardingStackNav.Screen name="ConfirmDetails" component={ConfirmDetails} />
      <OnboardingStackNav.Screen name="OnboardingGoalWeight" component={GoalWeightScreen} />
      <OnboardingStackNav.Screen name="OnboardingDietary" component={DietaryPreferenceScreen} />
      <OnboardingStackNav.Screen name="OnboardingAllergies" component={FoodAllergiesScreen} />
      <OnboardingStackNav.Screen name="OnboardingPrediction" component={PredictionScreen} />
      <OnboardingStackNav.Screen name="OnboardingWorkoutDays" component={WorkoutDaysScreen} />
      <OnboardingStackNav.Screen name="OnboardingDuration" component={WorkoutDurationScreen} />
      <OnboardingStackNav.Screen name="OnboardingNutrition" component={NutritionSetup} />
      <OnboardingStackNav.Screen name="Ready" component={Ready} />
      <OnboardingStackNav.Screen name="OnboardingPlanType" component={PlanTypeScreen} />
      <OnboardingStackNav.Screen name="OnboardingSocialProof" component={SocialProofScreen} />
      <OnboardingStackNav.Screen name="OnboardingMotivation1" component={MotivationalQuestion1} />
      <OnboardingStackNav.Screen name="OnboardingMotivation2" component={MotivationalQuestion2} />
      <OnboardingStackNav.Screen name="OnboardingReviews" component={ReviewsScreen} />
      <OnboardingStackNav.Screen name="OnboardingAIGenerating" component={AIGeneratingScreen} />
      <OnboardingStackNav.Screen name="OnboardingPlanReady" component={PlanReadyScreen} />
      <OnboardingStackNav.Screen name="OnboardingReminder" component={ReminderScreen} />
    </OnboardingStackNav.Navigator>
  );
}

function AppStack() {
  const { theme } = useTheme();
  return (
    <AppStackNav.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { height: '100%', backgroundColor: theme.navCardBg },
        headerStyle: { backgroundColor: theme.navCardBg },
        headerTintColor: theme.textPrimary,
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitleStyle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
      }}
    >
      <AppStackNav.Screen name="Dashboard" component={DashboardTabs} />
      <AppStackNav.Screen name="Exchange" component={Exchange} />
      <AppStackNav.Screen name="Rotation" component={Rotation} />
      <AppStackNav.Screen name="Coach" component={Coach} />
      <AppStackNav.Screen name="Journal" component={Journal} />
      <AppStackNav.Screen name="Recovery" component={Recovery} />
      <AppStackNav.Screen name="Targets" component={NutritionSetup} />
      <AppStackNav.Screen name="FuelSetup" component={NutritionSetup} />
      <AppStackNav.Screen name="FoodProgress" component={FoodProgress} />
      <AppStackNav.Screen name="Milestones" component={Milestones} />
      <AppStackNav.Screen name="FoodSettings" component={FoodSettings} />
      <AppStackNav.Screen name="Groups" component={Groups} />
      <AppStackNav.Screen name="LogFood" component={LogFood} />
      <AppStackNav.Screen name="FoodDetail" component={FoodDetail} />
      <AppStackNav.Screen name="MealScan" component={Scan} />
      <AppStackNav.Screen name="Diet" component={Diary} />
      <AppStackNav.Screen name="Workout" component={Library} options={{ headerShown: false }} />
      <AppStackNav.Screen
        name="MealPlan"
        component={NutritionPlanScreen}
        options={{ headerShown: true, title: 'Nutrition' }}
      />
      <AppStackNav.Screen name="Program" component={Program} />
      <AppStackNav.Screen name="Routine" component={Routine} />
      <AppStackNav.Screen name="PlanSettings" component={Settings} />
      <AppStackNav.Screen
        name="Overview"
        component={DashboardScreen}
        options={{ headerShown: true, title: 'Today' }}
      />
      <AppStackNav.Screen
        name="Stats"
        component={ProgressScreen}
        options={{ headerShown: true, title: 'Analytics' }}
      />
      <AppStackNav.Screen name="WorkoutDetails" component={WorkoutDetailsScreen} />
      <AppStackNav.Screen name="ActiveSession" component={ActiveSessionScreen} />
      <AppStackNav.Screen name="WorkoutSuccess" component={WorkoutSuccessScreen} />
      <AppStackNav.Screen name="FoodScanner" component={FoodScannerScreen} />
      <AppStackNav.Screen name="NutritionalAnalysis" component={NutritionalAnalysisScreen} />
      <AppStackNav.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
      <AppStackNav.Screen name="NutritionPlan" component={NutritionPlanScreen} />
      <AppStackNav.Screen name="FoodSearch" component={FoodSearchScreen} />
      <AppStackNav.Screen name="FastWorkout" component={FastWorkoutScreen} />
      <AppStackNav.Screen name="CustomWorkout" component={Routine} />
      <AppStackNav.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ headerShown: true, title: 'Profile' }}
      />
      <AppStackNav.Screen
        name="ExerciseDetail"
        component={Detail}
        options={{
          presentation: 'transparentModal',
          cardStyle: { backgroundColor: 'transparent' },
          cardStyleInterpolator: CardStyleInterpolators.forVerticalIOS,
        }}
      />
      <AppStackNav.Screen name="WaterLogging" component={WaterLoggingScreen} />
      <AppStackNav.Screen name="WeightLogging" component={WeightLoggingScreen} />
      <AppStackNav.Screen name="PhysiqueScanner" component={PhysiqueScannerScreen} />
      <AppStackNav.Screen name="PhysiqueAnalysis" component={PhysiqueAnalysisScreen} />

      {/* Profile Settings Screens */}
      <AppStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <AppStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <AppStackNav.Screen name="GoalSelection" component={GoalSelectionScreen} />
      <AppStackNav.Screen name="DietaryPreferences" component={DietaryPreferencesScreen} />
      <AppStackNav.Screen name="ConnectedDevices" component={ConnectedDevicesScreen} />
      <AppStackNav.Screen name="HelpCenter" component={HelpCenterScreen} />
      <AppStackNav.Screen name="ContactUs" component={ContactUsScreen} />

      {/* Allow navigation back to plan generation from Dashboard */}
      <AppStackNav.Screen name="OnboardingPlanType" component={PlanTypeScreen} />
      <AppStackNav.Screen name="OnboardingSocialProof" component={SocialProofScreen} />
      <AppStackNav.Screen name="OnboardingMotivation1" component={MotivationalQuestion1} />
      <AppStackNav.Screen name="OnboardingMotivation2" component={MotivationalQuestion2} />
      <AppStackNav.Screen name="OnboardingReviews" component={ReviewsScreen} />
      <AppStackNav.Screen name="OnboardingAIGenerating" component={AIGeneratingScreen} />
      <AppStackNav.Screen name="OnboardingPlanReady" component={PlanReadyScreen} />
      <AppStackNav.Screen name="OnboardingReminder" component={ReminderScreen} />
    </AppStackNav.Navigator>
  );
}

function NavContent() {
  const { currentUser, hasCompletedOnboarding } = useAuth();
  const { isLoaded,prefs,updatePrefs } = useOnboarding();

  if (!isLoaded) return null;
  if(currentUser&&!hasCompletedOnboarding&&!prefs.country)return <CountryPage title="Make MFIT yours"><CountryField value="" onChange={country=>updatePrefs({country})}/></CountryPage>;

  return (
    <NavigationContainer>
      {!currentUser ? <AuthStack /> : !hasCompletedOnboarding ? <OnboardingStack /> : <AppStack />}
    </NavigationContainer>
  );
}

export default function AppNavigator() {
  const { currentUser } = useAuth();
  return (
    <OnboardingProvider key={currentUser?.uid || 'out'}>
      <WorkoutLogProvider>
        <FoodLogProvider>
          <PhysiqueProvider>
            <AccountSync><NavContent /></AccountSync>
          </PhysiqueProvider>
        </FoodLogProvider>
      </WorkoutLogProvider>
    </OnboardingProvider>
  );
}
