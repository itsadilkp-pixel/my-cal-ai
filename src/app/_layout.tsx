import '@/global.css';
import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '@clerk/expo/token-cache';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { OnboardingAuthContext } from '@/onboarding/session';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function AuthenticatedRoutes() {
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <OnboardingAuthContext.Provider value={isLoaded ? Boolean(isSignedIn) : undefined}>
      <Stack screenOptions={{ headerShown: false }} />
    </OnboardingAuthContext.Provider>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  if (!publishableKey || !/^pk_(test|live)_/.test(publishableKey)) {
    return (
      <View className="flex-1 items-center justify-center bg-[#FEFDFD] px-6">
        <Text accessibilityRole="header" className="text-center text-2xl font-bold text-black">
          Sign-in setup is incomplete
        </Text>
        <Text className="mt-2 text-center text-[#4A4A52]">
          Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY and restart Expo.
        </Text>
      </View>
    );
  }

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <AuthenticatedRoutes />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
