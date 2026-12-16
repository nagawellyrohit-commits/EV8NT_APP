import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2420:53 — Client Directory verbatim.
class ClientDirectoryScreen extends StatefulWidget {
  const ClientDirectoryScreen({super.key});

  @override
  State<ClientDirectoryScreen> createState() => _ClientDirectoryScreenState();
}

class _ClientDirectoryScreenState extends State<ClientDirectoryScreen> {
  final TextEditingController _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = store.scopedClients
        .where((c) => c.companyName.toLowerCase().contains(q))
        .toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Client Directory'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  children: [
                    BnzSearchField(
                      controller: _searchCtrl,
                      hintText: 'Search clients',
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 18),
                    Expanded(
                      child: ListView.separated(
                        itemCount: filtered.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 16),
                        itemBuilder: (context, index) {
                          final client = filtered[index];
                          return Row(
                            children: [
                              BnzAvatar(initials: client.initials),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      client.companyName,
                                      style: BnzTypography.cardTitle(
                                        color: BnzColors.inkPrimary,
                                      ).copyWith(fontSize: 15),
                                    ),
                                    if (client.companyType.isNotEmpty)
                                      Text(
                                        client.companyType,
                                        style: BnzTypography.subtitle(),
                                      ),
                                  ],
                                ),
                              ),
                              if (store.canPerformOnClient(
                                BnzActionPermission.editClient,
                                client.companyName,
                              ))
                                IconButton(
                                  onPressed: () => Navigator.of(context)
                                      .pushNamed(
                                        AppRoutes.editClient,
                                        arguments: client.id,
                                      ),
                                  icon: const Icon(
                                    Icons.edit_outlined,
                                    color: BnzColors.primaryMagenta,
                                    size: 20,
                                  ),
                                ),
                            ],
                          );
                        },
                      ),
                    ),
                    if (store.canPerform(BnzActionPermission.addClient))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: BnzCtaButton(
                          key: const ValueKey('client_dir_add_btn'),
                          label: 'Add Client',
                          onPressed: () => Navigator.of(context)
                              .pushNamed(AppRoutes.addClient),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.clients),
          ],
        ),
      ),
    );
  }
}
