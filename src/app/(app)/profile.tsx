import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gate } from '@/components/gate';
import { useProfile } from '@/lib/api';
import { resetOnboarding } from '@/onboarding/session';

// Temporary. Part 5 replaces this with the real profile: account details, the
// legal links, feedback and confirmed account deletion. Sign-out must work now,
// because it is the only way back out of the tabs.
function ProfilePlaceholder() {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const profile = useProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function finishSignOut() {
    setError(false);
    setBusy(true);
    try {
      await signOut();
      // Nothing from this account may stay on the device.
      resetOnboarding();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-[#FEFDFD] px-[26px]" style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
      <Text accessibilityRole="header" className="text-2xl font-bold text-black">Profile</Text>
      <Text className="mt-1 text-base text-[#4A4A52]">{profile.data?.email ?? 'Signed in'}</Text>
      <View className="mt-6 rounded-2xl border border-[#EDEDEF] bg-white p-4">
        <Text className="text-sm text-[#4A4A52]">
          {profile.data?.timezone ? `Meals are counted in ${profile.data.timezone}` : 'Timezone not set'}
        </Text>
        <Text className="mt-2 text-sm text-[#4A4A52]">Account settings and legal pages arrive in the next update.</Text>
      </View>
      <View className="flex-1" />
      {error && <Text accessibilityLiveRegion="polite" className="text-[#9C2D27]">Sign-out didn’t finish. Try again.</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy, busy }}
        disabled={busy}
        onPress={finishSignOut}
        className="min-h-[50px] items-center justify-center rounded-[15px] bg-black"
      >
        {busy ? <ActivityIndicator color="#ffffff" /> : <Text className="text-base font-semibold text-white">Sign out</Text>}
      </Pressable>
    </View>
  );
}

export default function ProfileRoute() {
  return (
    <Gate>
      <ProfilePlaceholder />
    </Gate>
  );
}
