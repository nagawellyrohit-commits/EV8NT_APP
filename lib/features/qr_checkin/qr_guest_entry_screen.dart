import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2519:266 — QR · Guest Entry verbatim.
class QrGuestEntryScreen extends StatelessWidget {
  const QrGuestEntryScreen({super.key, this.guestId});

  final String? guestId;

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final guest = store.guests.firstWhere(
      (g) => g.id == guestId,
      orElse: () => store.guests.first,
    );
    final publishedSeat = store.publishedSeatingForGuest(
      guest.id,
      eventName: guest.eventName,
    );
    final displaySeatLabel = publishedSeat != null
        ? '${publishedSeat.guestFacingLabel} · ${publishedSeat.venue.name}'
        : 'Table ${guest.seatTable} · ${guest.seatNumber}';

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Guest Entry'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(store.events.first.name.toUpperCase(),
                        style: BnzTypography.eyebrow()),
                    const SizedBox(height: 8),
                    Text(guest.fullName, style: BnzTypography.screenHeading()),
                    const SizedBox(height: 4),
                    Text('Confirmed guest', style: BnzTypography.subtitle()),
                    const SizedBox(height: 18),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(store.currentGateNumber,
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 6),
                          Text(
                            'Mark this guest as entered at this gate.',
                            style: BnzTypography.subtitle(),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Assigned seat: $displaySeatLabel',
                            style: BnzTypography.badge(),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    BnzCtaButton(
                      label: 'Mark as Entered',
                      width: double.infinity,
                      onPressed: () async {
                        store.markGuestEntered(
                          guest.id,
                          store.currentGateNumber,
                        );
                        await store.api.queueWhatsAppSeatingMessage(
                          guestName: guest.fullName,
                          tableLabel: 'Table ${guest.seatTable}',
                          seatLabel: guest.seatNumber,
                        );
                        if (!context.mounted) return;
                        Navigator.of(context).pushReplacementNamed(
                          AppRoutes.qrEntryConfirmed,
                          arguments: guest.id,
                        );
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
}
