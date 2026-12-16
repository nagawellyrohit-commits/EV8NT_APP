import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2004:110 — Event Overview verbatim.
class EventOverviewScreen extends StatelessWidget {
  const EventOverviewScreen({super.key, this.eventId});

  final String? eventId;

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final ev = store.events.firstWhere(
      (e) => e.id == eventId,
      orElse: () => store.events.first,
    );

    final actions = [
      (
        label: 'Guests',
        icon: Icons.people_outline,
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.guestManagement),
      ),
      (
        label: 'Venue',
        icon: Icons.location_on_outlined,
        onTap: () => Navigator.of(context).pushNamed(
          AppRoutes.venueDirectory,
          arguments: ev.id,
        ),
      ),
      (
        label: 'RSVP',
        icon: Icons.check_box_outlined,
        onTap: () =>
            Navigator.of(context).pushNamed(AppRoutes.rsvp, arguments: ev.id),
      ),
      (
        label: 'Communication',
        icon: Icons.chat_bubble_outline,
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.communication),
      ),
      if (store.canManageAccessControl)
        (
          label: 'Assignment',
          icon: Icons.shield_outlined,
          onTap: () =>
              Navigator.of(context).pushNamed(AppRoutes.accessControlHub),
        ),
      (
        label: 'Task',
        icon: Icons.assignment_add,
        onTap: () => Navigator.of(context).pushNamed(AppRoutes.taskDirectory),
      ),
    ];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Event Overview'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 24, 24, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Hero Event Card matching 2239:6
                    Container(
                      decoration: BoxDecoration(
                        color: BnzColors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: BnzColors.borderLight),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SizedBox(
                            height: 158,
                            width: double.infinity,
                            child: Stack(
                              fit: StackFit.expand,
                              children: [
                                Image.asset(
                                  ev.coverPhoto,
                                  fit: BoxFit.cover,
                                ),
                                Positioned(
                                  top: 12,
                                  right: 12,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: BnzColors.deepPlum,
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: Text(
                                      ev.status,
                                      style: BnzTypography.badge(
                                        color: BnzColors.white,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  ev.name,
                                  style: BnzTypography.sectionTitle().copyWith(
                                    fontSize: 19,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  ev.venueName,
                                  style: BnzTypography.subtitle(),
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      '${ev.dateLabel} · ${ev.timeRange}',
                                      style: BnzTypography.subtitle(),
                                    ),
                                    if (store.canPerformOnEvent(
                                      BnzActionPermission.editEvent,
                                      ev.name,
                                    ))
                                      InkWell(
                                        key: const ValueKey(
                                            'event_overview_edit_btn'),
                                        onTap: () =>
                                            Navigator.of(context).pushNamed(
                                          AppRoutes.editEvent,
                                          arguments: ev.id,
                                        ),
                                        borderRadius: BorderRadius.circular(16),
                                        child: Container(
                                          width: 56,
                                          height: 28,
                                          decoration: BoxDecoration(
                                            color: BnzColors.surfaceLavender,
                                            borderRadius:
                                                BorderRadius.circular(16),
                                          ),
                                          child: const Icon(
                                            Icons.edit_outlined,
                                            size: 16,
                                            color: BnzColors.primaryMagenta,
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 26),
                    Text('Quick Actions', style: BnzTypography.cardTitle()),
                    const SizedBox(height: 14),
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: actions.length,
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 3,
                        mainAxisSpacing: 12,
                        crossAxisSpacing: 10,
                        childAspectRatio: 1.25,
                      ),
                      itemBuilder: (context, index) {
                        final act = actions[index];
                        return InkWell(
                          onTap: act.onTap,
                          borderRadius: BorderRadius.circular(12),
                          child: Container(
                            decoration: BoxDecoration(
                              color: BnzColors.surfaceMuted,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: BnzColors.borderLight),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  act.icon,
                                  color: BnzColors.primaryMagenta,
                                  size: 22,
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  act.label,
                                  style: BnzTypography.badge(
                                    color: BnzColors.inkPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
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
