import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../data/models/bnz_models.dart';
import '../theme/bnz_colors.dart';

/// Featured event hero card shared by Home Live Events and All Events directory.
class BnzEventHeroCard extends StatelessWidget {
  const BnzEventHeroCard({
    super.key,
    required this.event,
    required this.onViewEvent,
  });

  final EventModel event;
  final VoidCallback onViewEvent;

  Color get _statusDotColor {
    switch (event.status.toLowerCase()) {
      case 'live':
        return const Color(0xFF5DF330);
      case 'completed':
        return const Color(0xFF8C1D6B);
      case 'deleted':
        return const Color(0xFFEF4444);
      default:
        return const Color(0xFF5DF330);
    }
  }

  String get _statusLabel => event.status.trim().isEmpty
      ? 'LIVE'
      : event.status.trim().toUpperCase();

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onViewEvent,
      child: Container(
        height: 196,
        width: double.infinity,
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(17),
        ),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset(
              'assets/images/welcome_hero.png',
              fit: BoxFit.cover,
              alignment: Alignment.centerRight,
            ),
            // Subtle left-side scrim only so text pops while keeping the right side vibrant
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                  stops: [0.0, 0.55],
                  colors: [
                    Color(0x55180316),
                    Color(0x00180316),
                  ],
                ),
              ),
            ),
            // Status badge (Figma 2554:625: left 14, top 12, h 22, r 18)
            Positioned(
              left: 14,
              top: 12,
              child: Container(
                height: 22,
                padding: const EdgeInsets.symmetric(horizontal: 7),
                decoration: BoxDecoration(
                  color: BnzColors.white,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: BoxDecoration(
                        color: _statusDotColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 4),
                    Text(
                      _statusLabel,
                      style: GoogleFonts.dmSans(
                        fontSize: 9,
                        fontWeight: FontWeight.w700,
                        color: BnzColors.inkPrimary,
                        height: 1.1,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            // Event title (Figma 2554:627: left 14, top 48, w 210, 19px DM Sans Bold)
            Positioned(
              left: 14,
              top: 48,
              width: 210,
              child: Text(
                event.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.dmSans(
                  fontSize: 19,
                  fontWeight: FontWeight.w700,
                  color: BnzColors.white,
                  height: 1.24,
                ),
              ),
            ),
            // Date (Figma 2554:628: left 15, top 112, 10px DM Sans Regular)
            Positioned(
              left: 15,
              top: 112,
              width: 208,
              child: Text(
                event.dateLabel,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.dmSans(
                  fontSize: 10,
                  fontWeight: FontWeight.w400,
                  color: BnzColors.white,
                  height: 1.2,
                ),
              ),
            ),
            // Venue (Figma 2554:629: left 14, top 125, 10px DM Sans Regular)
            Positioned(
              left: 14,
              top: 125,
              width: 208,
              child: Text(
                event.venueName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.dmSans(
                  fontSize: 10,
                  fontWeight: FontWeight.w400,
                  color: BnzColors.white,
                  height: 1.2,
                ),
              ),
            ),
            // View Event pill (Figma 2554:631: left 14, top 153, w 91, h 27, r 14)
            Positioned(
              left: 14,
              top: 153,
              child: GestureDetector(
                onTap: onViewEvent,
                child: Container(
                  width: 91,
                  height: 27,
                  decoration: BoxDecoration(
                    color: BnzColors.white,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    'View Event ›',
                    style: GoogleFonts.dmSans(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      color: BnzColors.inkPrimary,
                      height: 1.1,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
