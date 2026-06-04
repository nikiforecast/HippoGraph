import {useSharedValue, useAnimatedStyle, withTiming} from 'react-native-reanimated';

const HOVER_SCALE = 1.04;
const PRESS_SCALE = 0.97;
const DURATION_MS = 150;

export function useInteractiveScale() {
  const scale = useSharedValue(1);
  const hovered = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return {
    animatedStyle,
    onHoverIn: () => {
      hovered.value = true;
      scale.value = withTiming(HOVER_SCALE, {duration: DURATION_MS});
    },
    onHoverOut: () => {
      hovered.value = false;
      scale.value = withTiming(1, {duration: DURATION_MS});
    },
    onPressIn: () => {
      scale.value = withTiming(PRESS_SCALE, {duration: DURATION_MS * 0.75});
    },
    onPressOut: () => {
      scale.value = withTiming(hovered.value ? HOVER_SCALE : 1, {
        duration: DURATION_MS,
      });
    },
  };
}
