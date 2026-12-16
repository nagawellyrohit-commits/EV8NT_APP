import 'package:flutter/material.dart';

/// Exact colour tokens extracted verbatim from BNZ-App-Design--Copy- (Figma).
abstract final class BnzColors {
  // Brand Magenta & Plum
  static const Color primaryMagenta = Color(0xFF9A0D70);
  static const Color accentMagenta = Color(0xFFA20A66);
  static const Color brightMagenta = Color(0xFFB02679);
  static const Color deepPlum = Color(0xFF781A61);
  static const Color darkPlum = Color(0xFF801053);
  static const Color authBackdrop = Color(0xFF291432);
  static const Color headerBackdrop = Color(0xFF210F1F);
  static const Color headerTint = Color(0x52993082);

  // Page & Card Surfaces
  static const Color white = Color(0xFFFFFFFF);
  static const Color warmCanvas = Color(0xFFF8F6F5); // Venue Planner & Access Control
  static const Color surfaceMuted = Color(0xFFF7F6F7);
  static const Color surfaceInput = Color(0xFFF6F5F6);
  static const Color surfaceBlush = Color(0xFFF7F1F6);
  static const Color surfaceLavender = Color(0xFFF4E9F1);
  static const Color trackTint = Color(0xFFEAE1E8);
  static const Color chipTint = Color(0xFFEEE8ED);
  static const Color subtleTint = Color(0xFFEBE3E8);

  // Typography Ink
  static const Color inkPrimary = Color(0xFF19151B);
  static const Color inkHeading = Color(0xFF20222C);
  static const Color inkBody = Color(0xFF27202B);
  static const Color inkDark = Color(0xFF29232A);
  static const Color textSecondary = Color(0xFF645E67);
  static const Color textMuted = Color(0xFF79747C);
  static const Color textPlumMuted = Color(0xFF5E4D59);
  static const Color textPlaceholder = Color(0xFF85818A);

  // Borders & Dividers
  static const Color borderDefault = Color(0xFFDED5DC);
  static const Color borderLight = Color(0xFFEBE3E9);
  static const Color borderCard = Color(0xFFE4DFE4);
  static const Color borderDivider = Color(0xFFE3D9E0);
  static const Color borderNavCapsule = Color(0xFFC98AB4);
  static const Color borderSoftPlum = Color(0xFFBA9BB3);

  // Semantic Colours
  static const Color successGreen = Color(0xFF4D795D);
  static const Color successSurface = Color(0xFFE6F4EC);
  static const Color liveDot = Color(0xFF4ADE80);
  static const Color infoSlate = Color(0xFF476391);
  static const Color infoSlateLight = Color(0xFF4D6289);
  static const Color errorCrimson = Color(0xFFB5203A);
  static const Color errorSurface = Color(0xFFFDECEF);

  // Gradients (exact Figma linear gradient stops)
  static const LinearGradient primaryCtaGradient = LinearGradient(
    begin: Alignment(-0.2, -1.0),
    end: Alignment(0.2, 1.0),
    colors: [brightMagenta, accentMagenta, darkPlum],
    stops: [0.12, 0.47, 0.82],
  );

  static const LinearGradient buttonHorizontalGradient = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [Color(0xFFA20A66), Color(0xFF781A61)],
  );

  static const LinearGradient secondaryCtaGradient = LinearGradient(
    begin: Alignment(-0.2, -1.0),
    end: Alignment(0.2, 1.0),
    colors: [
      Color(0xFAFFFFFF),
      Color(0xF0F9F5F8),
      Color(0xD1F3E3EE),
    ],
    stops: [0.12, 0.56, 0.82],
  );

  static const List<BoxShadow> primaryShadow = [
    BoxShadow(
      color: Color(0x21291432),
      offset: Offset(0, 3),
      blurRadius: 7,
    ),
  ];

  static const List<BoxShadow> subtleShadow = [
    BoxShadow(
      color: Color(0x0F291432),
      offset: Offset(0, 2),
      blurRadius: 5,
    ),
  ];
}
