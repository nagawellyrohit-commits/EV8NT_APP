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

/// Figma 2015:85 — Member Profile with inline Clients / Events / Tasks tabs + Turn inactive action.
class MemberProfileScreen extends StatefulWidget {
  const MemberProfileScreen({super.key, this.memberId});

  final String? memberId;

  @override
  State<MemberProfileScreen> createState() => _MemberProfileScreenState();
}

class _MemberProfileScreenState extends State<MemberProfileScreen> {
  int _activeTab = 0; // 0 = Clients, 1 = Events, 2 = Tasks

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final member = store.teamMembers.firstWhere(
      (m) => m.id == widget.memberId,
      orElse: () => store.teamMembers.first,
    );

    final activeList = _activeTab == 0
        ? member.assignedClients
        : (_activeTab == 1 ? member.assignedEvents : member.assignedTasks);
    final tabKind = _activeTab == 0
        ? 'clients'
        : (_activeTab == 1 ? 'events' : 'tasks');
    final directReports = store.directReportsOf(member.id);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Member Profile',
              trailing: store.canPerform(BnzActionPermission.editTeamMember)
                  ? InkWell(
                      onTap: () => Navigator.of(context).pushNamed(
                        AppRoutes.editTeamMember,
                        arguments: member.id,
                      ),
                      child: const Icon(Icons.edit_outlined,
                          color: BnzColors.white, size: 20),
                    )
                  : null,
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        BnzAvatar(
                          initials: member.initials,
                          imageAsset: member.photoAsset,
                          photoBytes: member.photoBytes,
                          size: 56,
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(member.fullName,
                                  style: BnzTypography.cardTitle()),
                              const SizedBox(height: 2),
                              Text(member.designation,
                                  style: BnzTypography.subtitle()),
                              const SizedBox(height: 6),
                              BnzStatusPill(
                                label: member.status,
                                backgroundColor: member.status == 'Active'
                                    ? BnzColors.successSurface
                                    : BnzColors.errorSurface,
                                textColor: member.status == 'Active'
                                    ? BnzColors.successGreen
                                    : BnzColors.errorCrimson,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),
                    // Clickable counts: Clients / Events / Tasks
                    Row(
                      children: [
                        _metricTab(
                          count: member.assignedClients.length
                              .toString()
                              .padLeft(2, '0'),
                          label: 'Clients',
                          selected: _activeTab == 0,
                          onTap: () => setState(() => _activeTab = 0),
                        ),
                        const SizedBox(width: 10),
                        _metricTab(
                          count: member.assignedEvents.length
                              .toString()
                              .padLeft(2, '0'),
                          label: 'Events',
                          selected: _activeTab == 1,
                          onTap: () => setState(() => _activeTab = 1),
                        ),
                        const SizedBox(width: 10),
                        _metricTab(
                          count: member.assignedTasks.length
                              .toString()
                              .padLeft(2, '0'),
                          label: 'Tasks',
                          selected: _activeTab == 2,
                          onTap: () => setState(() => _activeTab = 2),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                _activeTab == 0
                                    ? 'Assigned Clients'
                                    : (_activeTab == 1
                                        ? 'Assigned Events'
                                        : 'Assigned Tasks'),
                                style: BnzTypography.cardTitle(),
                              ),
                              if (store
                                  .canPerform(BnzActionPermission.assignRecords))
                                GestureDetector(
                                  onTap: () => Navigator.of(context).pushNamed(
                                    AppRoutes.assignRecords,
                                    arguments: {
                                      'memberId': member.id,
                                      'kind': tabKind,
                                    },
                                  ),
                                  child: Text('Assign',
                                      style: BnzTypography.badge()),
                                ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          if (activeList.isEmpty)
                            Text('None assigned',
                                style: BnzTypography.subtitle())
                          else
                            for (final item in activeList)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 6),
                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.check_circle_outline,
                                      size: 16,
                                      color: BnzColors.primaryMagenta,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(item,
                                          style: BnzTypography.body()),
                                    ),
                                  ],
                                ),
                              ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Contact', style: BnzTypography.cardTitle()),
                          const SizedBox(height: 10),
                          _infoLine('Team / Client', member.teamScope),
                          _infoLine('Email', member.email),
                          _infoLine('Mobile Number', member.mobile),
                          _infoLine('Employee Code',
                              member.employeeCode.isEmpty
                                  ? 'Not provided'
                                  : member.employeeCode),
                          _infoLine(
                              'System Access Role', member.systemAccessRole),
                          _infoLine(
                              'Reporting Manager', member.reportingManager),
                          _infoLine(
                            'Direct Reports',
                            directReports.isEmpty
                                ? 'None'
                                : directReports
                                    .map((r) => r.fullName)
                                    .join(', '),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (member.status == 'Active' &&
                        member.canInviteMembers &&
                        member.accessPermissions.canInvite) ...[
                      BnzCtaButton(
                        label: 'My QR Code',
                        width: double.infinity,
                        onPressed: () => Navigator.of(context).pushNamed(
                          AppRoutes.myQrCode,
                          arguments: member.id,
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    BnzOutlineButton(
                      label: member.status == 'Active'
                          ? 'Turn inactive'
                          : 'Turn active',
                      fullWidth: true,
                      borderColor: BnzColors.errorCrimson,
                      textColor: BnzColors.errorCrimson,
                      onPressed: () {
                        member.status =
                            member.status == 'Active' ? 'Inactive' : 'Active';
                        store.updateTeamMember(member);
                        showBnzToast(
                          context,
                          'Member marked as ${member.status}',
                        );
                      },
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

  Widget _metricTab({
    required String count,
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: selected ? BnzColors.surfaceLavender : BnzColors.surfaceMuted,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected ? BnzColors.primaryMagenta : BnzColors.borderCard,
            ),
          ),
          child: Column(
            children: [
              Text(
                count,
                style: BnzTypography.sectionTitle(
                  color: BnzColors.primaryMagenta,
                ),
              ),
              const SizedBox(height: 2),
              Text(label, style: BnzTypography.caption()),
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoLine(String k, String v) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          SizedBox(width: 130, child: Text(k, style: BnzTypography.subtitle())),
          Expanded(child: Text(v, style: BnzTypography.body())),
        ],
      ),
    );
  }
}
