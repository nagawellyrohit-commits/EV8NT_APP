import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Scanner Mode Selection — Guest Entry | Gift Distribution.
/// Enforces independent Guest Entry and Gift Distribution permissions.
class QrScannerModeScreen extends StatelessWidget {
  const QrScannerModeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final canGuestEntry = store.canPerform(BnzActionPermission.qrGuestEntry);
    final canGiftDistribution =
        store.canPerform(BnzActionPermission.qrGiftDistribution);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Scan QR'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Select Scanner Mode',
                      style: GoogleFonts.dmSans(
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                        color: BnzColors.inkPrimary,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: _ScannerModeCard(
                            cardKey: const ValueKey('scanner_mode_guest_entry'),
                            icon: Icons.meeting_room_outlined,
                            label: 'Guest Entry',
                            permitted: canGuestEntry,
                            onTap: () {
                              if (!canGuestEntry) {
                                showBnzToast(
                                  context,
                                  'Guest Entry scanner permission is not enabled for your account.',
                                  isError: true,
                                );
                                return;
                              }
                              Navigator.of(context)
                                  .pushNamed(AppRoutes.qrGateNumber);
                            },
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: _ScannerModeCard(
                            cardKey:
                                const ValueKey('scanner_mode_gift_distribution'),
                            icon: Icons.card_giftcard_rounded,
                            label: 'Gift Distribution',
                            permitted: canGiftDistribution,
                            onTap: () {
                              if (!canGiftDistribution) {
                                showBnzToast(
                                  context,
                                  'Gift Distribution scanner permission is not enabled for your account.',
                                  isError: true,
                                );
                                return;
                              }
                              Navigator.of(context)
                                  .pushNamed(AppRoutes.qrGiftDistribution);
                            },
                          ),
                        ),
                      ],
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

class _ScannerModeCard extends StatelessWidget {
  const _ScannerModeCard({
    required this.cardKey,
    required this.icon,
    required this.label,
    required this.permitted,
    required this.onTap,
  });

  final Key cardKey;
  final IconData icon;
  final String label;
  final bool permitted;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Opacity(
      opacity: permitted ? 1.0 : 0.48,
      child: InkWell(
        key: cardKey,
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          height: 126,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: const Color(0xFFE6DFE4),
              width: 1.1,
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x0A1A0C1D),
                blurRadius: 8,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: Stack(
            children: [
              if (!permitted)
                const Positioned(
                  right: 0,
                  top: 0,
                  child: Icon(
                    Icons.lock_outline_rounded,
                    size: 16,
                    color: BnzColors.textSecondary,
                  ),
                ),
              Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      icon,
                      size: 34,
                      color: BnzColors.primaryMagenta,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      label,
                      textAlign: TextAlign.center,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BnzTypography.cardTitle(
                        color: BnzColors.inkPrimary,
                      ).copyWith(fontSize: 14, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
