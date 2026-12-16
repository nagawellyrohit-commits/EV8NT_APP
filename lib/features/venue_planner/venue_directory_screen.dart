import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';
import 'venue_excel_service.dart';
import 'venue_file_io.dart';
import 'venue_interactive_canvas.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';

/// Screen 02 — Venue Directory for the selected Event.
/// Preserves warm #F8F6F5 canvas and BNZ ONE card / bottom nav design language.
class VenueDirectoryScreen extends StatefulWidget {
  const VenueDirectoryScreen({super.key, this.eventId});

  final String? eventId;

  @override
  State<VenueDirectoryScreen> createState() => _VenueDirectoryScreenState();
}

class _VenueDirectoryScreenState extends State<VenueDirectoryScreen> {
  final Map<String, GlobalKey> _previewKeys = {};

  GlobalKey _keyForVenue(String venueId) =>
      _previewKeys.putIfAbsent(venueId, () => GlobalKey());

  Future<void> _downloadVenueLayout(
    BuildContext context,
    VenueSeatingRecord v,
  ) async {
    final safeName = v.name.replaceAll(RegExp(r'\s+'), '_');
    try {
      final boundary = _previewKeys[v.id]?.currentContext?.findRenderObject()
          as RenderRepaintBoundary?;
      if (boundary != null) {
        final image = await boundary.toImage(pixelRatio: 3.0);
        final byteData =
            await image.toByteData(format: ui.ImageByteFormat.png);
        if (byteData != null) {
          await VenueFileIo.downloadBytes(
            bytes: byteData.buffer.asUint8List(),
            fileName: '${safeName}_Seating_Layout.png',
            mimeType: 'image/png',
          );
          if (context.mounted) {
            showBnzToast(context, '${v.name} seating layout downloaded.');
          }
          return;
        }
      }
    } catch (_) {
      // Fallback to printable HTML layout if raster capture is unavailable.
    }

    if (!context.mounted) return;
    final store = BnzStoreProvider.of(context);
    final ev = store.eventByIdOrFirst(v.eventId);
    final html = VenueExcelService.generatePrintableAllocationHtml(
      venue: v,
      eventGuests: store.guestsForEvent(ev),
    );
    await VenueFileIo.openPrintableHtml(html);
    if (context.mounted) {
      showBnzToast(context, '${v.name} seating layout opened for download.');
    }
  }

