import { useAuth, useClerk } from '@clerk/expo';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resetOnboarding } from '@/onboarding/session';
import { draft } from '@/onboarding/steps';

export default function HomeScreen() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { signOut } = useClerk();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const inProgress = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (isLoaded && !isSignedIn) return <Redirect href="/" />;
  if (!isLoaded) return (
    <View className="flex-1 items-center justify-center bg-[#FEFDFD]">
      <ActivityIndicator accessibilityLabel="Checking your session" color="#000000" />
    </View>
  );

  async function finishSignOut() {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError(false);
    try {
      resetOnboarding();
      await signOut();
      router.replace('/');
    } catch {
      setError(true);
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 justify-center gap-4 bg-[#FEFDFD] px-[26px]"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Text accessibilityRole="header" className="text-[32px] font-bold text-black">Home</Text>
      <Text className="text-base text-[#4A4A52]">Signed in as {userId}</Text>
      {draft.plan && (
        <Text className="text-base text-[#4A4A52]">
          Local preview target: {draft.plan.calories.toLocaleString('en-US')} calories per day
        </Text>
      )}
      {error && <Text accessibilityLiveRegion="polite" className="text-[#9C2D27]">Sign-out didn’t finish. Try again.</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy}
        onPress={finishSignOut} className="min-h-[50px] items-center justify-center rounded-[15px] bg-black">
        <Text className="text-base font-semibold text-white">{busy ? 'Signing out…' : 'Sign out'}</Text>
      </Pressable>
    </View>
  );
}
