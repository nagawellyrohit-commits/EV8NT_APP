import { describe, expect, it } from 'vitest';
import { EV8NT_NAVIGATION, EV8NT_PALETTES, EV8NT_STATUS_TOKENS, resolveTheme } from './index.js';

describe('@ev8nt/design-tokens — File 03 Parity & Theme Studio Safety', () => {
  it('matches Control Light default palette and DEC-01 approved navigation labels', () => {
    expect(EV8NT_PALETTES.control.light.accent).toBe('#833E60');
    expect(EV8NT_PALETTES.control.light.header).toBe('#302129');
    expect(EV8NT_PALETTES.control.light.canvas).toBe('#FFFFFF');
    expect(EV8NT_STATUS_TOKENS.success).toBe('#237A57');

    expect(EV8NT_NAVIGATION.marketplaceTabs.map((t) => t.label)).toEqual([
      'Home',
      'Explore',
      'Saved',
      'Enquiries',
      'Chat',
      'My Workspace',
    ]);
    expect(EV8NT_NAVIGATION.workspaceTabs.map((t) => t.label)).toEqual([
      'Overview',
      'Events',
      'Scan',
      'Tasks',
      'Marketplace',
    ]);
  });

  it('forces high-contrast opaque override on QR scanner and UPI payment surfaces even under glassmorphism (ADM-07)', () => {
    const upiTheme = resolveTheme({
      palette: 'royal',
      mode: 'dark',
      treatment: 'glassmorphism',
      criticalSurface: 'upi-payment',
    });
    expect(upiTheme.isCriticalSurfaceOverride).toBe(true);
    expect(upiTheme.treatment).toBe('control-deck');
    expect(upiTheme.colors.canvas).toBe('#FFFFFF');

    const scanTheme = resolveTheme({
      palette: 'serenity',
      mode: 'light',
      treatment: 'neumorphism',
      criticalSurface: 'qr-scanner',
    });
    expect(scanTheme.mode).toBe('dark');
    expect(scanTheme.treatment).toBe('control-deck');
    expect(scanTheme.colors.text).toBe('#FFFFFF');
  });
});
