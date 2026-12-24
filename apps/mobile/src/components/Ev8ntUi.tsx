import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { ArrowLeft, Lock, RefreshCw, Sparkles, WifiOff, X } from 'lucide-react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function cardSurfaceStyle(theme: ResolvedTheme): ViewStyle {
  const { colors: c, treatment, mode } = theme;
  if (treatment === 'glassmorphism' && !theme.isCriticalSurfaceOverride) {
    return {
      backgroundColor: mode === 'dark' ? 'rgba(48, 33, 41, 0.72)' : 'rgba(255, 255, 255, 0.84)',
      borderColor: mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(131,62,96,0.16)',
      borderWidth: 1,
    };
  }
  if (treatment === 'neumorphism' && !theme.isCriticalSurfaceOverride) {
    return {
      backgroundColor: mode === 'dark' ? '#272026' : '#FBF8F9',
      borderColor: mode === 'dark' ? '#3B3039' : '#ECE5E8',
      borderWidth: 1,
      shadowColor: mode === 'dark' ? '#000000' : '#BFAFB7',
      shadowOpacity: 0.16,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    };
  }
  if (treatment === 'minimalism' && !theme.isCriticalSurfaceOverride) {
    return {
      backgroundColor: c.canvas,
      borderColor: c.divider,
      borderWidth: 0.8,
    };
  }
  return {
    backgroundColor: mode === 'dark' ? '#282026' : '#FFFFFF',
    borderColor: c.divider,
    borderWidth: 1,
    shadowColor: '#2A1D24',
    shadowOpacity: mode === 'dark' ? 0.12 : 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  };
}

export function SurfaceCard(props: {
  theme: ResolvedTheme;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const base = [styles.card, cardSurfaceStyle(props.theme), props.style];
  if (props.onPress) {
    return (
      <Pressable onPress={props.onPress} style={({ pressed }) => [base, pressed && { opacity: 0.9 }]}>
        {props.children}
      </Pressable>
    );
  }
  return <View style={base}>{props.children}</View>;
}

export function ScreenHeader(props: {
  theme: ResolvedTheme;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  onAskEv8nt?: () => void;
  rightSlot?: React.ReactNode;
}) {
  const { colors: c } = props.theme;
  return (
    <View style={[styles.screenHeader, { borderBottomColor: c.divider }]}>
      <View style={styles.screenHeaderTop}>
        {props.onBack ? (
          <Pressable onPress={props.onBack} style={styles.backBtn} hitSlop={8}>
            <ArrowLeft size={18} color={c.text} strokeWidth={2} />
            {props.backLabel ? (
              <Text style={[styles.backText, { color: c.text }]}>{props.backLabel}</Text>
            ) : null}
          </Pressable>
        ) : (
          <View style={{ flex: 1 }}>
            <Text style={[styles.screenTitle, { color: c.text }]} numberOfLines={1}>
              {props.title}
            </Text>
          </View>
        )}

        {props.rightSlot ? (
          props.rightSlot
        ) : props.onAskEv8nt ? (
          <Pressable
            onPress={props.onAskEv8nt}
            style={[
              styles.askPill,
              { backgroundColor: props.theme.mode === 'dark' ? '#332730' : '#F6EFF2', borderColor: c.divider },
            ]}
          >
            <Sparkles size={13} color={c.accent} strokeWidth={2} />
            <Text style={[styles.askPillText, { color: c.accent }]}>Ask EV8NT</Text>
          </Pressable>
        ) : null}
      </View>

      {props.onBack ? (
        <Text style={[styles.screenTitle, { color: c.text, marginTop: 6 }]} numberOfLines={2}>
          {props.title}
        </Text>
      ) : null}
      {props.subtitle ? (
        <Text style={[styles.screenSubtitle, { color: c.muted }]}>{props.subtitle}</Text>
      ) : null}
    </View>
  );
}

export function SectionHeader(props: {
  theme: ResolvedTheme;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors: c } = props.theme;
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>{props.title}</Text>
      {props.actionLabel && props.onAction ? (
        <Pressable onPress={props.onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: c.accent }]}>{props.actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export type BadgeTone = 'accent' | 'success' | 'warning' | 'info' | 'error' | 'neutral';

export function StatusBadge(props: {
  theme: ResolvedTheme;
  label: string;
  tone?: BadgeTone;
}) {
  const { colors: c, mode } = props.theme;
  const tone = props.tone ?? 'neutral';
  const palette =
    tone === 'success'
      ? { bg: mode === 'dark' ? '#17372B' : '#E7F4EE', fg: mode === 'dark' ? '#7CE0B5' : c.success }
      : tone === 'warning'
        ? { bg: mode === 'dark' ? '#3B2C12' : '#FDF3E1', fg: mode === 'dark' ? '#F3C873' : c.warning }
        : tone === 'info'
          ? { bg: mode === 'dark' ? '#1C2D47' : '#E9F0FA', fg: mode === 'dark' ? '#92B8F2' : c.information }
          : tone === 'error'
            ? { bg: mode === 'dark' ? '#401F23' : '#FCEAEA', fg: mode === 'dark' ? '#F29A9A' : c.error }
            : tone === 'accent'
              ? { bg: mode === 'dark' ? '#3B2432' : '#F0E3E8', fg: c.accent }
              : { bg: mode === 'dark' ? '#312A2F' : '#F2EEF0', fg: c.muted };

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]} numberOfLines={1}>
        {props.label}
      </Text>
    </View>
  );
}

