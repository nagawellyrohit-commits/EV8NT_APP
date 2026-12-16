import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';
import 'venue_interactive_canvas.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';

/// Screen 06 — Seating Layout Builder.
/// Interactive canvas with movable Sofas, Cabaret Round Tables (open stage-facing
/// side aimed dynamically at Stage), Theatre rows, movable Stage/Entry/Exit,
/// rotate, zoom/pan/pinch/fit, reset positions, conflict detection, and stable
/// Seating Allocation IDs that preserve guest allocations during rearrangement.
class VenueLayoutBuilderScreen extends StatefulWidget {
  const VenueLayoutBuilderScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenueLayoutBuilderScreen> createState() =>
      _VenueLayoutBuilderScreenState();
}

class _VenueLayoutBuilderScreenState extends State<VenueLayoutBuilderScreen> {
  String? _selectedElementId;
  String? _selectedInfraId;

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  void _handleMoveElement(
    VenueSeatingRecord venue,
    String elementId,
    double xFt,
    double yFt,
  ) {
    final err = venue.moveSeatingElement(elementId, xFt, yFt);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
  }

  void _handleMoveInfra(
    VenueSeatingRecord venue,
    String infraId,
    double xFt,
    double yFt,
  ) {
    final err = venue.moveInfrastructure(infraId, xFt, yFt);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
  }

  void _rotateSelected(VenueSeatingRecord venue) {
    if (_selectedElementId == null) return;
    final err = venue.rotateSeatingElement(_selectedElementId!);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
  }

