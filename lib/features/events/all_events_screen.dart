import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_event_hero_card.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:808 — All Events (Live | Completed | Deleted).
class AllEventsScreen extends StatefulWidget {
  const AllEventsScreen({super.key});

  @override
  State<AllEventsScreen> createState() => _AllEventsScreenState();
}

class _AllEventsScreenState extends State<AllEventsScreen> {
  String _tab = 'Live';

  Future<void> _openAddEventSelector(BuildContext context) async {
    final store = BnzStoreProvider.of(context);
    if (!store.canPerform(BnzActionPermission.addEvent)) {
      Navigator.of(context).pushNamed(AppRoutes.addEvent);
      return;
    }
    final clientNames = store.clients.map((c) => c.companyName).toList();
    if (clientNames.isEmpty) {
      Navigator.of(context).pushNamed(AppRoutes.addEvent);
      return;
    }
    const eventTypes = ['Music', 'Corporate', 'Wedding', 'Gala'];
    var selectedClient = clientNames.first;
    var selectedEventType = eventTypes.first;

    final result = await showModalBottomSheet<Map<String, String>>(
      context: context,
      backgroundColor: BnzColors.white,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            22,
            18,
            22,
            22 + MediaQuery.of(ctx).viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Select Client & Event',
                      style: BnzTypography.cardTitle(),
                    ),
                  ),
                  InkWell(
                    onTap: () => Navigator.of(ctx).pop(),
                    borderRadius: BorderRadius.circular(12),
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
              const SizedBox(height: 16),
              Text('Client*', style: BnzTypography.fieldLabel()),
              const SizedBox(height: 8),
              BnzDownwardDropdown<String>(
                value: selectedClient,
                height: 46,
                borderRadius: 12,
                borderColor: const Color(0xFFE6DFE4),
                options: [
                  for (final c in clientNames)
                    BnzDropdownOption<String>(value: c, label: c),
                ],
                onChanged: (v) => setModalState(() => selectedClient = v),
              ),
              const SizedBox(height: 16),
              Text('Event*', style: BnzTypography.fieldLabel()),
              const SizedBox(height: 8),
              BnzDownwardDropdown<String>(
                value: selectedEventType,
                height: 46,
                borderRadius: 12,
                borderColor: const Color(0xFFE6DFE4),
                options: [
                  for (final e in eventTypes)
                    BnzDropdownOption<String>(value: e, label: e),
                ],
                onChanged: (v) => setModalState(() => selectedEventType = v),
              ),
              const SizedBox(height: 22),
              BnzCtaButton(
                key: const ValueKey('all_events_selector_continue_btn'),
                label: 'Continue',
                onPressed: () => Navigator.of(ctx).pop({
                  'clientName': selectedClient,
                  'eventType': selectedEventType,
                }),
              ),
            ],
          ),
        ),
      ),
    );

    if (result != null && context.mounted) {
      Navigator.of(context).pushNamed(
        AppRoutes.addEvent,
        arguments: result,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final events = store.scopedEvents.where((e) => e.status == _tab).toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'All Events'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('BNZ and client events',
                        style: BnzTypography.subtitle()),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: BnzColors.surfaceBlush,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: ['Live', 'Completed', 'Deleted'].map((t) {
                          final active = _tab == t;
                          return Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tab = t),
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
                                  t,
                                  style: BnzTypography.fieldLabel(
                                    color: active
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.textSecondary,
                                  ),
                                ),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Expanded(
                      child: events.isEmpty
                          ? Center(
                              child: Text(
                                'No $_tab events',
                                style: BnzTypography.subtitle(),
                              ),
                            )
                          : ListView.separated(
                              padding: const EdgeInsets.only(bottom: 8),
                              itemCount: events.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 16),
                              itemBuilder: (context, index) {
                                final ev = events[index];
                                return BnzEventHeroCard(
                                  event: ev,
                                  onViewEvent: () =>
                                      Navigator.of(context).pushNamed(
                                    AppRoutes.eventOverview,
                                    arguments: ev.id,
                                  ),
                                );
                              },
                            ),
                    ),
                    if (store.canPerform(BnzActionPermission.addEvent))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: BnzCtaButton(
                          key: const ValueKey('all_events_add_btn'),
                          label: 'Add Event',
                          onPressed: () => _openAddEventSelector(context),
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
