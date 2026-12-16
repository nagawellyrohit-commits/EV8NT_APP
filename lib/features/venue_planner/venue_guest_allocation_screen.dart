import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';
import 'venue_excel_service.dart';
import 'venue_file_io.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';
import 'venue_seating_plan_section.dart';

/// Allocation Screen — Registration-gated Excel Bulk Download/Upload +
/// Interactive Seating Plan with Manage (`Allocate Seat` | `Swap Seat` | `Block Seat`).
class VenueGuestAllocationScreen extends StatefulWidget {
  const VenueGuestAllocationScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenueGuestAllocationScreen> createState() =>
      _VenueGuestAllocationScreenState();
}

class _VenueGuestAllocationScreenState
    extends State<VenueGuestAllocationScreen> {
  List<ExcelAllocationError> _lastErrors = const [];
  String? _lastUploadSummary;

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  // ---- Excel Actions ----

  Future<void> _downloadSeatingTemplate(
    VenueSeatingRecord venue,
    List<GuestModel> registeredGuests,
  ) async {
    final safeName = venue.name.replaceAll(RegExp(r'\s+'), '_');
    final bytes = VenueExcelService.generateSeatingAllocationWorkbookXlsx(
      registeredGuests: registeredGuests,
      venue: venue,
    );
    await VenueFileIo.downloadBytes(
      bytes: bytes,
      fileName: '${safeName}_Seating_Allocation_Template.xlsx',
      mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    if (mounted) {
      showBnzToast(
        context,
        'Template downloaded (Seat Numbers + empty Guest ID + Registered Guests).',
      );
    }
  }

  Future<void> _uploadAllocatedFile(
    VenueSeatingRecord venue,
    List<GuestModel> eventGuests,
  ) async {
    final picked = await VenueFileIo.pickExcelOrCsvFile();
    if (picked == null || !mounted) return;
    await _processUploadBytes(
      venue: venue,
      eventGuests: eventGuests,
      bytes: picked.bytes,
      fileName: picked.name,
    );
  }

  Future<void> _processUploadBytes({
    required VenueSeatingRecord venue,
    required List<GuestModel> eventGuests,
    required Uint8List bytes,
    required String fileName,
  }) async {
    final preview = VenueExcelService.parseAndValidateAllocation(
      bytes: bytes,
      fileName: fileName,
      venue: venue,
      eventGuests: eventGuests,
    );

    if (!preview.valid) {
      setState(() {
        _lastErrors = preview.errors;
        _lastUploadSummary = null;
      });
      showBnzToast(
        context,
        'Validation failed with ${preview.errors.length} error(s). No allocations applied.',
        isError: true,
      );
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('Confirm Bulk Allocation', style: BnzTypography.cardTitle()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('File "$fileName" passed all validations.',
                style: BnzTypography.body()),
            const SizedBox(height: 10),
            Text('• Rows processed: ${preview.totalRowsProcessed}',
                style: BnzTypography.subtitle()),
            Text('• New allocations: ${preview.newAllocations}',
                style: BnzTypography.subtitle(color: BnzColors.successGreen)),
            Text('• Changed seats: ${preview.changedAllocations}',
                style: BnzTypography.subtitle(color: BnzColors.primaryMagenta)),
            Text('• Cleared seats: ${preview.removedAllocations}',
                style: BnzTypography.subtitle()),
            Text('• Unchanged: ${preview.unchangedAllocations}',
                style: BnzTypography.subtitle()),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: BnzColors.deepPlum,
              foregroundColor: BnzColors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Apply Allocations'),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;
    final store = BnzStoreProvider.of(context);
    VenueExcelService.applyValidatedAllocation(
      venue: venue,
      eventGuests: eventGuests,
      preview: preview,
    );
    store.saveVenueRecord(venue);
    setState(() {
      _lastErrors = const [];
      _lastUploadSummary =
          'Mapped ${preview.newAllocations + preview.changedAllocations + preview.unchangedAllocations} guest(s) from $fileName';
    });
    showBnzToast(context, 'Seating allocations applied.');
  }

  Future<void> _downloadErrorReport() async {
    if (_lastErrors.isEmpty) return;
    final csv = VenueExcelService.generateErrorReportCsv(_lastErrors);
    await VenueFileIo.downloadBytes(
      bytes: Uint8List.fromList(utf8.encode(csv)),
      fileName: 'Seating_Allocation_Validation_Errors.csv',
      mimeType: 'text/csv;charset=utf-8',
    );
    if (mounted) showBnzToast(context, 'Error report CSV downloaded.');
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    final ev = store.eventByIdOrFirst(venue.eventId);
    final registeredGuests = store.registeredGuestsForEvent(ev);
    final isUnlocked = ev.isRegistrationClosed;

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFCFBFD),
      child: Scaffold(
        backgroundColor: const Color(0xFFFCFBFD),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Allocation',
              onBack: () {
                store.saveVenueRecord(venue);
                Navigator.of(context).pushReplacementNamed(
                  AppRoutes.venueLayoutBase,
                  arguments: venue.id,
                );
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Registration End Date Gate Banner
                    _buildRegistrationGateCard(
                      context: context,
                      ev: ev,
                      registeredCount: registeredGuests.length,
                      isUnlocked: isUnlocked,
                    ),
                    const SizedBox(height: 18),

                    // Greyed & locked until Registration End Date passes
                    Opacity(
                      opacity: isUnlocked ? 1.0 : 0.38,
                      child: AbsorbPointer(
                        absorbing: !isUnlocked,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Excel Bulk Seating Allocation (Download + Upload)
                            _buildExcelBulkCard(venue, registeredGuests),
                            if (_lastErrors.isNotEmpty) ...[
                              const SizedBox(height: 14),
                              _buildErrorCard(),
                            ],
                            const SizedBox(height: 24),

                            // Interactive Seating Plan + Manage
                            VenueSeatingPlanSection(
                              venue: venue,
                              registeredGuests: registeredGuests,
                              onMutated: () => setState(() {}),
                            ),
                          ],
                        ),
                      ),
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
                    VenueBottomActionBar(
                      primaryLabel: 'Review Allocation',
                      primaryEnabled: isUnlocked,
                      onPrimary: () {
                        store.saveVenueRecord(venue);
                        Navigator.of(context).pushReplacementNamed(
                          AppRoutes.venueAllocationReview,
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

  Widget _buildRegistrationGateCard({
    required BuildContext context,
    required EventModel ev,
    required int registeredCount,
    required bool isUnlocked,
  }) {
    final store = BnzStoreProvider.of(context);
    if (isUnlocked) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: BnzColors.successSurface,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: BnzColors.successGreen.withValues(alpha: 0.35),
          ),
        ),
        child: Row(
          children: [
            const Icon(
              Icons.lock_open_rounded,
              size: 17,
              color: BnzColors.successGreen,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                ev.registrationEndDate.isNotEmpty
                    ? 'Registration closed (${ev.registrationEndDate}) · $registeredCount registered guest(s)'
                    : 'Registration closed · $registeredCount registered guest(s) ready',
                style: BnzTypography.caption(color: BnzColors.inkPrimary)
                    .copyWith(fontWeight: FontWeight.w600),
              ),
            ),
            if (ev.registrationClosedOverride)
              TextButton(
                key: const ValueKey('allocation_demo_lock_btn'),
                onPressed: () =>
                    store.setEventRegistrationOverride(ev.id, false),
                style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  minimumSize: const Size(0, 26),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text(
                  'Lock (Demo)',
                  style: BnzTypography.caption(color: BnzColors.textSecondary)
                      .copyWith(fontWeight: FontWeight.w700),
                ),
              ),
          ],
        ),
      );
    }

    final hasEndDate =
        ev.registrationInviteSent && ev.registrationEndDate.isNotEmpty;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFFF6F4F7),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE1DAE3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 30,
                height: 30,
                decoration: BoxDecoration(
                  color: const Color(0xFFEBE4EE),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(
                  Icons.lock_outline_rounded,
                  size: 17,
                  color: BnzColors.deepPlum,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Allocation Locked Until Registration Ends',
                      style: BnzTypography.fieldLabel(
                        color: BnzColors.inkPrimary,
                      ).copyWith(fontSize: 13),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      hasEndDate
                          ? 'Registration open until ${ev.registrationEndDate} · Unlocks automatically once registration closes.'
                          : 'Set a Registration End Date in Communication. Allocation stays greyed out until guest registrations close.',
                      style: BnzTypography.caption(
                        color: BnzColors.textSecondary,
                      ).copyWith(fontSize: 11, height: 1.3),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => Navigator.of(context)
                      .pushNamed(AppRoutes.composeMessage),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 34),
                    side: const BorderSide(color: Color(0xFFD5C8D8)),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(9),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                  ),
                  child: Text(
                    'Open Communication',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: BnzTypography.caption(color: BnzColors.deepPlum)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton(
                  key: const ValueKey('allocation_demo_unlock_btn'),
                  onPressed: () =>
                      store.setEventRegistrationOverride(ev.id, true),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(0, 34),
                    backgroundColor: BnzColors.deepPlum,
                    foregroundColor: BnzColors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(9),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                  ),
                  child: Text(
                    'Demo: Unlock Now',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: BnzTypography.caption(color: BnzColors.white)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildExcelBulkCard(
    VenueSeatingRecord venue,
    List<GuestModel> registeredGuests,
  ) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: BnzColors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFEDE6EE)),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A2A0A24),
            blurRadius: 12,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: const Color(0xFFF7EBF2),
                  borderRadius: BorderRadius.circular(11),
                ),
                child: const Icon(
                  Icons.table_chart_outlined,
                  color: BnzColors.deepPlum,
                  size: 21,
                ),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Text(
                  'Excel Bulk Seating Allocation',
                  style: BnzTypography.cardTitle().copyWith(fontSize: 14.5),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Side-by-side Download & Upload buttons
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  key: const ValueKey('allocation_download_template_btn'),
                  onPressed: () =>
                      _downloadSeatingTemplate(venue, registeredGuests),
                  icon: const Icon(
                    Icons.download_rounded,
                    size: 16,
                    color: BnzColors.deepPlum,
                  ),
                  label: Text(
                    'Download Sheet',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: BnzTypography.caption(color: BnzColors.deepPlum)
                        .copyWith(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 42),
                    side: const BorderSide(
                      color: Color(0xFFD5B7CC),
                      width: 1.2,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(11),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton.icon(
                  key: const ValueKey('allocation_upload_filled_btn'),
                  onPressed: () =>
                      _uploadAllocatedFile(venue, registeredGuests),
                  icon: const Icon(
                    Icons.upload_rounded,
                    size: 16,
                    color: BnzColors.white,
                  ),
                  label: Text(
                    'Upload Filled',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: BnzTypography.caption(color: BnzColors.white)
                        .copyWith(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(0, 42),
                    backgroundColor: BnzColors.deepPlum,
                    foregroundColor: BnzColors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(11),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                  ),
                ),
              ),
            ],
          ),
          if (_lastUploadSummary != null) ...[
            const SizedBox(height: 6),
            Text(
              _lastUploadSummary!,
              style: BnzTypography.caption(color: BnzColors.successGreen)
                  .copyWith(fontSize: 11, fontWeight: FontWeight.w600),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildErrorCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: BnzColors.errorSurface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: BnzColors.errorCrimson),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Validation Errors (${_lastErrors.length})',
                style: BnzTypography.fieldLabel(color: BnzColors.errorCrimson),
              ),
              TextButton.icon(
                onPressed: _downloadErrorReport,
                icon: const Icon(Icons.download_outlined,
                    size: 15, color: BnzColors.errorCrimson),
                label: Text(
                  'Error CSV',
                  style: BnzTypography.caption(color: BnzColors.errorCrimson)
                      .copyWith(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          for (final e in _lastErrors.take(8))
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Text(
                'Row ${e.rowNumber} · Guest "${e.guestId}" · Seat "${e.seatId}": ${e.reason}',
                style: BnzTypography.caption(color: BnzColors.inkPrimary),
              ),
            ),
        ],
      ),
    );
  }
}