  void _openExistingVenue(BuildContext context, VenueSeatingRecord venue) {
    final store = BnzStoreProvider.of(context);
    final ev = store.eventByIdOrFirst(venue.eventId);
    final canModify =
        store.canPerformOnEvent(BnzActionPermission.modifyVenue, ev.name);
    if ((venue.status == VenuePublicationStatus.published &&
            venue.publishedSnapshot != null) ||
        !canModify) {
      Navigator.of(context).pushReplacementNamed(
        AppRoutes.venueAllocationReview,
        arguments: venue.id,
      );
      return;
    }
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueLayoutBase,
      arguments: venue.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final ev = store.eventByIdOrFirst(widget.eventId);
    final venues = store.venuesForEvent(ev.id);

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Venue Directory',
              onBack: () {
                if (Navigator.of(context).canPop()) {
                  Navigator.of(context).pop();
                } else {
                  Navigator.of(context).pushReplacementNamed(
                    AppRoutes.eventOverview,
                    arguments: ev.id,
                  );
                }
              },
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 14, 14, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            'Venues (${venues.length})',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: BnzTypography.screenHeading(),
                          ),
                        ),
                        if (store.canPerformOnEvent(
                            BnzActionPermission.createVenue, ev.name)) ...[
                          const SizedBox(width: 8),
                          BnzPlumButton(
                            label: '+ Add Venue',
                            onPressed: () =>
                                Navigator.of(context).pushReplacementNamed(
                              AppRoutes.venueAdd,
                              arguments: {'eventId': ev.id},
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 12),
                    Expanded(
                      child: venues.isEmpty
                          ? Center(
                              child: BnzCard(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(
                                      Icons.location_city_outlined,
                                      size: 36,
                                      color: BnzColors.primaryMagenta,
                                    ),
                                    const SizedBox(height: 10),
                                    Text(
                                      'No venues added yet',
                                      style: BnzTypography.cardTitle(),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Create a venue for ${ev.name} to configure dimensions, stage clearance, seating, and guest allocations.',
                                      textAlign: TextAlign.center,
                                      style: BnzTypography.subtitle(),
                                    ),
                                    if (store.canPerformOnEvent(
                                        BnzActionPermission.createVenue,
                                        ev.name)) ...[
                                      const SizedBox(height: 14),
                                      BnzPlumButton(
                                        label: '+ Add Venue',
                                        onPressed: () => Navigator.of(context)
                                            .pushReplacementNamed(
                                          AppRoutes.venueAdd,
                                          arguments: {'eventId': ev.id},
                                        ),
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            )
                          : ListView.separated(
                              padding: const EdgeInsets.only(bottom: 16),
                              itemCount: venues.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 12),
                              itemBuilder: (context, i) {
                                final v = venues[i];
                                final isPublished =
                                    v.status == VenuePublicationStatus.published;
                                return BnzCard(
                                  onTap: () => _openExistingVenue(context, v),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              v.name,
                                              style: BnzTypography.cardTitle(),
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          BnzStatusPill(
                                            label: isPublished
                                                ? 'Published'
                                                : 'Draft',
                                            backgroundColor: isPublished
                                                ? BnzColors.successSurface
                                                : BnzColors.surfaceLavender,
                                            textColor: isPublished
                                                ? BnzColors.successGreen
                                                : BnzColors.primaryMagenta,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 10),
                                      Row(
                                        children: [
                                          Expanded(
                                            child: _statChip(
                                              'Capacity',
                                              '${v.totalCapacity}',
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          Expanded(
                                            child: _statChip(
                                              'Allocated',
                                              '${v.allocatedCount}',
                                              highlight: v.allocatedCount > 0,
                                            ),
                                          ),
                                          const SizedBox(width: 8),
                                          Expanded(
                                            child: _statChip(
                                              'Available',
                                              '${v.availableCount}',
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 10),
                                      Wrap(
                                        spacing: 8,
                                        runSpacing: 6,
                                        crossAxisAlignment:
                                            WrapCrossAlignment.center,
                                        children: [
                                          BnzStatusPill(
                                            label: v.orientation ==
                                                    VenueOrientation.portrait
                                                ? 'Portrait'
                                                : 'Landscape',
                                            backgroundColor:
                                                BnzColors.surfaceMuted,
                                            textColor: BnzColors.textSecondary,
                                          ),
                                          Text(
                                            v.formattedDimensions,
                                            style: BnzTypography.subtitle(
                                              color: BnzColors.inkPrimary,
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 8),
                                      RepaintBoundary(
                                        key: _keyForVenue(v.id),
                                        child: ColoredBox(
                                          color: BnzColors.white,
                                          child: IgnorePointer(
                                            child: VenueInteractiveCanvas(
                                              venue: v,
                                              mode: (isPublished
                                                      ? (v.publishedSnapshot
                                                              ?.elements
                                                              .isNotEmpty ??
                                                          v.elements.isNotEmpty)
                                                      : v.elements.isNotEmpty)
                                                  ? VenueCanvasMode.publishedPlan
                                                  : VenueCanvasMode
                                                      .infrastructureBase,
                                              height: 300,
                                              showZoomToolbar: false,
                                              showCardBorder: false,
                                              usePublishedSnapshot: isPublished &&
                                                  v.publishedSnapshot != null,
                                            ),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 8),
                                      Row(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.center,
                                        children: [
                                          Tooltip(
                                            message: 'Download Seating Layout',
                                            child: InkWell(
                                              key: ValueKey(
                                                  'venue_download_${v.id}'),
                                              onTap: () =>
                                                  _downloadVenueLayout(
                                                      context, v),
                                              borderRadius:
                                                  BorderRadius.circular(10),
                                              child: Container(
                                                width: 36,
                                                height: 36,
                                                decoration: BoxDecoration(
                                                  color:
                                                      const Color(0xFFFDF0F7),
                                                  borderRadius:
                                                      BorderRadius.circular(10),
                                                ),
                                                child: const Icon(
                                                  Icons.download_rounded,
                                                  size: 19,
                                                  color: BnzColors.deepPlum,
                                                ),
                                              ),
                                            ),
                                          ),
                                          if (store.canPerformOnEvent(
                                            BnzActionPermission.modifyVenue,
                                            ev.name,
                                          )) ...[
                                            const SizedBox(width: 8),
                                            Tooltip(
                                              message: 'Edit Venue',
                                              child: InkWell(
                                                key: ValueKey(
                                                    'venue_edit_${v.id}'),
                                                onTap: () => Navigator.of(
                                                        context)
                                                    .pushReplacementNamed(
                                                  store.canPerformOnEvent(
                                                    BnzActionPermission
                                                        .createVenue,
                                                    ev.name,
                                                  )
                                                      ? AppRoutes.venueAdd
                                                      : AppRoutes
                                                          .venueLayoutBase,
                                                  arguments: store
                                                          .canPerformOnEvent(
                                                    BnzActionPermission
                                                        .createVenue,
                                                    ev.name,
                                                  )
                                                      ? {
                                                          'eventId': ev.id,
                                                          'venueId': v.id,
                                                        }
                                                      : v.id,
                                                ),
                                                borderRadius:
                                                    BorderRadius.circular(10),
                                                child: Container(
                                                  width: 36,
                                                  height: 36,
                                                  decoration: BoxDecoration(
                                                    color: BnzColors.white,
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                            10),
                                                    border: Border.all(
                                                      color: const Color(
                                                          0xFFE4DFE3),
                                                    ),
                                                  ),
                                                  child: const Icon(
                                                    Icons.edit_outlined,
                                                    size: 18,
                                                    color: BnzColors.deepPlum,
                                                  ),
                                                ),
                                              ),
                                            ),
                                          ],
                                          if (store.canPerformOnEvent(
                                            BnzActionPermission.deleteVenue,
                                            ev.name,
                                          )) ...[
                                            const SizedBox(width: 8),
                                            Tooltip(
                                              message: 'Delete Venue',
                                              child: InkWell(
                                                key: ValueKey(
                                                    'venue_delete_${v.id}'),
                                                onTap: () {
                                                  store.deleteVenueRecord(v.id);
                                                  showBnzToast(
                                                    context,
                                                    '${v.name} deleted.',
                                                  );
                                                },
                                                borderRadius:
                                                    BorderRadius.circular(10),
                                                child: Container(
                                                  width: 36,
                                                  height: 36,
                                                  decoration: BoxDecoration(
                                                    color: BnzColors.white,
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                            10),
                                                    border: Border.all(
                                                      color: const Color(
                                                          0xFFE4DFE3),
                                                    ),
                                                  ),
                                                  child: const Icon(
                                                    Icons.delete_outline,
                                                    size: 18,
                                                    color:
                                                        BnzColors.errorCrimson,
                                                  ),
                                                ),
                                              ),
                                            ),
                                          ],
                                          const Spacer(),
                                          VenueOrientationToggle(
                                            orientation: v.orientation,
                                            onChanged: (next) {
                                              if (v.setOrientation(next)) {
                                                store.saveVenueRecord(v);
                                                setState(() {});
                                              }
                                            },
                                            onRotateLayout: () {
                                              v.rotateLayout90();
                                              store.saveVenueRecord(v);
                                              setState(() {});
                                            },
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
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

  Widget _statChip(String label, String value, {bool highlight = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
      decoration: BoxDecoration(
        color: highlight ? BnzColors.successSurface : BnzColors.surfaceMuted,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: BnzTypography.caption()),
          Text(
            value,
            style: BnzTypography.fieldLabel(
              color:
                  highlight ? BnzColors.successGreen : BnzColors.inkPrimary,
            ),
          ),
        ],
      ),
    );
  }
}