export function ActionButton(props: {
  theme: ResolvedTheme;
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'success' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}) {
  const { colors: c, mode } = props.theme;
  const variant = props.variant ?? 'primary';
  const bg =
    variant === 'primary'
      ? c.accent
      : variant === 'success'
        ? c.success
        : variant === 'danger'
          ? c.error
          : variant === 'secondary'
            ? mode === 'dark'
              ? '#342731'
              : '#F0E3E8'
            : 'transparent';
  const fg =
    variant === 'outline'
      ? c.text
      : variant === 'secondary'
        ? c.accent
        : '#FFFFFF';

  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled || props.loading}
      style={({ pressed }) => [
        props.compact ? styles.btnCompact : styles.btn,
        {
          backgroundColor: bg,
          borderColor: variant === 'outline' ? c.divider : 'transparent',
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: props.disabled ? 0.5 : pressed ? 0.88 : 1,
        },
        props.style,
      ]}
    >
      {props.loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {props.icon}
          <Text style={[props.compact ? styles.btnCompactText : styles.btnText, { color: fg }]} numberOfLines={1}>
            {props.label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function SegmentedTabs<T extends string>(props: {
  theme: ResolvedTheme;
  tabs: ReadonlyArray<{ id: T; label: string }>;
  activeId: T;
  onChange: (id: T) => void;
  scrollable?: boolean;
}) {
  const { colors: c, mode } = props.theme;
  const content = props.tabs.map((tab) => {
    const active = tab.id === props.activeId;
    return (
      <Pressable
        key={tab.id}
        onPress={() => props.onChange(tab.id)}
        style={[
          styles.segTab,
          !props.scrollable && { flex: 1 },
          {
            backgroundColor: active ? c.accent : mode === 'dark' ? '#2A2228' : '#F4EFF1',
            borderColor: active ? c.accent : c.divider,
          },
        ]}
      >
        <Text
          style={[
            styles.segTabText,
            { color: active ? '#FFFFFF' : c.text, fontWeight: active ? '700' : '600' },
          ]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  });

  if (props.scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {content}
      </ScrollView>
    );
  }
  return <View style={styles.segRow}>{content}</View>;
}

export function MetricTile(props: {
  theme: ResolvedTheme;
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  accent?: string;
}) {
  const { colors: c } = props.theme;
  return (
    <View style={[styles.metricTile, cardSurfaceStyle(props.theme)]}>
      <View style={styles.metricTop}>
        {props.icon}
        <Text style={[styles.metricValue, { color: props.accent ?? c.text }]} numberOfLines={1}>
          {String(props.value)}
        </Text>
      </View>
      <Text style={[styles.metricLabel, { color: c.muted }]} numberOfLines={1}>
        {props.label}
      </Text>
    </View>
  );
}

export function FormField(props: {
  theme: ResolvedTheme;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'number-pad' | 'phone-pad' | 'email-address';
  multiline?: boolean;
  helperText?: string;
}) {
  const { colors: c, mode } = props.theme;
  return (
    <View style={{ gap: 5 }}>
      <Text style={[styles.fieldLabel, { color: c.text }]}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={c.muted}
        keyboardType={props.keyboardType}
        multiline={props.multiline}
        style={[
          styles.fieldInput,
          props.multiline && { minHeight: 74, textAlignVertical: 'top' },
          {
            borderColor: c.divider,
            color: c.text,
            backgroundColor: mode === 'dark' ? '#1E181D' : '#FAF8F9',
          },
        ]}
      />
      {props.helperText ? (
        <Text style={[styles.fieldHelper, { color: c.muted }]}>{props.helperText}</Text>
      ) : null}
    </View>
  );
}

export function EmptyState(props: {
  theme: ResolvedTheme;
  icon: React.ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors: c } = props.theme;
  return (
    <View style={[styles.emptyBox, { borderColor: c.divider }]}>
      <View style={[styles.emptyIconCircle, { backgroundColor: props.theme.mode === 'dark' ? '#3B2432' : '#F0E3E8' }]}>{props.icon}</View>
      <Text style={[styles.emptyTitle, { color: c.text }]}>{props.title}</Text>
      <Text style={[styles.emptyMsg, { color: c.muted }]}>{props.message}</Text>
      {props.actionLabel && props.onAction ? (
        <ActionButton
          theme={props.theme}
          label={props.actionLabel}
          onPress={props.onAction}
          compact
          style={{ marginTop: 4 }}
        />
      ) : null}
    </View>
  );
}

export function FeedbackBanner(props: {
  theme: ResolvedTheme;
  message: string;
  tone?: BadgeTone;
}) {
  if (!props.message) return null;
  const { colors: c, mode } = props.theme;
  const tone = props.tone ?? 'info';
  const bg =
    tone === 'success'
      ? mode === 'dark' ? '#163529' : '#E7F4EE'
      : tone === 'warning'
        ? mode === 'dark' ? '#3A2B11' : '#FDF3E1'
        : tone === 'error'
          ? mode === 'dark' ? '#3F1F23' : '#FCEAEA'
          : mode === 'dark' ? '#32222C' : '#F4EBF0';
  const fg =
    tone === 'success'
      ? c.success
      : tone === 'warning'
        ? c.warning
        : tone === 'error'
          ? c.error
          : c.accent;

  return (
    <View style={[styles.feedbackBanner, { backgroundColor: bg, borderColor: fg }]}>
      <Text style={[styles.feedbackText, { color: mode === 'dark' ? '#F8F1F5' : fg }]}>{props.message}</Text>
    </View>
  );
}

export function OfflineBanner(props: {
  theme: ResolvedTheme;
  visible: boolean;
  onRetry?: () => void;
}) {
  if (!props.visible) return null;
  const { colors: c } = props.theme;
  return (
    <View style={[styles.offlineBar, { backgroundColor: '#3D2925', borderBottomColor: c.warning }]}>
      <WifiOff size={14} color="#F3C873" />
      <Text style={styles.offlineText}>Offline mode — showing saved data. Changes will retry automatically.</Text>
      {props.onRetry ? (
        <Pressable onPress={props.onRetry} style={styles.retryPill}>
          <RefreshCw size={12} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SkeletonCard(props: { theme: ResolvedTheme; lines?: number }) {
  const bg = props.theme.mode === 'dark' ? '#332930' : '#EFE9EC';
  const count = props.lines ?? 3;
  return (
    <View style={[styles.card, cardSurfaceStyle(props.theme)]}>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={{
            height: i === 0 ? 16 : 11,
            width: i === 0 ? '62%' : i === count - 1 ? '44%' : '88%',
            backgroundColor: bg,
            borderRadius: 6,
          }}
        />
      ))}
    </View>
  );
}

export function PermissionRestrictedCard(props: {
  theme: ResolvedTheme;
  title?: string;
  message: string;
  ctaLabel?: string;
  onCta?: () => void;
}) {
  const { colors: c } = props.theme;
  return (
    <View style={[styles.card, cardSurfaceStyle(props.theme), { borderColor: c.warning }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Lock size={18} color={c.warning} />
        <Text style={{ fontSize: 15, fontWeight: '700', color: c.text }}>
          {props.title ?? 'Access Restricted'}
        </Text>
      </View>
      <Text style={{ fontSize: 12.5, color: c.muted, lineHeight: 18 }}>{props.message}</Text>
      {props.ctaLabel && props.onCta ? (
        <ActionButton theme={props.theme} label={props.ctaLabel} onPress={props.onCta} compact />
      ) : null}
    </View>
  );
}

export function RetryableErrorBanner(props: {
  theme: ResolvedTheme;
  message: string;
  onRetry: () => void;
}) {
  if (!props.message) return null;
  const { colors: c } = props.theme;
  return (
    <View
      style={[
        styles.feedbackBanner,
        {
          borderColor: c.error,
          backgroundColor: props.theme.mode === 'dark' ? '#3F1F23' : '#FCEAEA',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        },
      ]}
    >
      <Text style={[styles.feedbackText, { color: props.theme.mode === 'dark' ? '#F8F1F5' : c.error, flex: 1 }]}>{props.message}</Text>
      <Pressable onPress={props.onRetry} style={[styles.retryPill, { backgroundColor: c.error }]}>
        <RefreshCw size={12} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>Retry</Text>
      </Pressable>
    </View>
  );
}

export function SheetModal(props: {
  theme: ResolvedTheme;
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { colors: c } = props.theme;
  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={props.onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={props.onClose}>
        <Pressable
          style={[styles.sheetCard, { backgroundColor: c.canvas, borderColor: c.divider }]}
          onPress={() => {}}
        >
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: c.text }]}>{props.title}</Text>
            <Pressable onPress={props.onClose} hitSlop={10}>
              <X size={20} color={c.muted} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 14 }}>
            {props.children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Deterministic high-contrast opaque QR visual matrix (SVG).
 * Always rendered on a pure #FFFFFF surface with #161114 modules regardless of theme.
 */
export function QrMatrixGraphic(props: { value: string; size?: number }) {
  const size = props.size ?? 156;
  const grid = 21;
  const cell = size / grid;

  let hash = 2166136261;
  for (let i = 0; i < props.value.length; i++) {
    hash ^= props.value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, col: number) => {
    const inCorner = (rr: number, cc: number) => rr < 7 && cc < 7;
    return inCorner(r, col) || inCorner(r, grid - 1 - col) || inCorner(grid - 1 - r, col);
  };

  const finderFilled = (r: number, col: number) => {
    const rr = r < 7 ? r : r >= grid - 7 ? r - (grid - 7) : r;
    const cc = col < 7 ? col : col >= grid - 7 ? col - (grid - 7) : col;
    if (rr === 0 || rr === 6 || cc === 0 || cc === 6) return true;
    if (rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4) return true;
    return false;
  };

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let col = 0; col < grid; col++) {
      let filled = false;
      if (isFinder(r, col)) {
        filled = finderFilled(r, col);
      } else {
        const bit = ((hash ^ (r * 73 + col * 179)) * 2654435761) >>> 0;
        filled = (bit & 3) === 0 || (bit & 7) === 5;
      }
      if (filled) {
        rects.push(
          <Rect
            key={`${r}-${col}`}
            x={col * cell}
            y={r * cell}
            width={cell + 0.15}
            height={cell + 0.15}
            fill="#171115"
          />,
        );
      }
    }
  }

  return (
    <View style={styles.qrFrame}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
        {rects}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  screenHeader: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  screenHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
  },
  backText: { fontSize: 13.5, fontWeight: '600' },
  screenTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.2 },
  screenSubtitle: { fontSize: 12.5, marginTop: 3, lineHeight: 17 },
  askPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  askPillText: { fontSize: 12, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionAction: { fontSize: 12.5, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  btn: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnCompact: {
    minHeight: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnText: { fontSize: 14, fontWeight: '700' },
  btnCompactText: { fontSize: 12, fontWeight: '700' },
  segRow: { flexDirection: 'row', gap: 8 },
  segTab: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segTabText: { fontSize: 12.5 },
  metricTile: {
    flex: 1,
    minWidth: 100,
    borderRadius: 13,
    padding: 12,
    gap: 4,
  },
  metricTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metricValue: { fontSize: 19, fontWeight: '700' },
  metricLabel: { fontSize: 11.5, fontWeight: '600' },
  fieldLabel: { fontSize: 12.5, fontWeight: '600' },
  fieldInput: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  fieldHelper: { fontSize: 11.5 },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  emptyMsg: { fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  feedbackBanner: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  feedbackText: { fontSize: 12.5, fontWeight: '600', lineHeight: 17 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 18, 24, 0.54)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    maxHeight: '88%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 12,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#C8BEC3',
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '700' },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E2E5',
    alignSelf: 'center',
  },
  offlineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  offlineText: { color: '#FFF4EE', fontSize: 11.5, fontWeight: '600', flex: 1 },
  retryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#833E60',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
