/**
 * EV8NT Design System Tokens — Authoritative mirror of Figma File 03 (BUyd4dpLHhdbsXDVDX1suv)
 * Collection: EV8NT — Semantic Palettes (34 variables: 5 Palettes x Light/Dark + 4 Status tokens)
 * Typography: DM Sans (36 styles)
 * Navigation: Approved DEC-01 (REF:278)
 */

export type PaletteName = 'control' | 'serenity' | 'royal' | 'sunset' | 'monochrome';
export type ThemeMode = 'light' | 'dark';
export type ThemeModePreference = ThemeMode | 'system';
export type SurfaceTreatment = 'control-deck' | 'glassmorphism' | 'neumorphism' | 'minimalism';

export interface SemanticPaletteTokens {
  accent: string;
  header: string;
  canvas: string;
  text: string;
  muted: string;
  divider: string;
}

export interface StatusTokens {
  success: string;
  warning: string;
  information: string;
  softAccent: string;
  error: string;
}

export const EV8NT_PALETTES: Record<PaletteName, Record<ThemeMode, SemanticPaletteTokens>> = {
  control: {
    light: {
      accent: '#833E60',
      header: '#302129',
      canvas: '#FFFFFF',
      text: '#30272D',
      muted: '#685E64',
      divider: '#E8E2E5',
    },
    dark: {
      accent: '#E7A8C1',
      header: '#302129',
      canvas: '#201B20',
      text: '#F8F1F5',
      muted: '#CABBC5',
      divider: '#493D47',
    },
  },
  serenity: {
    light: {
      accent: '#3B7469',
      header: '#243F3A',
      canvas: '#FFFFFF',
      text: '#23342F',
      muted: '#536B63',
      divider: '#DCE8E2',
    },
    dark: {
      accent: '#90D4C0',
      header: '#243F3A',
      canvas: '#172722',
      text: '#EEF7F2',
      muted: '#BBD0C7',
      divider: '#3B534B',
    },
  },
  royal: {
    light: {
      accent: '#6548A4',
      header: '#302448',
      canvas: '#FFFFFF',
      text: '#302741',
      muted: '#645A73',
      divider: '#E6DFEF',
    },
    dark: {
      accent: '#C6B4FA',
      header: '#302448',
      canvas: '#211A30',
      text: '#F7F2FF',
      muted: '#C8BCD9',
      divider: '#4C4164',
    },
  },
  sunset: {
    light: {
      accent: '#9C4C32',
      header: '#482B26',
      canvas: '#FFFFFF',
      text: '#3D2925',
      muted: '#735F58',
      divider: '#EEE1DB',
    },
    dark: {
      accent: '#F0B298',
      header: '#482B26',
      canvas: '#2B1E1B',
      text: '#FFF4EE',
      muted: '#D8BDB1',
      divider: '#553C34',
    },
  },
  monochrome: {
    light: {
      accent: '#464950',
      header: '#292C30',
      canvas: '#FFFFFF',
      text: '#27292D',
      muted: '#60646A',
      divider: '#E1E3E6',
    },
    dark: {
      accent: '#D0D4DA',
      header: '#292C30',
      canvas: '#1B1D20',
      text: '#F5F6F8',
      muted: '#C0C3C9',
      divider: '#43464B',
    },
  },
};

export const EV8NT_STATUS_TOKENS: StatusTokens = {
  success: '#237A57',
  warning: '#996100',
  information: '#305FA6',
  softAccent: '#F0E3E8',
  error: '#B44C4C',
};

export const EV8NT_TYPOGRAPHY = {
  fontFamily: 'DM Sans',
  scalePx: [10, 11, 11.5, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40] as const,
  roles: {
    screenTitle: { fontSize: 32, fontWeight: 700 as const, lineHeight: 38 },
    sectionTitle: { fontSize: 24, fontWeight: 700 as const, lineHeight: 30 },
    subheading: { fontSize: 18, fontWeight: 700 as const, lineHeight: 24 },
    mainContent: { fontSize: 16, fontWeight: 400 as const, lineHeight: 24 },
    body: { fontSize: 14, fontWeight: 400 as const, lineHeight: 20 },
    bodyBold: { fontSize: 14, fontWeight: 700 as const, lineHeight: 20 },
    metadata: { fontSize: 12, fontWeight: 400 as const, lineHeight: 16 },
    navLabel: { fontSize: 11.5, fontWeight: 700 as const, lineHeight: 15 },
  },
} as const;

