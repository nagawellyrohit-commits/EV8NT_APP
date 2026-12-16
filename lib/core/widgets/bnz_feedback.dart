import 'dart:typed_data';
import 'package:flutter/material.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

/// Responsive mobile shell constraining wide viewports to the 390px Figma baseline
/// while expanding naturally on mobile devices.
class BnzMobileFrame extends StatelessWidget {
  const BnzMobileFrame({
    super.key,
    required this.child,
    this.backgroundColor = BnzColors.white,
  });

  final Widget child;
  final Color backgroundColor;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth <= 440) {
          return child;
        }
        return ColoredBox(
          color: const Color(0xFF1A121E),
          child: Center(
            child: SizedBox(
              width: 390,
              height: constraints.maxHeight,
              child: child,
            ),
          ),
        );
      },
    );
  }
}

/// Circular initials or photo avatar matching Figma directory rows (ABC, MS, AM, PS).
class BnzAvatar extends StatelessWidget {
  const BnzAvatar({
    super.key,
    required this.initials,
    this.imageAsset,
    this.photoBytes,
    this.size = 44,
  });

  final String initials;
  final String? imageAsset;
  final Uint8List? photoBytes;
  final double size;

  @override
  Widget build(BuildContext context) {
    if (photoBytes != null && photoBytes!.isNotEmpty) {
      return ClipOval(
        child: Image.memory(
          photoBytes!,
          width: size,
          height: size,
          fit: BoxFit.cover,
        ),
      );
    }
    if (imageAsset != null) {
      return ClipOval(
        child: Image.asset(
          imageAsset!,
          width: size,
          height: size,
          fit: BoxFit.cover,
        ),
      );
    }
    return Container(
      width: size,
      height: size,
      decoration: const BoxDecoration(
        color: BnzColors.surfaceLavender,
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        initials,
        style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
      ),
    );
  }
}

/// Compact pill status badge (Live, Assigned, Unassigned, VIP, General, Active).
class BnzStatusPill extends StatelessWidget {
  const BnzStatusPill({
    super.key,
    required this.label,
    this.backgroundColor = BnzColors.surfaceLavender,
    this.textColor = BnzColors.primaryMagenta,
  });

  final String label;
  final Color backgroundColor;
  final Color textColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Text(
        label,
        style: BnzTypography.badge(color: textColor),
      ),
    );
  }
}

/// Standard white card with 13px radius and #E4DFE4 border.
class BnzCard extends StatelessWidget {
  const BnzCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.onTap,
    this.backgroundColor = BnzColors.white,
    this.borderColor = BnzColors.borderCard,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color backgroundColor;
  final Color borderColor;

  @override
  Widget build(BuildContext context) {
    final container = Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: borderColor, width: 1),
      ),
      child: child,
    );
    if (onTap == null) return container;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(13),
      child: container,
    );
  }
}

/// Floating confirmation toast shown above the bottom navigation bar.
void showBnzToast(BuildContext context, String message, {bool isError = false}) {
  ScaffoldMessenger.of(context).hideCurrentSnackBar();
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      behavior: SnackBarBehavior.floating,
      backgroundColor:
          isError ? BnzColors.errorCrimson : BnzColors.inkPrimary,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      margin: const EdgeInsets.fromLTRB(24, 0, 24, 84),
      duration: const Duration(seconds: 2),
      content: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            isError ? Icons.error_outline : Icons.check_circle,
            color: isError ? BnzColors.white : BnzColors.liveDot,
            size: 18,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: BnzTypography.subtitle(color: BnzColors.white),
            ),
          ),
        ],
      ),
    ),
  );
}
