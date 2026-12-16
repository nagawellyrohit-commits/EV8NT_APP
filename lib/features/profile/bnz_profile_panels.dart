import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Sliding Right-Side Profile Panel + Left-Side Personal Information Panel
/// layered directly over the existing BNZ Dashboard inside [BnzMobileFrame].
///
/// Mirrors the reference Figma side-panel interaction:
/// - Dashboard -> Profile Icon -> Right-side Profile panel (~50% width, rounded left corners)
/// - Profile panel -> Personal Information -> Left-side Personal Information panel
///   (keeping Profile panel visible on the right; responsive width on smaller screens)
/// - Done / Close dismisses ONLY the Personal Information panel back to Profile panel
/// - Close / Backdrop / Device Back closes Profile panel back to Dashboard
class BnzProfilePanelsOverlay extends StatefulWidget {
  const BnzProfilePanelsOverlay({
    super.key,
    required this.profileOpen,
    required this.personalInfoOpen,
    required this.onOpenPersonalInfo,
    required this.onClosePersonalInfo,
    required this.onCloseAll,
  });

  final bool profileOpen;
  final bool personalInfoOpen;
  final VoidCallback onOpenPersonalInfo;
  final VoidCallback onClosePersonalInfo;
  final VoidCallback onCloseAll;

  @override
  State<BnzProfilePanelsOverlay> createState() =>
      _BnzProfilePanelsOverlayState();
}

class _BnzProfilePanelsOverlayState extends State<BnzProfilePanelsOverlay>
    with TickerProviderStateMixin {
  late final AnimationController _profileCtrl = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 260),
    reverseDuration: const Duration(milliseconds: 220),
    value: widget.profileOpen ? 1.0 : 0.0,
  );
  late final AnimationController _infoCtrl = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 260),
    reverseDuration: const Duration(milliseconds: 210),
    value: widget.personalInfoOpen ? 1.0 : 0.0,
  );

  late final Animation<double> _profileAnim = CurvedAnimation(
    parent: _profileCtrl,
    curve: Curves.easeOutCubic,
    reverseCurve: Curves.easeInCubic,
  );
  late final Animation<double> _infoAnim = CurvedAnimation(
    parent: _infoCtrl,
    curve: Curves.easeOutCubic,
    reverseCurve: Curves.easeInCubic,
  );

  @override
  void didUpdateWidget(covariant BnzProfilePanelsOverlay oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.profileOpen != oldWidget.profileOpen) {
      if (widget.profileOpen) {
        _profileCtrl.forward();
      } else {
        _profileCtrl.reverse();
      }
    }
    if (widget.personalInfoOpen != oldWidget.personalInfoOpen) {
      if (widget.personalInfoOpen) {
        _infoCtrl.forward();
      } else {
        _infoCtrl.reverse();
      }
    }
  }

  @override
  void dispose() {
    _profileCtrl.dispose();
    _infoCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([_profileCtrl, _infoCtrl]),
      builder: (context, _) {
        final showAnything = _profileCtrl.value > 0.001 || _infoCtrl.value > 0.001;
        if (!showAnything) return const SizedBox.shrink();

        final store = BnzStoreProvider.of(context);
        final user = store.activeUser;

        return LayoutBuilder(
          builder: (context, constraints) {
            final totalW = constraints.maxWidth;
            final totalH = constraints.maxHeight;

            // Right Profile panel: ~50% width on standard mobile (390px -> ~200px),
            // clamped so menu rows and toggle always remain comfortably readable.
            final double rightPanelW =
                (totalW * 0.515).clamp(196.0, 250.0).clamp(0.0, totalW * 0.78);

            // Left Personal Information panel: occupies remaining left half where space permits,
            // and expands slightly on narrower screens (<360px) to maintain readability.
            final double remainingLeft = totalW - rightPanelW;
            final double leftPanelW = totalW < 360
                ? (totalW * 0.62).clamp(200.0, totalW - 32.0)
                : remainingLeft.clamp(186.0, 260.0);

            final double rightOffset = (1.0 - _profileAnim.value) * rightPanelW;
            final double leftOffset = -(1.0 - _infoAnim.value) * leftPanelW;

            final double scrimAlpha =
                (_profileAnim.value * 0.16).clamp(0.0, 0.22);

            return Stack(
              children: [
                // Subtle translucent backdrop over existing dashboard
                Positioned.fill(
                  child: GestureDetector(
                    key: const ValueKey('profile_overlay_backdrop'),
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      if (widget.personalInfoOpen) {
                        widget.onClosePersonalInfo();
                      } else {
                        widget.onCloseAll();
                      }
                    },
                    child: Container(
                      color: Color.fromRGBO(20, 6, 24, scrimAlpha),
                    ),
                  ),
                ),

                // RIGHT-SIDE PROFILE PANEL (Reference Image 01)
                Positioned(
                  top: 0,
                  bottom: 0,
                  right: -rightOffset,
                  width: rightPanelW,
                  child: Material(
                    color: BnzColors.white,
                    elevation: 12,
                    shadowColor: const Color(0x281B0820),
                    borderRadius: const BorderRadius.horizontal(
                      left: Radius.circular(20),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: _RightProfilePanelContent(
                      user: user,
                      fallbackName: store.activeUserName,
                      notificationsEnabled: store.notificationsEnabled,
                      personalInfoActive: widget.personalInfoOpen,
                      onClose: widget.onCloseAll,
                      onOpenPersonalInfo: widget.onOpenPersonalInfo,
                      onOpenMyQr: () {
                        widget.onCloseAll();
                        Navigator.of(context).pushNamed(
                          AppRoutes.myQrCode,
                          arguments: store.activeUserId,
                        );
                      },
                      onToggleNotifications: (val) {
                        store.setNotificationsEnabled(val);
                        showBnzToast(
                          context,
                          val
                              ? 'Notifications turned on.'
                              : 'Notifications turned off.',
                        );
                      },
                      onUnavailableAction: (label) {
                        showBnzToast(
                          context,
                          '$label is not yet available.',
                        );
                      },
                      onLogout: () {
                        widget.onCloseAll();
                        store.signOut();
                        Navigator.of(context).pushNamedAndRemoveUntil(
                          AppRoutes.welcome,
                          (_) => false,
                        );
                      },
                    ),
                  ),
                ),

                // LEFT-SIDE PERSONAL INFORMATION PANEL (Reference Image 02)
                if (_infoCtrl.value > 0.001)
                  Positioned(
                    top: (totalH * 0.075).clamp(48.0, 68.0),
                    bottom: 14,
                    left: leftOffset,
                    width: leftPanelW,
                    child: Material(
                      color: BnzColors.white,
                      elevation: 14,
                      shadowColor: const Color(0x301B0820),
                      borderRadius: const BorderRadius.only(
                        topLeft: Radius.circular(20),
                        topRight: Radius.circular(20),
                        bottomRight: Radius.circular(20),
                        bottomLeft: Radius.circular(14),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: _LeftPersonalInfoPanelContent(
                        user: user,
                        fallbackName: store.activeUserName,
                        onDone: widget.onClosePersonalInfo,
                      ),
                    ),
                  ),
              ],
            );
          },
        );
      },
    );
  }
}

