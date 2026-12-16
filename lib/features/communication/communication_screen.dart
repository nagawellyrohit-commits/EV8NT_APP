import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:1004 — Communication hub verbatim.
class CommunicationScreen extends StatelessWidget {
  const CommunicationScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Communication'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Communication', style: BnzTypography.screenHeading()),
                    const SizedBox(height: 6),
                    Text(
                      store.events.first.name,
                      style: BnzTypography.subtitle(),
                    ),
                    const SizedBox(height: 18),
                    Expanded(
                      child: ListView.separated(
                        itemCount: store.messages.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 12),
                        itemBuilder: (context, i) {
                          final m = store.messages[i];
                          return BnzCard(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(m.title,
                                          style: BnzTypography.cardTitle()),
                                    ),
                                    BnzStatusPill(label: m.status),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(m.message, style: BnzTypography.body()),
                                const SizedBox(height: 8),
                                Text(
                                  'Channel: ${m.channel} · Recipients: ${m.recipients}',
                                  style: BnzTypography.caption(),
                                ),
                                Text(
                                  'Schedule: ${m.scheduleDate} · ${m.scheduleTime}',
                                  style: BnzTypography.caption(),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    if (store.canPerform(
                            BnzActionPermission.createCommunication) ||
                        store.canPerform(
                            BnzActionPermission.publishCommunication))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Center(
                          child: BnzCtaButton(
                            label: 'Compose',
                            width: 200,
                            onPressed: () => Navigator.of(context)
                                .pushNamed(AppRoutes.composeMessage),
                          ),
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
