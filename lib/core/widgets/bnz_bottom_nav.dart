import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:google_fonts/google_fonts.dart';
import '../routes/app_routes.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

enum BnzNavTab { home, events, team, clients, updates }

/// Preserves the exact two Figma bottom-nav variants verbatim:
/// - [main]: Home | Events | Team | Clients | Updates (bordered capsule, single active tab)
/// - [venueAccess]: Home | Clients | Events | Team | Updates (borderless capsule, all icons magenta)
enum BnzNavVariant { main, venueAccess }

class BnzBottomNav extends StatelessWidget {
  const BnzBottomNav({
    super.key,
    required this.activeTab,
    this.variant = BnzNavVariant.main,
  });

  final BnzNavTab activeTab;
  final BnzNavVariant variant;

  void _navigateToTab(BuildContext context, BnzNavTab tab) {
    final route = switch (tab) {
      BnzNavTab.home => AppRoutes.homeAdmin,
      BnzNavTab.events => AppRoutes.allEvents,
      BnzNavTab.team => AppRoutes.teamDirectory,
      BnzNavTab.clients => AppRoutes.clientDirectory,
      BnzNavTab.updates => AppRoutes.updates,
    };
    if (ModalRoute.of(context)?.settings.name == route) return;
    Navigator.of(context).pushNamedAndRemoveUntil(
      route,
      (r) => r.settings.name == AppRoutes.homeAdmin || route == AppRoutes.homeAdmin ? false : r.isFirst,
    );
  }

  @override
  Widget build(BuildContext context) {
    final isVenueAccess = variant == BnzNavVariant.venueAccess;
    final orderedTabs = isVenueAccess
        ? const [
            BnzNavTab.home,
            BnzNavTab.clients,
            BnzNavTab.events,
            BnzNavTab.team,
            BnzNavTab.updates,
          ]
        : const [
            BnzNavTab.home,
            BnzNavTab.events,
            BnzNavTab.team,
            BnzNavTab.clients,
            BnzNavTab.updates,
          ];

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.fromLTRB(22, 6, 22, isVenueAccess ? 12 : 8),
        child: Container(
          height: 62,
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(isVenueAccess ? 18 : 25),
            border: isVenueAccess
                ? null
                : Border.all(color: BnzColors.borderNavCapsule, width: 1),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: orderedTabs.map((tab) {
              final isActive = tab == activeTab;
              final iconColor = isVenueAccess
                  ? BnzColors.primaryMagenta
                  : (isActive ? BnzColors.accentMagenta : BnzColors.inkPrimary);
              final textColor = isVenueAccess
                  ? BnzColors.inkPrimary
                  : (isActive ? BnzColors.accentMagenta : BnzColors.inkPrimary);

              return Expanded(
                child: InkWell(
                  onTap: () => _navigateToTab(context, tab),
                  borderRadius: BorderRadius.circular(24),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      SizedBox(
                        width: 21,
                        height: 21,
                        child: Center(
                          child: SvgPicture.asset(
                            _svgFor(tab),
                            width: tab == BnzNavTab.clients ? 19 : 21,
                            height: tab == BnzNavTab.clients ? 17 : 21,
                            colorFilter: ColorFilter.mode(
                              iconColor,
                              BlendMode.srcIn,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        _labelFor(tab),
                        style: GoogleFonts.dmSans(
                          fontSize: 10,
                          fontWeight: FontWeight.w400,
                          color: textColor,
                          height: 1.1,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ),
      ),
    );
  }

  String _svgFor(BnzNavTab tab) {
    return switch (tab) {
      BnzNavTab.home => 'assets/images/home/nav_home.svg',
      BnzNavTab.events => 'assets/images/home/nav_events.svg',
      BnzNavTab.team => 'assets/images/home/nav_team.svg',
      BnzNavTab.clients => 'assets/images/home/nav_clients.svg',
      BnzNavTab.updates => 'assets/images/home/nav_updates.svg',
    };
  }

  String _labelFor(BnzNavTab tab) {
    return switch (tab) {
      BnzNavTab.home => 'Home',
      BnzNavTab.events => 'Events',
      BnzNavTab.team => 'Team',
      BnzNavTab.clients => 'Clients',
      BnzNavTab.updates => 'Updates',
    };
  }
}

/// 2-tab Vendor Workspace bottom navigation (2173:650 — My Tasks | Profile).
class BnzVendorBottomNav extends StatelessWidget {
  const BnzVendorBottomNav({
    super.key,
    required this.activeIndex,
    required this.onSelect,
  });

  final int activeIndex; // 0 = My Tasks, 1 = Profile
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 6, 24, 14),
        child: Container(
          height: 46,
          padding: const EdgeInsets.all(2),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: BnzColors.borderNavCapsule, width: 1),
          ),
          child: Row(
            children: [
              _VendorTabItem(
                label: 'My Tasks',
                selected: activeIndex == 0,
                onTap: () => onSelect(0),
              ),
              const SizedBox(width: 4),
              _VendorTabItem(
                label: 'Profile',
                selected: activeIndex == 1,
                onTap: () => onSelect(1),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _VendorTabItem extends StatelessWidget {
  const _VendorTabItem({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: BnzColors.borderCard, width: 0.7),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Text(
                label,
                style: BnzTypography.fieldLabel(
                  color: BnzColors.primaryMagenta,
                ),
              ),
              if (selected)
                Positioned(
                  bottom: 2,
                  child: Container(
                    width: 65,
                    height: 2,
                    color: BnzColors.primaryMagenta,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
