import { useAuth } from '@clerk/expo';
import { Image } from 'expo-image';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, useProfile } from '@/lib/api';
import { birthdayRoute } from '@/onboarding/session';

// One gate in front of every signed-in screen. It decides between the welcome
// flow, onboarding and the tabs, and it never mistakes a failed request for a
// missing profile: a network error keeps the user here with a retry, because
// re-entering onboarding would discard the profile that already exists.

function Centered({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 items-center justify-center bg-[#FEFDFD] px-[26px]"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <StatusBar style="dark" />
      {children}
    </View>
  );
}

export function Gate({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const profile = useProfile();

  if (!isLoaded) {
    return (
      <Centered>
        <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 64, height: 73 }} contentFit="contain" />
        <Text accessibilityLiveRegion="polite" className="mt-4 text-base text-[#4A4A52]">Getting things ready…</Text>
      </Centered>
    );
  }

  if (!isSignedIn) return <Redirect href={birthdayRoute} />;

  if (profile.isPending) {
    return (
      <Centered>
        <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 64, height: 73 }} contentFit="contain" />
        <Text accessibilityLiveRegion="polite" className="mt-4 text-base text-[#4A4A52]">Loading your profile…</Text>
      </Centered>
    );
  }

  if (profile.isError) {
    // A signed-out token is the one failure that is not transient: it means the
    // session ended, so the sign-in flow is the right place, not a retry loop.
    if (profile.error instanceof ApiError && profile.error.status === 401) {
      return (
        <Centered>
          <Text accessibilityRole="header" className="text-center text-2xl font-bold text-black">Your session ended</Text>
          <Text className="mt-2 text-center text-base text-[#4A4A52]">Sign in again to carry on where you left off.</Text>
          <Pressable
            accessibilityRole="button"
            className="mt-6 min-h-[50px] w-full items-center justify-center rounded-[15px] bg-black"
            onPress={() => signOut()}
          >
            <Text className="text-base font-semibold text-white">Sign in again</Text>
          </Pressable>
        </Centered>
      );
    }
    return (
      <Centered>
        <Text accessibilityRole="header" className="text-center text-2xl font-bold text-black">Can’t reach your profile</Text>
        <Text className="mt-2 text-center text-base text-[#4A4A52]">Check your connection and try again.</Text>
        <Pressable
          accessibilityRole="button"
          className="mt-6 min-h-[50px] w-full items-center justify-center rounded-[15px] bg-black"
          onPress={() => { void profile.refetch(); }}
        >
          <Text className="text-base font-semibold text-white">Try again</Text>
        </Pressable>
      </Centered>
    );
  }

  // A row without its completion stamp means onboarding never finished, so the
  // onboarding flow resumes rather than showing an empty Home.
  if (!profile.data?.onboardingCompletedAt) return <Redirect href={birthdayRoute} />;

  return <>{children}</>;
}