export const EV8NT_SPACING = {
  scale: [4, 8, 12, 16, 20, 24, 32, 40, 48] as const,
  mobileGutterPx: 20,
  minTouchTargetPx: 44,
  headerHeightPx: 78,
  footerHeightPx: 77,
  radii: {
    card: 12,
    button: 14,
    banner: 16,
    pill: 999,
  },
  iconStrokeWidthPx: 1.85,
} as const;

/** Approved DEC-01 Canonical Navigation Structures */
export const EV8NT_NAVIGATION = {
  marketplaceTabs: [
    { id: 'home', label: 'Home', icon: 'House' },
    { id: 'explore', label: 'Explore', icon: 'Compass' },
    { id: 'saved', label: 'Saved', icon: 'Heart' },
    { id: 'enquiries', label: 'Enquiries', icon: 'MessageSquareText' },
    { id: 'chat', label: 'Chat', icon: 'MessagesSquare' },
    { id: 'workspace', label: 'My Workspace', icon: 'BriefcaseBusiness', pinnedRight: true },
  ] as const,
  workspaceTabs: [
    { id: 'overview', label: 'Overview', icon: 'LayoutDashboard' },
    { id: 'events', label: 'Events', icon: 'CalendarDays' },
    { id: 'scan', label: 'Scan', icon: 'ScanLine' },
    { id: 'tasks', label: 'Tasks', icon: 'ListTodo' },
    { id: 'marketplace', label: 'Marketplace', icon: 'Store', pinnedRight: true },
  ] as const,
  guestCompanionTabs: [
    { id: 'event', label: 'Event', icon: 'CalendarDays' },
    { id: 'itinerary', label: 'Itinerary', icon: 'CalendarClock' },
    { id: 'pass', label: 'My Pass', icon: 'QrCode' },
    { id: 'documents', label: 'Documents', icon: 'FileSpreadsheet' },
  ] as const,
} as const;

export type CriticalSurfaceType = 'qr-scanner' | 'qr-credential' | 'upi-payment' | 'emergency';

export interface ResolvedTheme {
  palette: PaletteName;
  mode: ThemeMode;
  treatment: SurfaceTreatment;
  colors: SemanticPaletteTokens & StatusTokens;
  reducedMotion: boolean;
  isCriticalSurfaceOverride: boolean;
}

/**
 * Resolves user Theme Studio preferences while enforcing ADM-07 safety invariant:
 * QR credentials, live scanner, UPI payment, and emergency surfaces ALWAYS remain
 * high-contrast and opaque (Control Deck / Minimalism, never transparent glassmorphism).
 */
export function resolveTheme(params: {
  palette?: PaletteName;
  mode?: ThemeMode;
  treatment?: SurfaceTreatment;
  reducedMotion?: boolean;
  criticalSurface?: CriticalSurfaceType;
}): ResolvedTheme {
  const palette: PaletteName = params.palette ?? 'control';
  const mode: ThemeMode = params.mode ?? 'light';
  const isCritical = Boolean(params.criticalSurface);
  const treatment: SurfaceTreatment = isCritical ? 'control-deck' : (params.treatment ?? 'control-deck');

  const baseColors = EV8NT_PALETTES[palette][mode];
  const safeColors: SemanticPaletteTokens =
    isCritical && params.criticalSurface === 'qr-scanner'
      ? {
          accent: baseColors.accent,
          header: '#141117',
          canvas: '#141117',
          text: '#FFFFFF',
          muted: '#D5CDD2',
          divider: '#3C3239',
        }
      : isCritical
        ? {
            ...baseColors,
            canvas: '#FFFFFF',
            text: '#1C161A',
          }
        : baseColors;

  return {
    palette,
    mode: isCritical && params.criticalSurface === 'qr-scanner' ? 'dark' : mode,
    treatment,
    colors: {
      ...safeColors,
      ...EV8NT_STATUS_TOKENS,
    },
    reducedMotion: Boolean(params.reducedMotion),
    isCriticalSurfaceOverride: isCritical,
  };
}
