import { useState } from 'react';
import { Animated } from 'react-native';

/**
 * An `Animated.Value` created once and kept in state, so rendering may read it.
 * `useRef(new Animated.Value(…)).current` reads a ref during render, which the
 * React Compiler rejects; the initialiser here runs a single time.
 */
export function useAnimatedValue(initialValue: number) {
  const [value] = useState(() => new Animated.Value(initialValue));
  return value;
}
