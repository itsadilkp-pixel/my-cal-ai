import { useAuth, useSSO } from '@clerk/expo';
import { makeRedirectUri } from 'expo-auth-session';
import { Image } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSaveProfile } from '@/lib/api';
import { hasOnboardingAgreement } from '@/onboarding/session';
import { draft } from '@/onboarding/steps';

export default function SignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isLoaded, isSignedIn } = useAuth();
  const { startSSOFlow } = useSSO();
  const save = useSaveProfile();
  const inProgress = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const hasPlan = Boolean(draft.plan && hasOnboardingAgreement());

  if (isLoaded && isSignedIn && !hasPlan && !busy) return <Redirect href="/home" />;

  async function continueWithGoogle() {
    if (!isLoaded || inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError(undefined);
    let activated = Boolean(isSignedIn);

    try {
      if (!activated) {
        const result = await startSSOFlow({
          strategy: 'oauth_google',
          redirectUrl: makeRedirectUri({ scheme: 'bulkyai', path: 'sso-callback' }),
        });
        if (result.authSessionResult?.type === 'cancel' || result.authSessionResult?.type === 'dismiss') {
          return;
        }
        if (!result.createdSessionId || !result.setActive) {
          setError(result.signUp?.status === 'missing_requirements'
            ? 'Google sign-in needs more information. Try a different Google account.'
            : 'Google sign-in didn’t finish. Try again.');
          return;
        }
        await result.setActive({ session: result.createdSessionId });
        activated = true;
      }

      if (draft.plan && hasOnboardingAgreement()) await save.mutateAsync();
      router.replace('/home');
    } catch {
      setError(activated ? 'We couldn’t save your plan. Try again.' : 'Google sign-in is unavailable. Try again.');
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  }

  return (
    <View className="flex-1 bg-[#FEFDFD]" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <StatusBar style="dark" />
      <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}
        onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}
        className="mx-[26px] mt-2 self-start">
        <SymbolView name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }} size={22} tintColor="#000000" />
      </Pressable>
      <ScrollView contentContainerClassName="flex-grow items-center justify-center px-[26px] py-8">
        <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 62, height: 72 }} contentFit="contain" />
        <Text accessibilityRole="header" className="mt-4 text-center text-[32px] font-bold text-black">
          {hasPlan ? 'Save your plan' : 'Sign in to Bulky AI'}
        </Text>
        <Text className="mt-2 text-center text-base text-[#4A4A52]">
          {hasPlan ? 'Sign in to continue with your preview.' : 'Continue with your Google account.'}
        </Text>
      </ScrollView>
      <View className="mx-[26px] gap-3 pb-4">
        {error && <Text accessibilityLiveRegion="polite" className="text-[#9C2D27]">{error}</Text>}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy || !isLoaded, busy }}
          disabled={busy || !isLoaded}
          onPress={continueWithGoogle}
          className="min-h-[50px] flex-row items-center justify-center gap-3 rounded-[15px] border border-[#747775] bg-white px-4"
        >
          {busy ? <ActivityIndicator color="#000000" /> : (
            <>
              {!isSignedIn && <Image source={require('@/assets/images/google-g.svg')} style={{ width: 19, height: 19 }} />}
              <Text className="text-base font-semibold text-black">
                {isSignedIn ? 'Try saving again' : 'Continue with Google'}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}
