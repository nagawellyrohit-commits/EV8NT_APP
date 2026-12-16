import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

/// Standard signature BNZ ONE primary button geometry (matching "Add Team Member"):
/// 200px centered width (clamped safely if parent is narrower), 44px height,
/// 10px radius, horizontal plum-magenta gradient, and subtle elevation shadow.
const double _kStandardButtonWidth = 200.0;
const double _kStandardButtonHeight = 44.0;
const double _kStandardButtonRadius = 10.0;

Widget _buildResponsiveCenteredButton({
  required double? requestedWidth,
  required bool compact,
  required Widget Function(double? resolvedWidth) builder,
}) {
  final target = compact
      ? requestedWidth
      : (requestedWidth == null || requestedWidth == double.infinity)
          ? _kStandardButtonWidth
          : requestedWidth;

  if (target == null) {
    return builder(null);
  }

  return LayoutBuilder(
    builder: (context, constraints) {
      final resolved = constraints.hasBoundedWidth
          ? math.min(target, constraints.maxWidth)
          : target;
      return Center(child: builder(resolved));
    },
  );
}

/// Primary gradient CTA used on Welcome, Login, and OTP screens — unified to
/// the signature 200×44 rounded-10 plum-magenta gradient button design.
class BnzPrimaryPillButton extends StatelessWidget {
  const BnzPrimaryPillButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.enabled = true,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return BnzCtaButton(
      label: label,
      onPressed: onPressed,
      enabled: enabled,
    );
  }
}

/// Secondary blush-white CTA used for "Client Login" on Welcome screen —
/// matched to the exact 200×44 rounded-10 button geometry.
class BnzSecondaryPillButton extends StatelessWidget {
  const BnzSecondaryPillButton({
    super.key,
    required this.label,
    required this.onPressed,
  });

  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return _buildResponsiveCenteredButton(
      requestedWidth: _kStandardButtonWidth,
      compact: false,
      builder: (resolvedWidth) => GestureDetector(
        onTap: onPressed,
        child: Container(
          height: _kStandardButtonHeight,
          width: resolvedWidth,
          padding: const EdgeInsets.symmetric(horizontal: 18),
          decoration: BoxDecoration(
            gradient: BnzColors.secondaryCtaGradient,
            borderRadius: BorderRadius.circular(_kStandardButtonRadius),
            border: Border.all(color: const Color(0x1CA20A66), width: 1),
            boxShadow: BnzColors.subtleShadow,
          ),
          alignment: Alignment.center,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              maxLines: 1,
              style: BnzTypography.buttonLabel(color: BnzColors.inkPrimary),
            ),
          ),
        ),
      ),
    );
  }
}

/// Signature BNZ ONE primary magenta-plum gradient button (200×44, 10px radius)
/// used consistently across the entire application.
class BnzCtaButton extends StatelessWidget {
  const BnzCtaButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.enabled = true,
    this.compact = false,
    this.width,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool enabled;
  final bool compact;
  final double? width;

  @override
  Widget build(BuildContext context) {
    final active = enabled && onPressed != null;
    return _buildResponsiveCenteredButton(
      requestedWidth: width,
      compact: compact,
      builder: (resolvedWidth) => Opacity(
        opacity: active ? 1.0 : 0.48,
        child: GestureDetector(
          onTap: active ? onPressed : null,
          child: Container(
            height: compact ? 38 : _kStandardButtonHeight,
            width: resolvedWidth,
            padding: EdgeInsets.symmetric(horizontal: compact ? 16 : 20),
            decoration: BoxDecoration(
              gradient: BnzColors.buttonHorizontalGradient,
              borderRadius: BorderRadius.circular(_kStandardButtonRadius),
              boxShadow: BnzColors.subtleShadow,
            ),
            alignment: Alignment.center,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                maxLines: 1,
                style: BnzTypography.buttonLabel(color: BnzColors.white),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Primary CTA button used in Venue Planner, QR & Access Control — unified to
/// the exact signature 200×44 rounded-10 plum-magenta gradient design.
class BnzPlumButton extends StatelessWidget {
  const BnzPlumButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.fullWidth = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    return BnzCtaButton(
      label: label,
      onPressed: onPressed,
      width: fullWidth ? double.infinity : null,
    );
  }
}

/// Outlined secondary button used across forms and modals (44px height, 10px radius).
class BnzOutlineButton extends StatelessWidget {
  const BnzOutlineButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.borderColor = BnzColors.borderDefault,
    this.textColor = BnzColors.primaryMagenta,
    this.fullWidth = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final Color borderColor;
  final Color textColor;
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    return _buildResponsiveCenteredButton(
      requestedWidth: fullWidth ? _kStandardButtonWidth : null,
      compact: !fullWidth,
      builder: (resolvedWidth) => GestureDetector(
        onTap: onPressed,
        child: Container(
          height: _kStandardButtonHeight,
          width: resolvedWidth,
          padding: const EdgeInsets.symmetric(horizontal: 18),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(_kStandardButtonRadius),
            border: Border.all(color: borderColor, width: 1),
          ),
          alignment: Alignment.center,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              maxLines: 1,
              style: BnzTypography.fieldLabel(color: textColor),
            ),
          ),
        ),
      ),
    );
  }
}