class _RightProfilePanelContent extends StatelessWidget {
  const _RightProfilePanelContent({
    required this.user,
    required this.fallbackName,
    required this.notificationsEnabled,
    required this.personalInfoActive,
    required this.onClose,
    required this.onOpenPersonalInfo,
    required this.onOpenMyQr,
    required this.onToggleNotifications,
    required this.onUnavailableAction,
    required this.onLogout,
  });

  final TeamMemberModel? user;
  final String fallbackName;
  final bool notificationsEnabled;
  final bool personalInfoActive;
  final VoidCallback onClose;
  final VoidCallback onOpenPersonalInfo;
  final VoidCallback onOpenMyQr;
  final ValueChanged<bool> onToggleNotifications;
  final ValueChanged<String> onUnavailableAction;
  final VoidCallback onLogout;

  @override
  Widget build(BuildContext context) {
    final fullName =
        user != null && user!.fullName.trim().isNotEmpty ? user!.fullName : fallbackName;
    final initial =
        fullName.trim().isNotEmpty ? fullName.trim()[0].toUpperCase() : 'U';
    final roleText = user != null
        ? (user!.designation.trim().isNotEmpty
            ? user!.designation.trim()
            : user!.accessPermissions.roleLabel)
        : 'BNZ Team Member';

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 14, 12, 18),
        child: Column(
          children: [
            // Header row: Profile title centered + Close icon top-right
            SizedBox(
              width: double.infinity,
              height: 36,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  Text(
                    'Profile',
                    style: GoogleFonts.dmSans(
                      fontSize: 16.5,
                      fontWeight: FontWeight.w700,
                      color: BnzColors.inkPrimary,
                    ),
                  ),
                  Positioned(
                    right: 0,
                    child: InkWell(
                      key: const ValueKey('profile_panel_close_btn'),
                      onTap: onClose,
                      borderRadius: BorderRadius.circular(18),
                      child: const SizedBox(
                        width: 32,
                        height: 32,
                        child: Icon(
                          Icons.close_rounded,
                          size: 20,
                          color: BnzColors.inkPrimary,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            // Scrollable profile details + menu items
            Expanded(
              child: SingleChildScrollView(
                child: Column(
                  children: [
                    // Circular photo or uppercase initial
                    BnzAvatar(
                      initials: initial,
                      imageAsset: user?.photoAsset,
                      photoBytes: user?.photoBytes,
                      size: 76,
                    ),
                    const SizedBox(height: 12),
                    Text(
                      fullName,
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.dmSans(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: BnzColors.inkPrimary,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: BnzColors.surfaceLavender,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        roleText,
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.dmSans(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: BnzColors.primaryMagenta,
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    // 6 compact menu rows matching Reference Image 01 + My QR Code
                    _ProfileMenuRow(
                      rowKey: const ValueKey('profile_menu_personal_info'),
                      icon: Icons.person_outline_rounded,
                      label: 'Personal Information',
                      highlighted: personalInfoActive,
                      onTap: onOpenPersonalInfo,
                    ),
                    _divider(),
                    _ProfileMenuRow(
                      rowKey: const ValueKey('profile_menu_my_qr'),
                      icon: Icons.qr_code_2_rounded,
                      label: 'My QR Code',
                      onTap: onOpenMyQr,
                    ),
                    _divider(),
                    _ProfileMenuRow(
                      rowKey: const ValueKey('profile_menu_security'),
                      icon: Icons.lock_outline_rounded,
                      label: 'Account Security',
                      onTap: () => onUnavailableAction('Account Security'),
                    ),
                    _divider(),
                    _NotificationsMenuRow(
                      enabled: notificationsEnabled,
                      onChanged: onToggleNotifications,
                    ),
                    _divider(),
                    _ProfileMenuRow(
                      rowKey: const ValueKey('profile_menu_preferences'),
                      icon: Icons.tune_rounded,
                      label: 'Preferences',
                      onTap: () => onUnavailableAction('Preferences'),
                    ),
                    _divider(),
                    _ProfileMenuRow(
                      rowKey: const ValueKey('profile_menu_help'),
                      icon: Icons.help_outline_rounded,
                      label: 'Help & Support',
                      onTap: () => onUnavailableAction('Help & Support'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            // Bottom Logout button matching Reference Image 01
            InkWell(
              key: const ValueKey('profile_logout_btn'),
              onTap: onLogout,
              borderRadius: BorderRadius.circular(12),
              child: Container(
                height: 42,
                width: double.infinity,
                decoration: BoxDecoration(
                  color: BnzColors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: BnzColors.surfaceLavender,
                    width: 1.2,
                  ),
                ),
                alignment: Alignment.center,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.logout_rounded,
                      size: 16,
                      color: BnzColors.primaryMagenta,
                    ),
                    const SizedBox(width: 7),
                    Text(
                      'Logout',
                      style: GoogleFonts.dmSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: BnzColors.primaryMagenta,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _divider() => const Padding(
        padding: EdgeInsets.only(left: 28),
        child: Divider(
          height: 1,
          thickness: 1,
          color: BnzColors.surfaceLavender,
        ),
      );
}

class _ProfileMenuRow extends StatelessWidget {
  const _ProfileMenuRow({
    required this.rowKey,
    required this.icon,
    required this.label,
    required this.onTap,
    this.highlighted = false,
  });

  final Key rowKey;
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      key: rowKey,
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 2),
        decoration: highlighted
            ? BoxDecoration(
                color: BnzColors.surfaceBlush,
                borderRadius: BorderRadius.circular(8),
              )
            : null,
        child: Row(
          children: [
            Icon(
              icon,
              size: 18,
              color: BnzColors.primaryMagenta,
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.dmSans(
                  fontSize: 11.5,
                  fontWeight: highlighted ? FontWeight.w700 : FontWeight.w500,
                  color: highlighted
                      ? BnzColors.primaryMagenta
                      : BnzColors.inkPrimary,
                ),
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              size: 16,
              color: BnzColors.textSecondary,
            ),
          ],
        ),
      ),
    );
  }
}

class _NotificationsMenuRow extends StatelessWidget {
  const _NotificationsMenuRow({
    required this.enabled,
    required this.onChanged,
  });

  final bool enabled;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      key: const ValueKey('profile_menu_notifications'),
      onTap: () => onChanged(!enabled),
      borderRadius: BorderRadius.circular(8),
      child: SizedBox(
        height: 44,
        child: Row(
          children: [
            const Icon(
              Icons.notifications_none_rounded,
              size: 18,
              color: BnzColors.primaryMagenta,
            ),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                'Notifications',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.dmSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w500,
                  color: BnzColors.inkPrimary,
                ),
              ),
            ),
            GestureDetector(
              key: const ValueKey('profile_notifications_toggle'),
              onTap: () => onChanged(!enabled),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                width: 36,
                height: 20,
                padding: const EdgeInsets.all(2.5),
                decoration: BoxDecoration(
                  color: enabled
                      ? BnzColors.primaryMagenta
                      : const Color(0xFFD5CED4),
                  borderRadius: BorderRadius.circular(11),
                ),
                alignment:
                    enabled ? Alignment.centerRight : Alignment.centerLeft,
                child: Container(
                  width: 15,
                  height: 15,
                  decoration: const BoxDecoration(
                    color: BnzColors.white,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LeftPersonalInfoPanelContent extends StatelessWidget {
  const _LeftPersonalInfoPanelContent({
    required this.user,
    required this.fallbackName,
    required this.onDone,
  });

  final TeamMemberModel? user;
  final String fallbackName;
  final VoidCallback onDone;

  @override
  Widget build(BuildContext context) {
    final fullName =
        user != null && user!.fullName.trim().isNotEmpty ? user!.fullName : fallbackName;
    final initial =
        fullName.trim().isNotEmpty ? fullName.trim()[0].toUpperCase() : 'U';

    final entries = <({String label, String value, bool highlight})>[];

    void addIfPresent(String label, String? raw, {bool highlight = false}) {
      final v = raw?.trim() ?? '';
      if (v.isNotEmpty) {
        entries.add((label: label, value: v, highlight: highlight));
      }
    }

    if (user != null) {
      addIfPresent('First Name', user!.firstName);
      addIfPresent('Last Name', user!.lastName);
      addIfPresent('Mobile Number', user!.mobile, highlight: true);
      addIfPresent('Email ID', user!.email);
      addIfPresent('Organisation', user!.workspaceName);
      addIfPresent(
        'Employee / User ID',
        user!.employeeCode.trim().isNotEmpty ? user!.employeeCode : user!.id,
      );
      addIfPresent('Designation', user!.designation);
      addIfPresent('Reporting Manager', user!.reportingManager);
      addIfPresent('Marital Status', user!.maritalStatus);
      addIfPresent('Date of Birth', user!.dateOfBirth);
      if (user!.maritalStatus.trim().toLowerCase() == 'married') {
        addIfPresent('Date of Anniversary', user!.dateOfAnniversary);
      }
    } else {
      addIfPresent('Name', fallbackName);
      addIfPresent('Organisation', 'BNZ Luxury World');
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 14, 12, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header: Personal Information + Close X
          Row(
            children: [
              Expanded(
                child: Text(
                  'Personal Information',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.dmSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: BnzColors.inkPrimary,
                  ),
                ),
              ),
              InkWell(
                key: const ValueKey('personal_info_close_btn'),
                onTap: onDone,
                borderRadius: BorderRadius.circular(14),
                child: const SizedBox(
                  width: 28,
                  height: 28,
                  child: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: BnzColors.inkPrimary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          // Independently scrollable read-only personal details
          Expanded(
            child: SingleChildScrollView(
              key: const ValueKey('personal_info_scroll_view'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: BnzAvatar(
                      initials: initial,
                      imageAsset: user?.photoAsset,
                      photoBytes: user?.photoBytes,
                      size: 72,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Personal Details',
                    style: BnzTypography.caption(
                      color: BnzColors.primaryMagenta,
                    ).copyWith(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  for (final item in entries) ...[
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: BnzColors.white,
                        borderRadius: BorderRadius.circular(11),
                        border: Border.all(
                          color: BnzColors.surfaceLavender,
                          width: 1,
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.label,
                            style: GoogleFonts.dmSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: item.highlight
                                  ? BnzColors.primaryMagenta
                                  : BnzColors.inkPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            item.value,
                            style: GoogleFonts.dmSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w400,
                              color: BnzColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          // Bottom Done button matching Reference Image 02
          GestureDetector(
            key: const ValueKey('personal_info_done_btn'),
            onTap: onDone,
            child: Container(
              height: 40,
              width: double.infinity,
              decoration: BoxDecoration(
                gradient: BnzColors.buttonHorizontalGradient,
                borderRadius: BorderRadius.circular(10),
                boxShadow: BnzColors.subtleShadow,
              ),
              alignment: Alignment.center,
              child: Text(
                'Done',
                style: GoogleFonts.dmSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: BnzColors.white,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
