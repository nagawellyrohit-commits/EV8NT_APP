import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/store/store_provider.dart';

/// Figma 2519:308 — QR · Scan Guest QR verbatim.
class QrScanScreen extends StatefulWidget {
  const QrScanScreen({super.key});

  @override
  State<QrScanScreen> createState() => _QrScanScreenState();
}

class _QrScanScreenState extends State<QrScanScreen> {
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _scanSamplePass() async {
    final store = BnzStoreProvider.of(context);
    final guest = store.guests.firstWhere(
      (g) => g.firstName == 'Rahul',
      orElse: () => store.guests.first,
    );
    store.markGuestEntered(guest.id, store.currentGateNumber);
    await store.api.queueWhatsAppSeatingMessage(
      guestName: guest.fullName,
      tableLabel: 'Table ${guest.seatTable}',
      seatLabel: guest.seatNumber,
    );
    if (!mounted) return;
    Navigator.of(context).pushNamed(
      AppRoutes.qrEntryConfirmed,
      arguments: guest.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final q = _searchCtrl.text.trim().toLowerCase();
    final matches = store.guests
        .where((g) =>
            q.isEmpty ||
            g.fullName.toLowerCase().contains(q) ||
            g.mobile.contains(q))
        .take(3)
        .toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Scan Guest QR'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      store.events.first.name.toUpperCase(),
                      style: BnzTypography.eyebrow(),
                    ),
                    const SizedBox(height: 6),
                    Text('Scan entry pass',
                        style: BnzTypography.screenHeading()),
                    const SizedBox(height: 4),
                    Text(
                      'Use the guest’s QR from their invitation registration.',
                      style: BnzTypography.subtitle(),
                    ),
                    const SizedBox(height: 16),
                    // Camera viewfinder mock matching Figma scanner frame
                    Container(
                      height: 190,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: BnzColors.headerBackdrop,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                            color: BnzColors.primaryMagenta, width: 1.5),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            width: 112,
                            height: 112,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: BnzColors.white,
                                width: 2,
                              ),
                            ),
                            child: const Icon(
                              Icons.qr_code_2,
                              color: BnzColors.white,
                              size: 72,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Gate: ${store.currentGateNumber}',
                            style: BnzTypography.caption(
                              color: BnzColors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzCtaButton(
                      label: 'Scan sample pass',
                      width: double.infinity,
                      onPressed: _scanSamplePass,
                    ),
                    const SizedBox(height: 16),
                    BnzSearchField(
                      controller: _searchCtrl,
                      hintText: 'Search by Guest Name or Mobile Number',
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 12),
                    for (final g in matches) ...[
                      BnzCard(
                        onTap: () => Navigator.of(context).pushNamed(
                          AppRoutes.qrGuestEntry,
                          arguments: g.id,
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(g.fullName,
                                      style: BnzTypography.cardTitle()),
                                  const SizedBox(height: 2),
                                  Text(
                                    g.checkedIn
                                        ? 'Entered · ${g.gateNumber}'
                                        : 'Confirmed · Ready for check-in',
                                    style: BnzTypography.subtitle(
                                      color: g.checkedIn
                                          ? BnzColors.successGreen
                                          : BnzColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.chevron_right,
                              color: BnzColors.primaryMagenta,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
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
