import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import type { SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const segmentCount = 4;
const surface = '#FEFDFD';

type OnboardingScreenProps = {
  progress: number;
  title?: string;
  subtitle?: string;
  cta?: string;
  onNext: () => void;
  disabled?: boolean;
  header?: ReactNode;
  children?: ReactNode;
};

export function OnboardingScreen({
  progress, title, subtitle, cta = 'Next', onNext, disabled = false, header, children,
}: OnboardingScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const fraction = Math.max(0, Math.min(1, progress));
  const filled = 1 + Math.floor(fraction * (segmentCount - 1));

  return (
    <View
      className="flex-1 bg-[#FEFDFD]"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom,
        paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <StatusBar style="dark" />
      <View className="mx-[26px] mt-1 min-h-6 flex-row items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={() => { if (router.canGoBack()) router.back(); }}
        >
          <SymbolView
            name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }}
            size={22}
            tintColor="#000000"
          />
        </Pressable>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Onboarding progress"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
          className="flex-1 flex-row justify-center gap-[6px]"
        >
          {Array.from({ length: segmentCount }, (_, index) => (
            <View
              key={index}
              className={`h-[5px] w-[34px] rounded-full ${index < filled ? 'bg-black' : 'bg-[#D9D9DA]'}`}
            />
          ))}
        </View>
        <View className="w-[22px]" />
      </View>
      {title && (
        <Text accessibilityRole="header" className="mx-[26px] mt-[26px] max-w-[290px] text-[32px] font-bold leading-[38px] text-black">
          {title}
        </Text>
      )}
      {subtitle && (
        <Text className="mx-[26px] mt-[6px] max-w-[264px] text-[17px] leading-[23px] text-[#4A4A52]">
          {subtitle}
        </Text>
      )}
      {header}
      <View className="flex-1">{children}</View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onNext}
        className={`mx-[26px] mb-4 min-h-[50px] items-center justify-center rounded-[15px] ${disabled ? 'bg-[#C8C8CC]' : 'bg-black active:opacity-90'}`}
      >
        <Text className="text-[16px] font-semibold text-white">{cta}</Text>
      </Pressable>
    </View>
  );
}

type SymbolNames = Extract<SymbolViewProps['name'], object>;
type AppleSymbol = NonNullable<SymbolNames['ios']>;
const materialIcons: Partial<Record<AppleSymbol, NonNullable<SymbolNames['android']>>> = {
  'chart.line.downtrend.xyaxis': 'trending_down',
  'chart.line.flattrend.xyaxis': 'trending_flat',
  'chart.line.uptrend.xyaxis': 'trending_up',
  sofa: 'chair',
  'figure.walk': 'directions_walk',
  dumbbell: 'fitness_center',
  'figure.run': 'directions_run',
  flame: 'local_fire_department',
  'fork.knife': 'restaurant',
  leaf: 'eco',
  carrot: 'nutrition',
};

type OptionCardProps = {
  title: string;
  subtitle?: string;
  icon?: AppleSymbol;
  glyph?: string;
  selected?: boolean;
  tall?: boolean;
  onPress: () => void;
};

export function OptionCard({ title, subtitle, icon, glyph, selected = false, tall = false, onPress }: OptionCardProps) {
  const materialIcon = icon && materialIcons[icon];

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-[14px] bg-white px-[22px] py-[13px]"
      style={{ minHeight: tall ? 96 : 70, borderWidth: selected ? 2 : 1,
        borderColor: selected ? '#000000' : '#EDEDEF' }}
    >
      {(icon || glyph) && (
        <View aria-hidden className={tall ? 'w-[48px]' : 'w-[32px]'}>
          {glyph ? (
            <Text className="text-[25px] text-black">{glyph}</Text>
          ) : (
            <SymbolView name={{ ios: icon, android: materialIcon, web: materialIcon }} size={22} tintColor="#000000" />
          )}
        </View>
      )}
      <View className="flex-1">
        <Text className="text-[16px] font-semibold text-black">{title}</Text>
        {subtitle && <Text className="text-[14px] text-[#6E6E78]">{subtitle}</Text>}
      </View>
      <View aria-hidden className={`h-6 w-6 items-center justify-center rounded-full ${selected ? 'bg-black' : ''}`}>
        {selected && (
          <SymbolView
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={13}
            tintColor="#FFFFFF"
          />
        )}
      </View>
    </Pressable>
  );
}

