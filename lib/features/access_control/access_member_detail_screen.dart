import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Individual Team Member Access Control Screen.
///
/// For BNZ Team Members: displays Member Summary, Default Access (View Only)
/// banner, 14-card 2-column operational permission grid with granular
/// sub-operation configuration for management categories, Select All / Clear All,
/// Save Access Permissions CTA, plus independent Reporting & Record Assignments.
///
/// For Client Team Members: displays existing record/reporting details unchanged
/// (Client Team operational permissions are excluded from this phase).
class AccessMemberDetailScreen extends StatefulWidget {
  const AccessMemberDetailScreen({super.key, this.memberId});

  final String? memberId;

  @override
  State<AccessMemberDetailScreen> createState() =>
      _AccessMemberDetailScreenState();
}

class _AccessMemberDetailScreenState extends State<AccessMemberDetailScreen> {
  bool _initialized = false;
  late Set<BnzActionPermission> _draftActions;

  void _syncDraftFromMember(TeamMemberModel member) {
    if (_initialized) return;
    _draftActions = Set<BnzActionPermission>.from(
      member.accessPermissions.grantedActions,
    );
    _initialized = true;
  }

  int get _enabledCategoryCount => BnzPermissionCategory.values
      .where((c) => c.operations.any(_draftActions.contains))
      .length;

  void _selectAll() {
    setState(() {
      _draftActions = Set<BnzActionPermission>.from(BnzActionPermission.values);
    });
  }

  void _clearAll() {
    setState(() {
      _draftActions = <BnzActionPermission>{};
    });
  }

