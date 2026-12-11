import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gate } from '@/components/gate';

// Temporary. Part 5 replaces this with the camera scanner; the entry exists now
// so the tab bar is final while Home is built.
export default function ScanRoute() {
  const insets = useSafeAreaInsets();
  return (
    <Gate>
      <View className="flex-1 items-center justify-center bg-[#FEFDFD] px-[26px]" style={{ paddingTop: insets.top }}>
        <View className="h-16 w-16 items-center justify-center rounded-full border border-[#EDEDEF] bg-white">
          <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }} size={28} tintColor="#4A4A52" />
        </View>
        <Text accessibilityRole="header" className="mt-6 text-center text-2xl font-bold text-black">Scan a meal</Text>
        <Text className="mt-2 text-center text-base text-[#4A4A52]">The camera scanner arrives in the next update.</Text>
      </View>
    </Gate>
  );
}
