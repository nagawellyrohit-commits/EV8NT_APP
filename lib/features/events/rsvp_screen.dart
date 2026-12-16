import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:1089 — RSVP summary screen verbatim.
class RsvpScreen extends StatelessWidget {
  const RsvpScreen({super.key, this.eventId});

  final String? eventId;

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final ev = store.events.firstWhere(
      (e) => e.id == eventId,
      orElse: () => store.events.first,
    );

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'RSVP'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('RSVP', style: BnzTypography.screenHeading()),
                    const SizedBox(height: 6),
                    Text(ev.name, style: BnzTypography.subtitle()),
                    const SizedBox(height: 18),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Guest responses',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 12),
                          _rsvpRow(
                            'Coming · ${ev.comingCount}',
                            BnzColors.successGreen,
                            BnzColors.successSurface,
                          ),
                          const SizedBox(height: 8),
                          _rsvpRow(
                            'Not Coming · ${ev.notComingCount}',
                            BnzColors.errorCrimson,
                            BnzColors.errorSurface,
                          ),
                          const SizedBox(height: 8),
                          _rsvpRow(
                            'Awaiting Response · ${ev.awaitingCount}',
                            BnzColors.primaryMagenta,
                            BnzColors.surfaceBlush,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    BnzOutlineButton(
                      label: 'Open original RSVP report',
                      fullWidth: true,
                      onPressed: () {
                        Navigator.of(context)
                            .pushNamed(AppRoutes.guestDirectory);
                      },
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.events),
          ],
        ),
      ),
    );
  }

  Widget _rsvpRow(String label, Color textColor, Color bg) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(label, style: BnzTypography.fieldLabel(color: textColor)),
    );
  }
}
