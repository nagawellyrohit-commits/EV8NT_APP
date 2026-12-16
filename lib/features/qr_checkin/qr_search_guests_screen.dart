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

/// Figma 2519:224 — QR · Search Guests verbatim.
class QrSearchGuestsScreen extends StatefulWidget {
  const QrSearchGuestsScreen({super.key});

  @override
  State<QrSearchGuestsScreen> createState() => _QrSearchGuestsScreenState();
}

class _QrSearchGuestsScreenState extends State<QrSearchGuestsScreen> {
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = store.guests
        .where((g) => g.fullName.toLowerCase().contains(q))
        .toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Search Guests'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(store.events.first.name.toUpperCase(),
                        style: BnzTypography.eyebrow()),
                    const SizedBox(height: 6),
                    Text('Guests', style: BnzTypography.screenHeading()),
                    Text('Search within this event.',
                        style: BnzTypography.subtitle()),
                    const SizedBox(height: 14),
                    BnzSearchField(
                      controller: _searchCtrl,
                      hintText: 'Guest name :',
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 14),
                    Expanded(
                      child: ListView.separated(
                        itemCount: filtered.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final g = filtered[i];
                          return BnzCard(
                            onTap: () => Navigator.of(context).pushNamed(
                              AppRoutes.qrGuestEntry,
                              arguments: g.id,
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(g.fullName,
                                          style: BnzTypography.cardTitle()),
                                      Text(
                                        g.checkedIn
                                            ? 'Entered · ${g.gateNumber}'
                                            : 'Confirmed : Ready for check-in',
                                        style: BnzTypography.subtitle(),
                                      ),
                                    ],
                                  ),
                                ),
                                const Icon(Icons.chevron_right,
                                    color: BnzColors.primaryMagenta),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: BnzOutlineButton(
                        label: 'Scan guest QR',
                        fullWidth: true,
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
}
