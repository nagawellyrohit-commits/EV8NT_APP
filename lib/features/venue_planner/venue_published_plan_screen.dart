import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';
import 'venue_excel_service.dart';
import 'venue_file_io.dart';
import 'venue_interactive_canvas.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';

/// Screen 09 — Published Seating Plan.
/// Displays the final interactive published layout, full seat/guest detail
/// modal on click, 4 exports (Final Guest Allocation Excel, Seating Master Excel,
/// Printable Seating Layout, Seating Allocation PDF), Reopen as Draft (retaining
/// published snapshot until republished), and live links to synced modules.
class VenuePublishedPlanScreen extends StatefulWidget {
  const VenuePublishedPlanScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenuePublishedPlanScreen> createState() =>
      _VenuePublishedPlanScreenState();
}

class _VenuePublishedPlanScreenState extends State<VenuePublishedPlanScreen> {
  String? _selectedSeatId;

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  void _showSeatDetails(
    VenueSeatingRecord venue,
    List<GuestModel> eventGuests,
    String seatId,
  ) {
    final snap = venue.publishedSnapshot;
    final seat = snap?.seats[seatId] ?? venue.seats[seatId];
    if (seat == null) return;
    final guest = seat.allocatedGuestId != null
        ? eventGuests
            .where((g) => g.id == seat.allocatedGuestId)
            .firstOrNull
        : null;
    final level = snap?.guestFacingLevel ?? venue.guestFacingLevel;

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Seat ${seat.seatId}', style: BnzTypography.cardTitle()),
            BnzStatusPill(
              label: seat.status.name.toUpperCase(),
              backgroundColor: seat.isAllocated
                  ? BnzColors.successSurface
                  : BnzColors.surfaceLavender,
              textColor: seat.isAllocated
                  ? BnzColors.successGreen
                  : BnzColors.primaryMagenta,
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (seat.isAllocated) ...[
              _detailRow('Guest Name', seat.allocatedGuestName ?? '—'),
              _detailRow('Guest ID', seat.allocatedGuestId ?? '—'),
              _detailRow('Mobile Number', guest?.mobile ?? '—'),
              const Divider(height: 16),
            ],
            _detailRow('Seating Type', seat.seatingType),
            if (seat.tableNumber != null)
              _detailRow('Table Number', 'Table ${seat.tableNumber}'),
            if (seat.rowNumber != null)
              _detailRow('Row Number', 'Row ${seat.rowNumber}'),
            if (seat.sofaNumber != null)
              _detailRow('Sofa Number', 'Sofa ${seat.sofaNumber}'),
            _detailRow('Seat Number', 'Chair / Seat ${seat.chairNumber}'),
            _detailRow('Internal Seating ID', seat.seatId),
            _detailRow(
              'Guest-Facing Info',
              seat.guestFacingDescription(
                level: level,
                venueName: venue.name,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(
              'Close',
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
          ),
        ],
      ),
    );
  }

