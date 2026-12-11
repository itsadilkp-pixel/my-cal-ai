import { useEffect } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useAnimatedValue } from './use-animated-value';

// A shared-macro ring. The arc is clamped to one turn: an over-target day fills
// the ring and keeps the number honest instead of wrapping past 100%, and a
// missing target or a value of 0 draws an empty ring rather than dividing by zero.

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function Ring({
  value,
  target,
  color,
  size = 64,
  thickness = 8,
  trackColor = '#EDEDEF',
  children,
  label,
}: {
  value: number;
  target: number | null;
  color: string;
  size?: number;
  thickness?: number;
  trackColor?: string;
  children?: React.ReactNode;
  label?: string;
}) {
  const progress = clampedProgress(value, target);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const sweep = useAnimatedValue(progress);

  useEffect(() => {
    Animated.timing(sweep, {
      toValue: progress,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, sweep]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={thickness} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={sweep.interpolate({
            inputRange: [0, 1],
            outputRange: [circumference, 0],
          })}
        />
      </Svg>
      {children}
    </View>
  );
}

/** The filled fraction of a target, clamped to [0, 1] and safe when unset. */
export function clampedProgress(value: number, target: number | null | undefined): number {
  if (!target || !Number.isFinite(target) || target <= 0) return 0;
  const safe = Number.isFinite(value) ? value : 0;
  return Math.min(1, Math.max(0, safe / target));
}
