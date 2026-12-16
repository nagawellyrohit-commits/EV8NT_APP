import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2519:350 — QR · Entry Confirmed verbatim (matching screenshot 13_qr_entry_confirmed.png).
class QrEntryConfirmedScreen extends StatelessWidget {
  const QrEntryConfirmedScreen({super.key, this.guestId});

  final String? guestId;

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final guest = store.guests.firstWhere(
      (g) => g.id == guestId,
      orElse: () => store.guests.firstWhere(
        (g) => g.firstName == 'Rahul',
        orElse: () => store.guests.first,
      ),
    );
    final publishedSeat = store.publishedSeatingForGuest(
      guest.id,
      eventName: guest.eventName,
    );
    final seatHeadline = publishedSeat != null
        ? publishedSeat.guestFacingLabel
        : 'Table ${guest.seatTable} · ${guest.seatNumber}';
    final seatSubline = publishedSeat != null
        ? '${publishedSeat.venue.name} · Published Seating Plan v${publishedSeat.venue.publishedSnapshot?.version ?? 1}'
        : guest.seatZone;

    const leftTables = ['L1', 'L2', 'L3', 'L4'];
    const rightTables = ['R1', 'R2', 'R3', 'R4'];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Entry Confirmed'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      store.events.first.name.toUpperCase(),
                      style: BnzTypography.eyebrow(),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${guest.fullName} entered',
                      style: BnzTypography.screenHeading(),
                    ),
                    const SizedBox(height: 4),
                    Text(guest.gateNumber, style: BnzTypography.subtitle()),
                    const SizedBox(height: 14),
                    // Mint-green confirmation card
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: BnzColors.successSurface,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            seatHeadline,
                            style: BnzTypography.cardTitle(
                              color: BnzColors.inkPrimary,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            seatSubline,
                            style: BnzTypography.subtitle(
                              color: BnzColors.textPlumMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    Text(
                      'SEAT ON VENUE PLAN',
                      style: BnzTypography.eyebrow(
                        color: BnzColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    // Seat on Venue Plan card
                    BnzCard(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 16,
                      ),
                      child: Column(
                        children: [
                          Container(
                            width: 112,
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            decoration: BoxDecoration(
                              color: BnzColors.surfaceLavender,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              'STAGE',
                              style: BnzTypography.badge(
                                color: BnzColors.deepPlum,
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                            children: [
                              Column(
                                children: leftTables
                                    .map((t) => _tableDot(t, t == guest.seatTable))
                                    .toList(),
                              ),
                              Container(
                                width: 6,
                                height: 152,
                                decoration: BoxDecoration(
                                  color: BnzColors.surfaceLavender,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                              ),
                              Column(
                                children: rightTables
                                    .map((t) => _tableDot(t, t == guest.seatTable))
                                    .toList(),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    // WhatsApp seating queue banner
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: BnzColors.surfaceLavender,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'WhatsApp · Seating message queued',
                            style: BnzTypography.fieldLabel(
                              color: BnzColors.primaryMagenta,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            seatHeadline,
                            style: BnzTypography.subtitle(),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),
                    Center(
                      child: BnzCtaButton(
                        label: 'Next Guest',
                        width: 200,
                        onPressed: () => Navigator.of(context)
                            .pushReplacementNamed(AppRoutes.qrScan),
                      ),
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

  Widget _tableDot(String label, bool active) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Container(
        width: 34,
        height: 30,
        decoration: BoxDecoration(
          color: active ? BnzColors.deepPlum : BnzColors.surfaceLavender,
          borderRadius: BorderRadius.circular(14),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: BnzTypography.badge(
            color: active ? BnzColors.white : BnzColors.deepPlum,
          ),
        ),
      ),
    );
  }
}