  Widget _detailRow(String k, String v) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 118,
            child: Text(k, style: BnzTypography.caption()),
          ),
          Expanded(
            child: Text(
              v,
              style: BnzTypography.caption(color: BnzColors.inkPrimary)
                  .copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _exportFinalGuestExcel(
    VenueSeatingRecord venue,
    List<GuestModel> eventGuests,
  ) async {
    final bytes = VenueExcelService.generateGuestListWorkbookXlsx(
      guests: eventGuests,
      venue: venue,
      usePublished: true,
    );
    final safeName = venue.name.replaceAll(RegExp(r'\s+'), '_');
    await VenueFileIo.downloadBytes(
      bytes: bytes,
      fileName: '${safeName}_Final_Guest_Allocation.xlsx',
      mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    if (mounted) showBnzToast(context, 'Final Guest Allocation Excel exported.');
  }

  Future<void> _exportSeatingMasterExcel(VenueSeatingRecord venue) async {
    final bytes = VenueExcelService.generateSeatingMasterXlsx(
      venue,
      usePublished: true,
    );
    final safeName = venue.name.replaceAll(RegExp(r'\s+'), '_');
    await VenueFileIo.downloadBytes(
      bytes: bytes,
      fileName: '${safeName}_Published_Seating_Master.xlsx',
      mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    if (mounted) showBnzToast(context, 'Seating Master Excel exported.');
  }

  Future<void> _openPrintableOrPdf(
    VenueSeatingRecord venue,
    List<GuestModel> eventGuests,
    String label,
  ) async {
    final html = VenueExcelService.generatePrintableAllocationHtml(
      venue: venue,
      eventGuests: eventGuests,
    );
    await VenueFileIo.openPrintableHtml(html);
    if (mounted) showBnzToast(context, '$label opened for print / Save as PDF.');
  }

  void _reopenAsDraft(VenueSeatingRecord venue) {
    final store = BnzStoreProvider.of(context);
    venue.reopenAsDraft();
    store.saveVenueRecord(venue);
    showBnzToast(
      context,
      'Reopened as Draft. Published v${venue.publishedSnapshot?.version ?? 1} remains live for guests until republished.',
    );
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueLayoutBase,
      arguments: venue.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    final ev = store.eventByIdOrFirst(venue.eventId);
    final eventGuests = store.guestsForEvent(ev);
    final snap = venue.publishedSnapshot;

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Published Seating Plan',
              onBack: () => Navigator.of(context).pushReplacementNamed(
                AppRoutes.venueAllocationReview,
                arguments: venue.id,
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Published Confirmation Banner
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: BnzColors.successSurface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                            color: BnzColors.successGreen.withValues(alpha: 0.4)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.verified_outlined,
                              color: BnzColors.successGreen, size: 22),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Seating Plan Published (v${snap?.version ?? 1})',
                                  style: BnzTypography.fieldLabel(
                                    color: BnzColors.successGreen,
                                  ),
                                ),
                                Text(
                                  '${snap?.allocatedCount ?? venue.allocatedCount} of ${snap?.totalCapacity ?? venue.totalCapacity} seats allocated · Synced with Guest Management, Communication & QR Check-In.',
                                  style: BnzTypography.caption(
                                    color: BnzColors.inkPrimary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Interactive Final Seating Canvas
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Interactive Seating Layout',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 4),
                          Text(
                            'Tap any allocated seat to view Guest Name, Guest ID, Mobile, and Internal Seating ID.',
                            style: BnzTypography.caption(),
                          ),
                          const SizedBox(height: 8),
                          VenueInteractiveCanvas(
                            venue: venue,
                            mode: VenueCanvasMode.publishedPlan,
                            usePublishedSnapshot: snap != null,
                            height: 310,
                            selectedSeatId: _selectedSeatId,
                            onTapSeat: (sid) {
                              setState(() => _selectedSeatId = sid);
                              _showSeatDetails(venue, eventGuests, sid);
                            },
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
                              onRotateLayout: () {
                                venue.rotateLayout90();
                                store.saveVenueRecord(venue);
                                setState(() {});
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Exports Card
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Exports & Print',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              Expanded(
                                child: BnzPlumButton(
                                  label: 'Final Allocation .XLSX',
                                  onPressed: () =>
                                      _exportFinalGuestExcel(venue, eventGuests),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: BnzOutlineButton(
                                  label: 'Seating Master .XLSX',
                                  onPressed: () =>
                                      _exportSeatingMasterExcel(venue),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: BnzOutlineButton(
                                  label: 'Printable Layout',
                                  onPressed: () => _openPrintableOrPdf(
                                    venue,
                                    eventGuests,
                                    'Printable Seating Layout',
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: BnzOutlineButton(
                                  label: 'Allocation PDF',
                                  onPressed: () => _openPrintableOrPdf(
                                    venue,
                                    eventGuests,
                                    'Seating Allocation PDF',
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Live Integration Links (verify Guest / Communication / QR sync)
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Synced Modules',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 6),
                          Text(
                            'Published seating is now live across Guest Management, Communication, and QR Check-In.',
                            style: BnzTypography.caption(),
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              ActionChip(
                                label: const Text('Guest Directory'),
                                backgroundColor: BnzColors.surfaceLavender,
                                onPressed: () => Navigator.of(context)
                                    .pushNamed(AppRoutes.guestDirectory),
                              ),
                              ActionChip(
                                label: const Text('Communication'),
                                backgroundColor: BnzColors.surfaceLavender,
                                onPressed: () => Navigator.of(context)
                                    .pushNamed(AppRoutes.composeMessage),
                              ),
                              ActionChip(
                                label: const Text('QR Check-In'),
                                backgroundColor: BnzColors.surfaceLavender,
                                onPressed: () => Navigator.of(context)
                                    .pushNamed(AppRoutes.qrGuestEntry),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    VenueBottomActionBar(
                      secondaryLabel: 'Venue Directory',
                      onSecondary: () =>
                          Navigator.of(context).pushReplacementNamed(
                        AppRoutes.venueDirectory,
                        arguments: venue.eventId,
                      ),
                      primaryLabel: 'Reopen as Draft',
                      onPrimary: () => _reopenAsDraft(venue),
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
}
