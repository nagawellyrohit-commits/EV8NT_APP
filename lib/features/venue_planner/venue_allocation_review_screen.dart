import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';
import 'venue_seating_plan_section.dart';

/// Allocation Review Screen — Clean layout with:
/// 1) 6 live KPI stat tiles at the top (`Total Guests`, `Total Capacity`,
///    `Allocated Guests`, `Unallocated Guests`, `Available Seats`,
///    `Reserved / Blocked`),
/// 2) Full interactive `Seating Plan` below with all Manage functions
///    (`Allocate Seat`, `Swap Seat`, `Block Seat`, inspection, zoom/pan) &
///    bottom-right `Portrait | Landscape | Rotate`,
/// 3) `Publish Seating Plan` button at the bottom.
class VenueAllocationReviewScreen extends StatefulWidget {
  const VenueAllocationReviewScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenueAllocationReviewScreen> createState() =>
      _VenueAllocationReviewScreenState();
}

class _VenueAllocationReviewScreenState
    extends State<VenueAllocationReviewScreen> {
  bool _ackUnallocated = false;

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  void _publish(
    VenueSeatingRecord venue,
    int unallocatedGuests,
    List<String> conflicts,
  ) {
    if (conflicts.isNotEmpty) {
      showBnzToast(
        context,
        'Resolve allocation conflicts before publishing.',
        isError: true,
      );
      return;
    }
    if (unallocatedGuests > 0 && !_ackUnallocated) {
      showBnzToast(
        context,
        'Please acknowledge $unallocatedGuests unallocated guest(s) before publishing.',
        isError: true,
      );
      return;
    }
    final store = BnzStoreProvider.of(context);
    final err = store.publishVenueRecord(
      venue.id,
      detailLevel: venue.guestFacingLevel,
    );
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    showBnzToast(context, 'Seating plan published successfully.');
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueDirectory,
      arguments: venue.eventId,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    final ev = store.eventByIdOrFirst(venue.eventId);
    final eventGuests = store.guestsForEvent(ev);
    final registeredGuests = store.registeredGuestsForEvent(ev);

    final guestSeatMap = <String, SeatPositionModel>{};
    for (final s in venue.seats.values) {
      if (s.isAllocated && s.allocatedGuestId != null) {
        guestSeatMap[s.allocatedGuestId!] = s;
      }
    }

    final totalGuests = eventGuests.length;
    final allocatedGuests =
        eventGuests.where((g) => guestSeatMap.containsKey(g.id)).length;
    final unallocatedGuests = totalGuests - allocatedGuests;
    final totalCap = venue.totalCapacity;
    final surplus = totalCap > totalGuests ? totalCap - totalGuests : 0;
    final shortage = totalGuests > totalCap ? totalGuests - totalCap : 0;
    final conflicts = venue.findAllocationConflicts();
    final canPublish =
        store.canPerformOnEvent(BnzActionPermission.publishSeating, ev.name);
    final canAllocate =
        store.canPerformOnEvent(BnzActionPermission.allocateSeating, ev.name);

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFCFBFD),
      child: Scaffold(
        backgroundColor: const Color(0xFFFCFBFD),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Allocation Review',
              onBack: () {
                if (canAllocate) {
                  store.saveVenueRecord(venue);
                  Navigator.of(context).pushReplacementNamed(
                    AppRoutes.venueGuestAllocation,
                    arguments: venue.id,
                  );
                } else {
                  Navigator.of(context).pushReplacementNamed(
                    AppRoutes.venueDirectory,
                    arguments: venue.eventId,
                  );
                }
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // 1. Compact single-row 4-tile KPI strip (Total Guests, Total Capacity, Surplus Seating, Seating Shortage)
                    Row(
                      children: [
                        Expanded(
                          child: _kpiTile(
                            'Total Guests',
                            '$totalGuests',
                            const Color(0xFFF4F3F6),
                            BnzColors.inkPrimary,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _kpiTile(
                            'Total Capacity',
                            '$totalCap',
                            const Color(0xFFFDF0F7),
                            const Color(0xFF9A0D70),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _kpiTile(
                            'Surplus Seating',
                            '$surplus',
                            surplus > 0
                                ? BnzColors.successSurface
                                : const Color(0xFFF4F3F6),
                            surplus > 0
                                ? BnzColors.successGreen
                                : BnzColors.textSecondary,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _kpiTile(
                            'Seating Shortage',
                            '$shortage',
                            shortage > 0
                                ? const Color(0xFFFDF0F7)
                                : const Color(0xFFF4F3F6),
                            shortage > 0
                                ? const Color(0xFF9A0D70)
                                : BnzColors.textSecondary,
                          ),
                        ),
                      ],
                    ),

                    // Unresolved conflicts blocker (only when conflicts exist)
                    if (conflicts.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      BnzCard(
                        borderColor: BnzColors.errorCrimson,
                        backgroundColor: BnzColors.errorSurface,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Unresolved Allocation Conflicts (${conflicts.length})',
                              style: BnzTypography.fieldLabel(
                                color: BnzColors.errorCrimson,
                              ),
                            ),
                            const SizedBox(height: 6),
                            for (final c in conflicts)
                              Text(
                                '• $c',
                                style: BnzTypography.caption(
                                  color: BnzColors.inkPrimary,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],

                    const SizedBox(height: 24),

                    // 2. Full Interactive Seating Plan with Manage & all functions
                    VenueSeatingPlanSection(
                      venue: venue,
                      registeredGuests: registeredGuests,
                      onMutated: () => setState(() {}),
                    ),

                    const SizedBox(height: 18),
                    // Same bottom-right Portrait / Landscape / Rotate toggle
                    Align(
                      alignment: Alignment.centerRight,
                      child: VenueOrientationToggle(
                        orientation: venue.orientation,
                        onChanged: (next) {
                          if (venue.setOrientation(next)) {
                            store.saveVenueRecord(venue);
                            setState(() {});
                          }
                        },
                        onRotateLayout: () {
                          venue.rotateLayout90();
                          store.saveVenueRecord(venue);
                          setState(() {});
                        },
                      ),
                    ),

                    if (canPublish && unallocatedGuests > 0) ...[
                      const SizedBox(height: 14),
                      Material(
                        type: MaterialType.transparency,
                        child: CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          dense: true,
                          controlAffinity: ListTileControlAffinity.leading,
                          activeColor: BnzColors.deepPlum,
                          value: _ackUnallocated,
                          onChanged: (v) =>
                              setState(() => _ackUnallocated = v ?? false),
                          title: Text(
                            'I acknowledge $unallocatedGuests unallocated guest(s) and want to publish.',
                            style: BnzTypography.caption(
                              color: BnzColors.inkPrimary,
                            ).copyWith(fontSize: 11.5),
                          ),
                        ),
                      ),
                    ],

                    // 3. Publish Seating Plan button (hidden if user lacks publishSeating permission)
                    if (canPublish)
                      VenueBottomActionBar(
                        primaryLabel: 'Publish Seating Plan',
                        primaryEnabled: conflicts.isEmpty &&
                            (unallocatedGuests == 0 || _ackUnallocated),
                        onPrimary: () =>
                            _publish(venue, unallocatedGuests, conflicts),
                      ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(
              activeTab: BnzNavTab.events,
              variant: BnzNavVariant.venueAccess,
            ),
          ],
        ),
      ),
    );
  }

  Widget _kpiTile(String label, String val, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 10),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              label,
              maxLines: 1,
              style: BnzTypography.caption(color: const Color(0xFF5D565C))
                  .copyWith(fontSize: 9.5, fontWeight: FontWeight.w500),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            val,
            style: BnzTypography.sectionTitle(color: fg).copyWith(
              fontSize: 18,
              fontWeight: FontWeight.w700,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}
