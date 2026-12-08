import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function showStagingAlert(message: string) {
  const title = 'Coming in Part 2';

  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  // Part 2 wires onboarding, sign-in, and the signed-in redirect.
  return (
    <ScrollView
      className="flex-1 bg-[#FEFDFD]"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 20 }}
    >
      <StatusBar style="dark" />
      <View className="mt-[22px] flex-row items-center justify-center gap-[10px]">
        <Image
          source={require('@/assets/images/logo-mark.png')}
          style={{ width: 41, height: 47, marginBottom: 8 }}
          contentFit="contain"
        />
        <Text className="text-[32px] font-bold text-black">Bulky AI</Text>
      </View>
      <View className="mt-[13px] items-center">
        <Image
          source={require('@/assets/images/phone-mockup.png')}
          style={{ width: 231, height: 455 }}
          contentFit="contain"
        />
      </View>
      <View className="items-center self-center w-full max-w-[460px] px-[26px]">
        <Text
          accessibilityRole="header"
          className="mt-[14px] w-[265px] text-center text-[32px] font-bold leading-[37px] tracking-[-0.4px] text-black"
        >
          Calorie tracking made easy
        </Text>
        <Pressable
          accessibilityRole="button"
          className="mt-[17px] h-[48px] w-full flex-row items-center justify-center rounded-full bg-black active:opacity-90"
          onPress={() => showStagingAlert('Onboarding will be available in the next build.')}
        >
          <Text className="text-[16px] font-bold tracking-[-0.4px] text-white">Get Started</Text>
          <Text accessible={false} className="absolute right-[22px] text-[24px] text-white">→</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => showStagingAlert('Sign-in will be available in the next build.')}
        >
          <Text className="mt-[13px] text-center text-[15px] tracking-[-0.5px] text-[#262626]">
            Already have an account? <Text className="font-bold text-black">Sign In</Text>
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
