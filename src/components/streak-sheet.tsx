import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAnimatedValue } from './use-animated-value';

// The streak sheet. The backdrop fades while the panel rises. The backdrop is a
// plain view, so it can animate during mount; the panel stays mounted until the
// fade ends, so nothing is reported as closed half-dismissed.

const OPEN_MS = 240;
const CLOSE_MS = 180;

export type StreakDay = { date: string; completed: boolean };

export function StreakSheet({
  visible,
  onClose,
  streak,
  days,
  title = 'Your streak',
}: {
  visible: boolean;
  onClose: () => void;
  streak: number;
  days: StreakDay[];
  title?: string;
}) {
  const insets = useSafeAreaInsets();
  const fade = useAnimatedValue(visible ? 1 : 0);
  const rise = useAnimatedValue(visible ? 0 : 24);

  useEffect(() => {
    if (visible) {
      fade.setValue(0);
      rise.setValue(24);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: OPEN_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(rise, { toValue: 0, duration: OPEN_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      return;
    }
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: CLOSE_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 24, duration: CLOSE_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fade, rise, visible]);

  // Rendered only while a caller asks for it, so the platform sheet, its backdrop
  // and its whole subtree stay out of the tree when nobody opened it.
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View className="absolute inset-0 justify-end">
        <Animated.View
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.3)', opacity: fade }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close the streak sheet"
            className="flex-1"
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          style={{ transform: [{ translateY: rise }], paddingBottom: insets.bottom + 16 }}
          className="rounded-t-[26px] bg-[#FEFDFD] px-[26px] pt-5"
        >
          <View className="flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-xl font-bold text-black">{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={18} tintColor="#4A4A52" />
            </Pressable>
          </View>
          <View className="mt-4 flex-row items-center gap-3 rounded-2xl border border-[#EDEDEF] bg-white p-4">
            <SymbolView name={{ ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' }} size={28} tintColor="#F4685C" />
            <View>
              <Text className="text-[28px] font-bold text-black">{streak}</Text>
              <Text className="text-sm text-[#4A4A52]">{streak === 1 ? 'day in a row' : 'days in a row'}</Text>
            </View>
          </View>
          <View className="mt-5 flex-row flex-wrap gap-2">
            {days.map(({ date, completed }) => (
              <View
                key={date}
                accessible
                accessibilityLabel={`${date} ${completed ? 'completed' : 'missed'}`}
                className={`h-9 w-9 items-center justify-center rounded-full ${completed ? 'bg-black' : 'border border-[#EDEDEF] bg-white'}`}
              >
                <Text className={`text-xs font-semibold ${completed ? 'text-white' : 'text-[#4A4A52]'}`}>
                  {date.slice(-2)}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