  Future<void> _handleCategoryTap(
    BnzPermissionCategory category, {
    bool checkboxDirectTap = false,
  }) async {
    final currentlyEnabled = category.operations.any(_draftActions.contains);

    // Single-action categories toggle directly on tap
    if (!category.hasMultipleOperations) {
      final op = category.operations.first;
      setState(() {
        if (_draftActions.contains(op)) {
          _draftActions.remove(op);
        } else {
          _draftActions.add(op);
        }
      });
      return;
    }

    // If Admin directly taps the checked box of an enabled multi-op category, clear it
    if (checkboxDirectTap && currentlyEnabled) {
      setState(() {
        _draftActions.removeAll(category.operations);
      });
      return;
    }

    // Multi-operation management category: open granular sub-operation picker
    // (never auto-grants all operations on selection).
    final tempSelected = category.operations
        .where(_draftActions.contains)
        .toSet();

    final result = await showModalBottomSheet<Set<BnzActionPermission>>(
      context: context,
      backgroundColor: BnzColors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(
                      category.icon,
                      size: 20,
                      color: BnzColors.primaryMagenta,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        '${category.label} Permissions',
                        style: BnzTypography.cardTitle(),
                      ),
                    ),
                    InkWell(
                      onTap: () => Navigator.of(ctx).pop(),
                      borderRadius: BorderRadius.circular(14),
                      child: const Padding(
                        padding: EdgeInsets.all(4),
                        child: Icon(
                          Icons.close_rounded,
                          size: 20,
                          color: BnzColors.textSecondary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${tempSelected.length}/${category.operations.length} selected',
                      style: BnzTypography.caption(
                        color: BnzColors.primaryMagenta,
                      ).copyWith(fontWeight: FontWeight.w600),
                    ),
                    Row(
                      children: [
                        GestureDetector(
                          onTap: () => setModalState(
                            () => tempSelected.addAll(category.operations),
                          ),
                          child: Text(
                            'Select All',
                            style: BnzTypography.caption(
                              color: BnzColors.primaryMagenta,
                            ).copyWith(fontWeight: FontWeight.w600),
                          ),
                        ),
                        const SizedBox(width: 14),
                        GestureDetector(
                          onTap: () =>
                              setModalState(() => tempSelected.clear()),
                          child: Text(
                            'Clear',
                            style: BnzTypography.caption(
                              color: BnzColors.textSecondary,
                            ).copyWith(fontWeight: FontWeight.w600),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                for (final op in category.operations) ...[
                  InkWell(
                    key: ValueKey('sub_perm_${op.name}'),
                    onTap: () => setModalState(() {
                      if (tempSelected.contains(op)) {
                        tempSelected.remove(op);
                      } else {
                        tempSelected.add(op);
                      }
                    }),
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 11,
                      ),
                      decoration: BoxDecoration(
                        color: tempSelected.contains(op)
                            ? BnzColors.surfaceBlush
                            : BnzColors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: tempSelected.contains(op)
                              ? BnzColors.primaryMagenta
                              : const Color(0xFFE6DFE4),
                        ),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              op.label,
                              style: BnzTypography.fieldLabel(
                                color: tempSelected.contains(op)
                                    ? BnzColors.primaryMagenta
                                    : BnzColors.inkPrimary,
                              ),
                            ),
                          ),
                          _compactCheckbox(checked: tempSelected.contains(op)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                const SizedBox(height: 10),
                BnzCtaButton(
                  key: const ValueKey('sub_perm_apply_btn'),
                  label: 'Apply Permissions',
                  onPressed: () => Navigator.of(ctx).pop(tempSelected),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    if (result != null && mounted) {
      setState(() {
        _draftActions.removeAll(category.operations);
        _draftActions.addAll(result);
      });
    }
  }

  Future<String?> _showSelectionSheet({
    required String title,
    required String subtitle,
    required List<String> options,
  }) {
    return showModalBottomSheet<String>(
      context: context,
      backgroundColor: BnzColors.warmCanvas,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: BnzTypography.cardTitle()),
              const SizedBox(height: 4),
              Text(subtitle, style: BnzTypography.subtitle()),
              const SizedBox(height: 14),
              for (final opt in options) ...[
                BnzCard(
                  onTap: () => Navigator.of(ctx).pop(opt),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(opt, style: BnzTypography.fieldLabel()),
                      ),
                      const Icon(
                        Icons.chevron_right,
                        color: BnzColors.deepPlum,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
              ],
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  child: const Text('Cancel'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final member = store.teamMembers.firstWhere(
      (m) => m.id == widget.memberId,
      orElse: () => store.teamMembers.first,
    );
    _syncDraftFromMember(member);

    final isBnzMember = member.teamScope == 'BNZ Team';
    final isTargetAdmin = member.accessPermissions.isAdmin;
    final eligibleManagers = store.eligibleManagersFor(
      teamScope: member.teamScope,
      clientName: member.clientName,
      workspaceId: member.workspaceId,
      excludeMemberId: member.id,
    );
    final directReports = store.directReportsOf(member.id);

    return BnzMobileFrame(
      backgroundColor: BnzColors.white,
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Team Member Access'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Member summary header matching reference screenshot
                    Row(
                      children: [
                        BnzAvatar(
                          initials: member.initials,
                          imageAsset: member.photoAsset,
                          photoBytes: member.photoBytes,
                          size: 46,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                member.fullName,
                                style: GoogleFonts.dmSans(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w700,
                                  color: BnzColors.inkPrimary,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${member.designation} · ${member.teamScope}',
                                style: GoogleFonts.dmSans(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w400,
                                  color: BnzColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Default Access strip matching reference screenshot
                    Container(
                      height: 42,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF3F2F4),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.visibility_outlined,
                            size: 17,
                            color: BnzColors.primaryMagenta,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Default Access',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.dmSans(
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                                color: BnzColors.inkPrimary,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            isTargetAdmin ? 'Full Admin' : 'View Only',
                            style: GoogleFonts.dmSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              color: isTargetAdmin
                                  ? BnzColors.primaryMagenta
                                  : BnzColors.inkPrimary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),

                    if (!isBnzMember) ...[
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: BnzColors.surfaceMuted,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: BnzColors.borderCard),
                        ),
                        child: Text(
                          'Client Team operational permissions are managed separately during the Client Dashboard phase.',
                          style: BnzTypography.subtitle(),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ] else if (isTargetAdmin) ...[
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: BnzColors.surfaceBlush,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: BnzColors.borderSoftPlum),
                        ),
                        child: Text(
                          '${member.fullName} holds full BNZ Admin / Super Admin privileges across all 14 operational categories.',
                          style: BnzTypography.subtitle(
                            color: BnzColors.primaryMagenta,
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ] else ...[
                      // Grant Action Permissions header + live count
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              'Grant Action Permissions',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.dmSans(
                                fontSize: 14.5,
                                fontWeight: FontWeight.w700,
                                color: BnzColors.inkPrimary,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '$_enabledCategoryCount/14',
                            key: const ValueKey('access_enabled_count'),
                            style: GoogleFonts.dmSans(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: BnzColors.primaryMagenta,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      // Select All | Clear All row
                      Row(
                        children: [
                          GestureDetector(
                            key: const ValueKey('access_select_all_btn'),
                            onTap: _selectAll,
                            child: Text(
                              'Select All',
                              style: GoogleFonts.dmSans(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w600,
                                color: BnzColors.primaryMagenta,
                              ),
                            ),
                          ),
                          const Spacer(),
                          GestureDetector(
                            key: const ValueKey('access_clear_all_btn'),
                            onTap: _clearAll,
                            child: Text(
                              'Clear All',
                              style: GoogleFonts.dmSans(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w500,
                                color: BnzColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),

                      // Compact 2-column grid of the 14 permission categories
                      GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: BnzPermissionCategory.values.length,
                        gridDelegate:
                            const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          mainAxisSpacing: 10,
                          crossAxisSpacing: 10,
                          mainAxisExtent: 98,
                        ),
                        itemBuilder: (context, index) {
                          final cat = BnzPermissionCategory.values[index];
                          final grantedInCat = cat.operations
                              .where(_draftActions.contains)
                              .length;
                          final selected = grantedInCat > 0;
                          final String statusText;
                          if (!selected) {
                            statusText = cat.isCreationAction
                                ? 'Not permitted'
                                : 'View only';
                          } else if (cat.hasMultipleOperations &&
                              grantedInCat < cat.operations.length) {
                            statusText =
                                '$grantedInCat/${cat.operations.length} Permitted';
                          } else {
                            statusText = 'Permitted';
                          }

                          return InkWell(
                            key: ValueKey('perm_card_${cat.name}'),
                            onTap: () => _handleCategoryTap(cat),
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
                              decoration: BoxDecoration(
                                color: selected
                                    ? const Color(0xFFFBF2F8)
                                    : BnzColors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: selected
                                      ? BnzColors.primaryMagenta
                                      : const Color(0xFFE6DFE4),
                                  width: selected ? 1.2 : 1.0,
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Icon(
                                        cat.icon,
                                        size: 18,
                                        color: selected
                                            ? BnzColors.primaryMagenta
                                            : BnzColors.textSecondary,
                                      ),
                                      const Spacer(),
                                      GestureDetector(
                                        key: ValueKey(
                                            'perm_checkbox_${cat.name}'),
                                        onTap: () => _handleCategoryTap(
                                          cat,
                                          checkboxDirectTap: true,
                                        ),
                                        child: _compactCheckbox(
                                          checked: selected,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const Spacer(),
                                  Text(
                                    cat.label,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.dmSans(
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                      color: BnzColors.inkPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          statusText,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: GoogleFonts.dmSans(
                                            fontSize: 11.5,
                                            fontWeight: selected
                                                ? FontWeight.w500
                                                : FontWeight.w400,
                                            color: selected
                                                ? BnzColors.primaryMagenta
                                                : BnzColors.textSecondary,
                                          ),
                                        ),
                                      ),
                                      if (cat.hasMultipleOperations)
                                        Icon(
                                          Icons.tune_rounded,
                                          size: 12,
                                          color: selected
                                              ? BnzColors.primaryMagenta
                                              : BnzColors.textMuted,
                                        ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 16),

                      // Subtle lock hint
                      Row(
                        children: [
                          const Icon(
                            Icons.lock_outline_rounded,
                            size: 15,
                            color: BnzColors.textSecondary,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              'Unselected actions remain restricted.',
                              style: GoogleFonts.dmSans(
                                fontSize: 12,
                                color: BnzColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                    ],

                    // Independent Reporting & Record-Level Assignments (preserved)
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Reporting & Record Assignments',
                            style: BnzTypography.cardTitle(),
                          ),
                          const SizedBox(height: 10),
                          _navRow(
                            label: 'Reports to',
                            value: member.reportingManager,
                            onTap: () async {
                              final options = <String>[
                                ...eligibleManagers.map((m) => m.fullName),
                                'Unassigned',
                              ];
                              final picked = await _showSelectionSheet(
                                title: 'Change reporting manager',
                                subtitle:
                                    'Workspace-scoped managers (${member.workspaceName}). Reporting does not transfer admin permissions.',
                                options: options,
                              );
                              if (picked != null) {
                                if (picked == 'Unassigned') {
                                  member.reportingManager = 'Unassigned';
                                  member.reportingManagerId = null;
                                } else {
                                  final mgr = eligibleManagers
                                      .where((m) => m.fullName == picked)
                                      .firstOrNull;
                                  member.reportingManager =
                                      mgr?.fullName ?? picked;
                                  member.reportingManagerId = mgr?.id;
                                }
                                store.updateTeamMember(member);
                              }
                            },
                          ),
                          const Divider(color: BnzColors.borderDivider),
                          _navRow(
                            label: 'Assigned clients',
                            value: member.assignedClients.isEmpty
                                ? 'No assigned clients'
                                : member.assignedClients.join(' · '),
                            onTap: () async {
                              final clientNames = store.clients
                                  .map((c) => c.companyName)
                                  .toList();
                              final options = <String>[
                                ...clientNames,
                                if (clientNames.length >= 2)
                                  clientNames.join(' · '),
                                'No assigned clients',
                              ];
                              final picked = await _showSelectionSheet(
                                title: 'Assign Client',
                                subtitle:
                                    'Record-level client scope (independent of operational permissions).',
                                options: options,
                              );
                              if (picked != null) {
                                member.assignedClients =
                                    picked == 'No assigned clients'
                                        ? []
                                        : picked.split(' · ');
                                store.updateTeamMember(member);
                              }
                            },
                          ),
                          const Divider(color: BnzColors.borderDivider),
                          _navRow(
                            label: 'Assigned events',
                            value: member.assignedEvents.isEmpty
                                ? 'No assigned events'
                                : member.assignedEvents.join(', '),
                            onTap: () async {
                              final picked = await _showSelectionSheet(
                                title: 'Assign Event',
                                subtitle:
                                    'Record-level event scope (independent of operational permissions).',
                                options: [
                                  ...store.events.map((e) => e.name),
                                  'No assigned events',
                                ],
                              );
                              if (picked != null) {
                                member.assignedEvents =
                                    picked == 'No assigned events'
                                        ? []
                                        : [picked];
                                store.updateTeamMember(member);
                              }
                            },
                          ),
                          const SizedBox(height: 6),
                          Text(
                            directReports.isEmpty
                                ? 'Direct reports · None'
                                : 'Direct reports (${directReports.length}) · ${directReports.map((r) => r.fullName).join(', ')}',
                            style: BnzTypography.caption(),
                          ),
                        ],
                      ),
                    ),
                    if (isBnzMember && !isTargetAdmin) ...[
                      const SizedBox(height: 22),
                      BnzCtaButton(
                        key: const ValueKey('access_save_permissions_btn'),
                        label: 'Save Access Permissions',
                        onPressed: () {
                          final res = store.saveMemberActionPermissions(
                            member.id,
                            _draftActions,
                          );
                          if (!res.ok) {
                            showBnzToast(
                              context,
                              res.error ?? 'Unable to save permissions.',
                              isError: true,
                            );
                            return;
                          }
                          showBnzToast(
                            context,
                            _draftActions.isEmpty
                                ? '${member.fullName} set to View Only.'
                                : 'Saved $_enabledCategoryCount/14 permissions for ${member.fullName}.',
                          );
                        },
                      ),
                      const SizedBox(height: 8),
                      Center(
                        child: Text(
                          'Tap any action to grant or revoke permission.',
                          style: GoogleFonts.dmSans(
                            fontSize: 11.5,
                            color: BnzColors.textSecondary,
                          ),
                        ),
                      ),
                    ],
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

  Widget _compactCheckbox({required bool checked}) {
    return Container(
      width: 19,
      height: 19,
      decoration: BoxDecoration(
        color: checked ? BnzColors.primaryMagenta : BnzColors.white,
        borderRadius: BorderRadius.circular(5),
        border: Border.all(
          color: checked ? BnzColors.primaryMagenta : const Color(0xFFD0C9CF),
          width: 1.3,
        ),
      ),
      alignment: Alignment.center,
      child: checked
          ? const Icon(
              Icons.check_rounded,
              size: 13,
              color: BnzColors.white,
            )
          : null,
    );
  }

  Widget _navRow({
    required String label,
    required String value,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label, style: BnzTypography.caption()),
                  const SizedBox(height: 2),
                  Text(value, style: BnzTypography.fieldLabel()),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: BnzColors.deepPlum),
          ],
        ),
      ),
    );
  }
}
