import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_buttons.dart';
import 'venue_seating_models.dart';

/// Consistent bottom-right Portrait / Landscape orientation toggle placed in
/// the exact same spot across every screen and step of the Venue & Seating
/// Management journey.
class VenueOrientationToggle extends StatelessWidget {
  const VenueOrientationToggle({
    super.key,
    required this.orientation,
    required this.onChanged,
    this.onRotateLayout,
  });

  final VenueOrientation orientation;
  final ValueChanged<VenueOrientation> onChanged;

  /// Optional 4-direction (90° CW) in-orientation rotator button shown right
  /// next to Portrait and Landscape to rotate the entire layout through all 4
  /// sides (Top -> Right -> Bottom -> Left) within the active orientation.
  final VoidCallback? onRotateLayout;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        _optionTile(
          label: 'Portrait',
          isPortrait: true,
          selected: orientation == VenueOrientation.portrait,
          onTap: () => onChanged(VenueOrientation.portrait),
        ),
        const SizedBox(width: 10),
        _optionTile(
          label: 'Landscape',
          isPortrait: false,
          selected: orientation == VenueOrientation.landscape,
          onTap: () => onChanged(VenueOrientation.landscape),
        ),
        if (onRotateLayout != null) ...[
          const SizedBox(width: 10),
          _rotateTile(onTap: onRotateLayout!),
        ],
      ],
    );
  }

  Widget _rotateTile({required VoidCallback onTap}) {
    return InkWell(
      key: const ValueKey('venue_layout_rotate_btn'),
      onTap: onTap,
      borderRadius: BorderRadius.circular(9),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 34,
            height: 30,
            decoration: BoxDecoration(
              color: BnzColors.white,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: const Color(0xFFE5DFE4),
                width: 1.0,
              ),
            ),
            alignment: Alignment.center,
            child: const Icon(
              Icons.rotate_right_rounded,
              size: 16,
              color: Color(0xFF6B0A4B),
            ),
          ),
          const SizedBox(height: 3),
          const Text(
            'Rotate',
            style: TextStyle(
              fontSize: 9,
              fontWeight: FontWeight.w500,
              color: Color(0xFF777278),
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }

  Widget _optionTile({
    required String label,
    required bool isPortrait,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(9),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 34,
            height: 30,
            decoration: BoxDecoration(
              color: selected ? const Color(0xFFF7EBF2) : BnzColors.white,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: selected
                    ? const Color(0xFF7B1B5E)
                    : const Color(0xFFE5DFE4),
                width: selected ? 1.3 : 1.0,
              ),
            ),
            alignment: Alignment.center,
            child: Container(
              width: isPortrait ? 10 : 16,
              height: isPortrait ? 15 : 10,
              decoration: BoxDecoration(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(2.5),
                border: Border.all(
                  color: selected
                      ? const Color(0xFF6B0A4B)
                      : const Color(0xFF6F6B70),
                  width: 1.5,
                ),
              ),
            ),
          ),
          const SizedBox(height: 3),
          Text(
            label,
            style: TextStyle(
              fontSize: 9,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected
                  ? const Color(0xFF6B0A4B)
                  : const Color(0xFF777278),
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}

/// Compact Client & Event context bar + step badge displayed at the top of
/// every Venue & Seating Management screen so context never gets lost.
class VenueContextBar extends StatelessWidget {
  const VenueContextBar({
    super.key,
    required this.clientName,
    required this.eventName,
    required this.stepIndex,
    required this.stepLabel,
    this.venueName,
  });

  final String clientName;
  final String eventName;
  final int stepIndex; // 1..9
  final String stepLabel;
  final String? venueName;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      decoration: const BoxDecoration(
        color: BnzColors.white,
        border: Border(bottom: BorderSide(color: BnzColors.borderDivider)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$clientName · $eventName',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                      .copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 2),
                Text(
                  venueName != null && venueName!.isNotEmpty
                      ? '$venueName — $stepLabel'
                      : stepLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.subtitle(color: BnzColors.inkPrimary)
                      .copyWith(fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
            decoration: BoxDecoration(
              color: BnzColors.surfaceLavender,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              'Step $stepIndex/9',
              style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                  .copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

/// Consistent end-of-scroll primary action bar for all Venue & Seating screens.
class VenueBottomActionBar extends StatelessWidget {
  const VenueBottomActionBar({
    super.key,
    required this.primaryLabel,
    required this.onPrimary,
    this.primaryEnabled = true,
    this.secondaryLabel,
    this.onSecondary,
  });

  final String primaryLabel;
  final VoidCallback? onPrimary;
  final bool primaryEnabled;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;

  @override
  Widget build(BuildContext context) {
    final hasSecondary = secondaryLabel != null && onSecondary != null;
    if (!hasSecondary) {
      return Padding(
        padding: const EdgeInsets.only(top: 18, bottom: 6),
        child: BnzCtaButton(
          label: primaryLabel,
          enabled: primaryEnabled,
          onPressed: primaryEnabled ? onPrimary : null,
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.only(top: 18, bottom: 6),
      child: Row(
        children: [
          Expanded(
            flex: 2,
            child: OutlinedButton(
              onPressed: onSecondary,
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(0, 44),
                side: const BorderSide(color: BnzColors.borderDefault),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              child: Text(
                secondaryLabel!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: BnzTypography.badge(color: BnzColors.inkPrimary),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            flex: 3,
            child: BnzCtaButton(
              label: primaryLabel,
              enabled: primaryEnabled,
              onPressed: primaryEnabled ? onPrimary : null,
            ),
          ),
        ],
      ),
    );
  }
}
