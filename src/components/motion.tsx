import { type PropsWithChildren, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  type PressableProps,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { useTheme } from "react-native-paper";
import { haptic } from "@/lib/haptics";

const native = Platform.OS !== "web";

/** Respeita a preferência do sistema por menos movimento. */
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => (reduceMotion = v))
  .catch(() => {});

/** Entrada suave (fade + deslize). Use `index` para escalonar listas. */
export function FadeIn({
  children,
  index = 0,
  delay = 0,
  from = 12,
  style,
}: PropsWithChildren<{ index?: number; delay?: number; from?: number; style?: ViewStyle }>) {
  const progress = useState(() => new Animated.Value(reduceMotion ? 1 : 0))[0];
  useEffect(() => {
    if (reduceMotion) return;
    Animated.timing(progress, {
      toValue: 1,
      duration: 380,
      delay: delay + Math.min(index, 12) * 45,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  }, [progress, delay, index]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Área tocável com "afundamento" ao pressionar e elevação no hover (web).
 * Não use botões dentro dela: no web ela já é um <button>.
 */
export function PressableScale({
  children,
  onPress,
  style,
  scaleTo = 0.97,
  hoverLift = true,
  ...rest
}: PropsWithChildren<Omit<PressableProps, "style" | "children"> & { style?: ViewStyle; scaleTo?: number; hoverLift?: boolean }>) {
  const scale = useState(() => new Animated.Value(1))[0];
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: native, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable
      {...rest}
      onPress={(e) => {
        haptic.tap();
        onPress?.(e);
      }}
      onPressIn={() => to(scaleTo)}
      onPressOut={() => to(1)}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          Platform.OS === "web" ? ({ cursor: "pointer", transition: "transform 160ms ease, box-shadow 160ms ease" } as ViewStyle) : null,
          hovered && hoverLift ? ({ transform: [{ translateY: -3 }] } as ViewStyle) : null,
        ];
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Pequeno "pulo" sempre que `value` muda (placares, contadores). */
export function Bump({ value, children, style }: PropsWithChildren<{ value: unknown; style?: ViewStyle }>) {
  const scale = useState(() => new Animated.Value(1))[0];
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduceMotion) return;
    scale.setValue(1.25);
    Animated.spring(scale, { toValue: 1, useNativeDriver: native, speed: 18, bounciness: 14 }).start();
  }, [value, scale]);
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Bloco cinza pulsante para estados de carregamento. */
export function Skeleton({ width = "100%", height = 16, radius = 8, style }: { width?: ViewStyle["width"]; height?: number; radius?: number; style?: ViewStyle }) {
  const theme = useTheme();
  const opacity = useState(() => new Animated.Value(0.45))[0];
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: native }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radius, backgroundColor: theme.colors.surfaceVariant, opacity }, style]}
    />
  );
}

/** Lista de cartões fantasmas enquanto os dados carregam. */
export function SkeletonCards({ count = 4, height = 96, columns = 1 }: { count?: number; height?: number; columns?: number }) {
  return (
    <View style={styles.grid} accessibilityLabel="Carregando" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, padding: 6 }}>
          <Skeleton height={height} radius={18} />
        </View>
      ))}
    </View>
  );
}

const CONFETTI_COLORS = ["#C9A227", "#5FD38D", "#1B7A43", "#FFFFFF", "#E9C349", "#2E9E5B"];

/** Chuva de confete (comemoração de título). Some sozinha. */
export function Confetti({ pieces = 36 }: { pieces?: number }) {
  const { width, height } = useWindowDimensions();
  const [items] = useState(() =>
    Array.from({ length: pieces }, (_, i) => ({
      x: Math.random(),
      drift: (Math.random() - 0.5) * 120,
      delay: Math.random() * 500,
      size: 6 + Math.random() * 6,
      spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      progress: new Animated.Value(0),
    })),
  );

  useEffect(() => {
    if (reduceMotion) return;
    Animated.parallel(
      items.map((p) =>
        Animated.timing(p.progress, {
          toValue: 1,
          duration: 2200 + Math.random() * 900,
          delay: p.delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: native,
        }),
      ),
    ).start();
  }, [items]);

  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            left: p.x * width,
            top: -20,
            width: p.size,
            height: p.size * 1.6,
            borderRadius: 2,
            backgroundColor: p.color,
            opacity: p.progress.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
              { translateX: p.progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { rotate: p.progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.spin}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** Oscilação contínua suave (ex.: troféu do campeão). */
export function Float({ children, amplitude = 4 }: PropsWithChildren<{ amplitude?: number }>) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitude] }) }] }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
});
