import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Access Control Hub — Team | Vendor tabs.
/// Under Team, retains All teams | BNZ Team | Client Team filters.
/// Individual operational permissions apply to BNZ Team Members only.
class AccessControlHubScreen extends StatefulWidget {
  const AccessControlHubScreen({super.key});

  @override
  State<AccessControlHubScreen> createState() => _AccessControlHubScreenState();
}

class _AccessControlHubScreenState extends State<AccessControlHubScreen> {
  int _tab = 0; // 0 = Team, 1 = Vendor
  String _teamFilter = 'All teams';
  String _clientFilter = 'All clients';

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final people = store.teamMembers.where((m) {
      if (_teamFilter == 'BNZ Team') return m.teamScope == 'BNZ Team';
      if (_teamFilter == 'Client Team') return m.teamScope == 'Client Team';
      return true;
    }).toList();

    final vendors = store.vendors.where((v) {
      if (_clientFilter != 'All clients') {
        return v.assignedClient == _clientFilter;
      }
      return true;
    }).toList();

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Access Control'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // 2-segment tab track: Team | Vendor
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: BnzColors.surfaceLavender,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: ['Team', 'Vendor']
                            .asMap()
                            .entries
                            .map((entry) {
                          final active = _tab == entry.key;
                          return Expanded(
                            child: GestureDetector(
                              key: ValueKey(
                                  'access_hub_tab_${entry.value.toLowerCase()}'),
                              onTap: () => setState(() => _tab = entry.key),
                              child: Container(
                                height: 36,
                                decoration: BoxDecoration(
                                  color: active
                                      ? BnzColors.white
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  entry.value,
                                  style: BnzTypography.fieldLabel(
                                    color: active
                                        ? BnzColors.deepPlum
                                        : BnzColors.textSecondary,
                                  ),
                                ),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    // Secondary filter pills
                    if (_tab == 0)
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: ['All teams', 'BNZ Team', 'Client Team']
                              .map((f) => _filterPill(
                                    label: f,
                                    selected: _teamFilter == f,
                                    onTap: () =>
                                        setState(() => _teamFilter = f),
                                  ))
                              .toList(),
                        ),
                      )
                    else
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            'All clients',
                            ...store.clients.map((c) => c.companyName),
                          ]
                              .map((f) => _filterPill(
                                    label: f,
                                    selected: _clientFilter == f,
                                    onTap: () =>
                                        setState(() => _clientFilter = f),
                                  ))
                              .toList(),
                        ),
                      ),
                    const SizedBox(height: 14),
                    Expanded(
                      child: _tab == 0
                          ? ListView.separated(
                              padding: const EdgeInsets.only(bottom: 16),
                              itemCount: people.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 12),
                              itemBuilder: (context, i) {
                                final m = people[i];
                                final isBnz = m.teamScope == 'BNZ Team';
                                final perms = m.accessPermissions;
                                final String badgeLabel;
                                final Color badgeBg;
                                final Color badgeFg;
                                if (!isBnz) {
                                  badgeLabel = 'Client Team';
                                  badgeBg = BnzColors.surfaceMuted;
                                  badgeFg = BnzColors.textSecondary;
                                } else if (perms.isAdmin) {
                                  badgeLabel = 'Admin';
                                  badgeBg = BnzColors.surfaceLavender;
                                  badgeFg = BnzColors.primaryMagenta;
                                } else if (perms.isViewOnly) {
                                  badgeLabel = 'View Only';
                                  badgeBg = const Color(0xFFF3F2F4);
                                  badgeFg = BnzColors.textSecondary;
                                } else {
                                  badgeLabel =
                                      '${perms.enabledCategoryCount}/14 Permitted';
                                  badgeBg = BnzColors.surfaceBlush;
                                  badgeFg = BnzColors.primaryMagenta;
                                }

                                return BnzCard(
                                  onTap: () => Navigator.of(context).pushNamed(
                                    AppRoutes.accessMemberDetail,
                                    arguments: m.id,
                                  ),
                                  child: Row(
                                    children: [
                                      BnzAvatar(
                                        initials: m.initials,
                                        imageAsset: m.photoAsset,
                                        photoBytes: m.photoBytes,
                                      ),
                                      const SizedBox(width: 14),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              m.fullName,
                                              style: BnzTypography.cardTitle(),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              '${m.designation} · ${m.teamScope}',
                                              style: BnzTypography.subtitle(),
                                            ),
                                            const SizedBox(height: 6),
                                            BnzStatusPill(
                                              label: badgeLabel,
                                              backgroundColor: badgeBg,
                                              textColor: badgeFg,
                                            ),
                                          ],
                                        ),
                                      ),
                                      const Icon(
                                        Icons.chevron_right,
                                        color: BnzColors.deepPlum,
                                      ),
                                    ],
                                  ),
                                );
                              },
                            )
                          : ListView.separated(
                              padding: const EdgeInsets.only(bottom: 16),
                              itemCount: vendors.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 12),
                              itemBuilder: (context, i) {
                                final v = vendors[i];
                                return BnzCard(
                                  onTap: () =>
                                      Navigator.of(context).pushNamed(
                                    AppRoutes.accessVendorFlow,
                                    arguments: v.id,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              v.companyName,
                                              style: BnzTypography.cardTitle(),
                                            ),
                                            const SizedBox(height: 4),
                                            Text(
                                              '${v.categoryType} · ${v.contactFullName}',
                                              style: BnzTypography.subtitle(),
                                            ),
                                          ],
                                        ),
                                      ),
                                      const Icon(
                                        Icons.chevron_right,
                                        color: BnzColors.deepPlum,
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(
              activeTab: BnzNavTab.team,
              variant: BnzNavVariant.venueAccess,
            ),
          ],
        ),
      ),
    );
  }

  Widget _filterPill({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          decoration: BoxDecoration(
            color: selected ? BnzColors.surfaceLavender : BnzColors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: selected ? BnzColors.borderSoftPlum : BnzColors.borderCard,
            ),
          ),
          child: Text(
            label,
            style: BnzTypography.badge(
              color: selected ? BnzColors.deepPlum : BnzColors.textSecondary,
            ),
          ),
        ),
      ),
    );
  }
}