const tickHeight = 14;
const visibleTicks = 16;
const viewportHeight = tickHeight * visibleTicks;
const edgePadding = (viewportHeight - tickHeight) / 2;
const edgeOpacity = [1, 0.9, 0.72, 0.5, 0.3, 0.14];

type RulerPickerProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  increment: number;
  decimals?: number;
  unit: string;
  labelEvery?: number;
  labelDecimals?: number;
  note?: (value: number) => string | null;
};

export function RulerPicker({
  value, onChange, min, max, increment, decimals = 0, unit, labelEvery = 5, labelDecimals = 0, note,
}: RulerPickerProps) {
  const lastIndex = Math.round((max - min) / increment);
  const centerIndex = Math.max(0, Math.min(lastIndex, Math.round((max - value) / increment)));
  const scrollView = useRef<ScrollView>(null);
  const scrollIndex = useRef(centerIndex);
  const [initialOffset] = useState(() => ({ x: 0, y: centerIndex * tickHeight }));

  const valueAt = (index: number) => Number((max - index * increment).toFixed(10));
  const current = valueAt(centerIndex);
  const warning = note?.(current);

  useEffect(() => {
    if (scrollIndex.current !== centerIndex) {
      scrollIndex.current = centerIndex;
      scrollView.current?.scrollTo({ y: centerIndex * tickHeight, animated: false });
    }
  }, [centerIndex]);

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const index = Math.max(0, Math.min(lastIndex, Math.round(event.nativeEvent.contentOffset.y / tickHeight)));
    if (scrollIndex.current !== index) {
      scrollIndex.current = index;
      onChange(valueAt(index));
    }
  }

  function adjust(action: string) {
    const index = centerIndex + (action === 'increment' ? -1 : 1);
    if (index >= 0 && index <= lastIndex) onChange(valueAt(index));
  }

  return (
    <View className="items-center">
      <View aria-hidden className="flex-row items-baseline gap-2">
        <Text className="text-[42px] font-bold leading-[46px] text-black">{current.toFixed(decimals)}</Text>
        <Text className="text-[17px] text-[#6E6E78]">{unit}</Text>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={unit}
        accessibilityValue={{ text: `${current.toFixed(decimals)} ${unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => adjust(nativeEvent.actionName)}
        className="w-full overflow-hidden"
        style={{ height: viewportHeight }}
      >
        <ScrollView
          ref={scrollView}
          nestedScrollEnabled
          bounces={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          snapToInterval={tickHeight}
          decelerationRate="fast"
          scrollEventThrottle={16}
          contentOffset={initialOffset}
          contentContainerStyle={{ paddingVertical: edgePadding }}
          onScroll={onScroll}
        >
          {Array.from({ length: lastIndex + 1 }, (_, index) => {
            const major = index % labelEvery === 0;
            return (
              <View key={index} className="items-center justify-center" style={{ height: tickHeight }}>
                <View style={major ? styles.majorTick : styles.minorTick} />
                {major && Math.abs(index - centerIndex) > 1 && (
                  <Text className="absolute left-1/2 ml-[24px] text-[11px] text-[#6E6E78]">
                    {valueAt(index).toFixed(labelDecimals)}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {edgeOpacity.map((opacity, index) => (
            <View key={index}>
              <View style={[styles.fade, { top: index * tickHeight, opacity }]} />
              <View style={[styles.fade, { top: viewportHeight - (index + 1) * tickHeight, opacity }]} />
            </View>
          ))}
          <View style={styles.indicator} />
          <View style={styles.dot} />
          <Text style={styles.centerLabel}>{current.toFixed(decimals)}</Text>
        </View>
      </View>
      {warning && (
        <Text accessibilityLiveRegion="polite" className="mx-[26px] mt-2 text-center text-[14px] text-[#8A6D2F]">
          {warning}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  majorTick: { width: 26, height: 2, backgroundColor: '#C9C9CE' },
  minorTick: { width: 18, height: 1.5, backgroundColor: '#DEDEE2' },
  fade: { position: 'absolute', left: 0, right: 0, height: tickHeight, backgroundColor: surface },
  indicator: { position: 'absolute', top: viewportHeight / 2 - 1, alignSelf: 'center',
    width: 174, height: 2, backgroundColor: '#000000' },
  dot: { position: 'absolute', top: viewportHeight / 2 - 13, alignSelf: 'center',
    width: 26, height: 26, borderRadius: 13, backgroundColor: '#000000' },
  centerLabel: { position: 'absolute', top: viewportHeight / 2 - 10, left: '50%', marginLeft: 94,
    color: '#000000', fontWeight: 'bold', fontSize: 16, lineHeight: 20 },
});
