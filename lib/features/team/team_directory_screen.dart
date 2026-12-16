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

/// Figma 2173:1192 — Team Directory verbatim.
class TeamDirectoryScreen extends StatefulWidget {
  const TeamDirectoryScreen({super.key});

  @override
  State<TeamDirectoryScreen> createState() => _TeamDirectoryScreenState();
}

class _TeamDirectoryScreenState extends State<TeamDirectoryScreen> {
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
    final filtered = store.teamMembers
        .where((m) =>
            m.fullName.toLowerCase().contains(q) ||
            m.designation.toLowerCase().contains(q))
        .toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Team Directory'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  children: [
                    BnzSearchField(
                      controller: _searchCtrl,
                      hintText: 'Search Team Members',
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 18),
                    Expanded(
                      child: ListView.separated(
                        itemCount: filtered.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 16),
                        itemBuilder: (context, i) {
                          final member = filtered[i];
                          return InkWell(
                            onTap: () => Navigator.of(context).pushNamed(
                              AppRoutes.memberProfile,
                              arguments: member.id,
                            ),
                            borderRadius: BorderRadius.circular(10),
                            child: Row(
                              children: [
                                BnzAvatar(
                                  initials: member.initials,
                                  imageAsset: member.photoAsset,
                                  photoBytes: member.photoBytes,
                                ),
                                const SizedBox(width: 14),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        member.fullName,
                                        style: BnzTypography.cardTitle(
                                          color: BnzColors.inkPrimary,
                                        ).copyWith(fontSize: 15),
                                      ),
                                      const SizedBox(height: 2),
                                      Text(
                                        member.teamScope == 'Client Team'
                                            ? 'Client Team · ${member.designation}'
                                            : member.designation,
                                        style: BnzTypography.subtitle(),
                                      ),
                                    ],
                                  ),
                                ),
                                const Icon(
                                  Icons.chevron_right,
                                  color: BnzColors.primaryMagenta,
                                  size: 20,
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    if (store.canPerform(BnzActionPermission.addTeam))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: BnzCtaButton(
                          label: 'Add Team Member',
                          width: 200,
                          onPressed: () => Navigator.of(context)
                              .pushNamed(AppRoutes.addTeamMember),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.team),
          ],
        ),
      ),
    );
  }
}