  void _resetPositions(VenueSeatingRecord venue) {
    final store = BnzStoreProvider.of(context);
    setState(() {
      venue.generateLayoutFromConfig(preserveAllocations: true);
      _selectedElementId = null;
      _selectedInfraId = null;
    });
    store.saveVenueRecord(venue);
    showBnzToast(
      context,
      'Seating positions reset (existing guest allocations preserved).',
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    final conflicts = venue.detectPlacementConflicts();
    final selectedEl = _selectedElementId != null
        ? venue.elements.where((e) => e.id == _selectedElementId).firstOrNull
        : null;
    final selectedInfra = _selectedInfraId != null
        ? venue.infrastructure
            .where((i) => i.id == _selectedInfraId)
            .firstOrNull
        : null;

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Seating Layout Builder',
              onBack: () {
                store.saveVenueRecord(venue);
                Navigator.of(context).pushReplacementNamed(
                  AppRoutes.venueSeatingConfig,
                  arguments: venue.id,
                );
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Warnings: physical fit overflow or element placement conflicts
                    if (venue.layoutOverflowWarning != null) ...[
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: BnzColors.errorSurface,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: BnzColors.errorCrimson),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.warning_amber_rounded,
                                size: 18, color: BnzColors.errorCrimson),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                venue.layoutOverflowWarning!,
                                style: BnzTypography.caption(
                                  color: BnzColors.errorCrimson,
                                ).copyWith(fontWeight: FontWeight.w600),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (conflicts.isNotEmpty) ...[
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: BnzColors.errorSurface,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: BnzColors.errorCrimson),
                        ),
                        child: Text(
                          '${conflicts.length} seating element(s) overlap another element or clearance zone. Drag highlighted items to resolve.',
                          style: BnzTypography.caption(
                            color: BnzColors.errorCrimson,
                          ).copyWith(fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],

                    // Interactive Layout Builder Canvas Card
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  '${venue.totalCapacity} Seats · ${venue.elements.length} Units',
                                  style: BnzTypography.fieldLabel(),
                                ),
                              ),
                              TextButton.icon(
                                onPressed: () => Navigator.of(context)
                                    .pushReplacementNamed(
                                  AppRoutes.venueSeatingConfig,
                                  arguments: venue.id,
                                ),
                                style: TextButton.styleFrom(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 8, vertical: 4),
                                  minimumSize: Size.zero,
                                  tapTargetSize:
                                      MaterialTapTargetSize.shrinkWrap,
                                ),
                                icon: const Icon(Icons.tune,
                                    size: 14, color: BnzColors.primaryMagenta),
                                label: Text(
                                  'Edit Config',
                                  style: BnzTypography.caption(
                                    color: BnzColors.primaryMagenta,
                                  ).copyWith(fontWeight: FontWeight.w700),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          VenueInteractiveCanvas(
                            venue: venue,
                            mode: VenueCanvasMode.layoutBuilder,
                            height: 330,
                            selectedElementId: _selectedElementId,
                            selectedInfraId: _selectedInfraId,
                            conflictElementIds: conflicts,
                            onSelectElement: (id) =>
                                setState(() => _selectedElementId = id),
                            onSelectInfra: (id) =>
                                setState(() => _selectedInfraId = id),
                            onMoveElement: (id, x, y) =>
                                _handleMoveElement(venue, id, x, y),
                            onMoveInfra: (id, x, y) =>
                                _handleMoveInfra(venue, id, x, y),
                          ),
                          const SizedBox(height: 8),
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
                            ),
                          ),
                          const SizedBox(height: 10),
                          // Action Toolbar: Rotate, Reset Positions, Save Draft
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              _actionChip(
                                icon: Icons.rotate_right_rounded,
                                label: 'Rotate Selected',
                                enabled: selectedEl != null,
                                onTap: () => _rotateSelected(venue),
                              ),
                              _actionChip(
                                icon: Icons.refresh_rounded,
                                label: 'Reset Positions',
                                enabled: true,
                                onTap: () => _resetPositions(venue),
                              ),
                              _actionChip(
                                icon: Icons.save_outlined,
                                label: 'Save Draft',
                                enabled: true,
                                onTap: () {
                                  store.saveVenueRecord(venue);
                                  showBnzToast(context, 'Layout saved as draft.');
                                },
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Selected Element Inspector (shows stable Seat IDs)
                    BnzCard(
                      child: selectedEl != null
                          ? Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      'Selected: ${selectedEl.label} (${selectedEl.seatCount} seats)',
                                      style: BnzTypography.fieldLabel(
                                        color: BnzColors.primaryMagenta,
                                      ),
                                    ),
                                    Text(
                                      'Rot ${selectedEl.rotationDeg.round()}°',
                                      style: BnzTypography.caption(),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  'Stable Seating IDs (unchanged when moved or rotated):',
                                  style: BnzTypography.caption(),
                                ),
                                const SizedBox(height: 6),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 6,
                                  children: selectedEl.seatIds
                                      .take(12)
                                      .map((sid) => BnzStatusPill(label: sid))
                                      .toList(),
                                ),
                                if (selectedEl.seatIds.length > 12) ...[
                                  const SizedBox(height: 4),
                                  Text(
                                    '+ ${selectedEl.seatIds.length - 12} more seats in ${selectedEl.label}',
                                    style: BnzTypography.caption(),
                                  ),
                                ],
                              ],
                            )
                          : selectedInfra != null
                              ? Text(
                                  'Selected Infrastructure: ${selectedInfra.label}. Drag anywhere inside the venue — round table orientations update automatically when Stage moves.',
                                  style: BnzTypography.subtitle(),
                                )
                              : Text(
                                  'Tap or drag any Sofa, Cabaret Round Table, Theatre Row, Stage, Entry, or Exit to reposition. Pinch or use +/− to zoom.',
                                  style: BnzTypography.subtitle(),
                                ),
                    ),
                    VenueBottomActionBar(
                      primaryLabel: 'Save Layout & Allocate Guests',
                      onPrimary: () {
                        store.saveVenueRecord(venue);
                        Navigator.of(context).pushReplacementNamed(
                          AppRoutes.venueGuestAllocation,
                          arguments: venue.id,
                        );
                      },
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

  Widget _actionChip({
    required IconData icon,
    required String label,
    required bool enabled,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(9),
      child: Opacity(
        opacity: enabled ? 1.0 : 0.45,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
          decoration: BoxDecoration(
            color: BnzColors.surfaceLavender,
            borderRadius: BorderRadius.circular(9),
            border: Border.all(color: BnzColors.borderDefault),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 15, color: BnzColors.primaryMagenta),
              const SizedBox(width: 5),
              Text(
                label,
                style: BnzTypography.caption(color: BnzColors.deepPlum)
                    .copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
