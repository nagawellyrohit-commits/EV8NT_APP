import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/widgets/bnz_feedback.dart';

/// Shared Figma 2554:543 auth hero backdrop used identically across Welcome,
/// BNZ Login, Client Login, and Verification OTP screens so only the bottom
/// white section changes between auth steps.
class BnzAuthHeroScaffold extends StatelessWidget {
  const BnzAuthHeroScaffold({
    super.key,
    required this.bottomPanel,
    this.bottomPadding = const EdgeInsets.fromLTRB(24, 16, 24, 16),
  });

  /// Single fixed bottom card height (matching BNZ Login card size) shared
  /// across Welcome, BNZ Login, Client Login, and Verification OTP so the
  /// card never moves or resizes across auth states.
  static const double fixedCardHeight = 240.0;

  final Widget bottomPanel;
  final EdgeInsetsGeometry bottomPadding;

  @override
  Widget build(BuildContext context) {
    return BnzMobileFrame(
      backgroundColor: const Color(0xFF290019),
      child: Scaffold(
        backgroundColor: const Color(0xFF290019),
        body: LayoutBuilder(
          builder: (context, constraints) {
            final w = constraints.maxWidth;
            final h = constraints.maxHeight;
            final scaleX = w / 390.0;

            // Exact 390x844 Figma coordinates from node 2554:543, scaling
            // gracefully on shorter viewports while staying identical across
            // Welcome, Login, and Verification OTP screens.
            final shortDelta = (844.0 - h).clamp(0.0, 180.0);
            final heroLeft = -246.0 * scaleX;
            final heroTop = (-16.0 - shortDelta * 0.45) * scaleX;
            final heroWidth = 669.0 * scaleX;
            final heroHeight = 793.0 * scaleX;

            final logoTop = (62.0 * (h / 844.0)).clamp(28.0, 62.0);
            final titleTop = (h - 433.0).clamp(150.0, 411.0);
            final swooshTop = titleTop + 87.0;

            final regularTagline = GoogleFonts.dmSans(
              fontSize: 21,
              fontWeight: FontWeight.w400,
              height: 25 / 21,
              color: BnzColors.white,
            );
            final italicTagline = GoogleFonts.dmSans(
              fontSize: 21,
              fontWeight: FontWeight.w600,
              fontStyle: FontStyle.italic,
              height: 25 / 21,
              color: BnzColors.white,
            );

            return Stack(
              fit: StackFit.expand,
              clipBehavior: Clip.hardEdge,
              children: [
                // Full-bleed concert photography cropped verbatim to Figma 2554:547
                Positioned(
                  left: heroLeft,
                  top: heroTop,
                  width: heroWidth,
                  height: heroHeight,
                  child: Image.asset(
                    'assets/images/welcome_hero.png',
                    fit: BoxFit.cover,
                  ),
                ),
                // Primary EV8NT brand logo positioned in the upper-left concert backdrop
                Positioned(
                  left: 41.0 * scaleX,
                  top: logoTop + 22.0 * scaleX,
                  width: 176.0 * scaleX,
                  height: 86.0 * scaleX,
                  child: Image.asset(
                    'assets/images/ev8nt_logo_white.png',
                    fit: BoxFit.contain,
                    alignment: Alignment.centerLeft,
                  ),
                ),
                // Tagline "Everything / Comes / Together" (Figma 2976:116: x=41, y=411)
                Positioned(
                  left: 41.0 * scaleX,
                  top: titleTop,
                  width: 153.0 * scaleX,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('Everything', style: regularTagline),
                      Text('Comes', style: regularTagline),
                      Text('Together', style: italicTagline),
                    ],
                  ),
                ),
                // Signature white swoosh underline (Figma 2976:159: x=39, y=498, 88.7988x7.77143)
                Positioned(
                  left: 39.0 * scaleX,
                  top: swooshTop,
                  width: 88.7988 * scaleX,
                  height: 7.77143 * scaleX,
                  child: SvgPicture.asset(
                    'assets/images/welcome_tagline_swoosh.svg',
                    width: 88.7988 * scaleX,
                    height: 7.77143 * scaleX,
                    fit: BoxFit.contain,
                    alignment: Alignment.centerLeft,
                  ),
                ),
                // Bottom white section — single fixed height across all auth screens
                Align(
                  alignment: Alignment.bottomCenter,
                  child: Container(
                    width: double.infinity,
                    color: BnzColors.white,
                    child: SafeArea(
                      top: false,
                      child: SizedBox(
                        height: fixedCardHeight,
                        width: double.infinity,
                        child: Padding(
                          padding: bottomPadding,
                          child: bottomPanel,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
