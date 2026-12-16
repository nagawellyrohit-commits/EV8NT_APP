import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_feedback.dart';
import 'venue_seating_models.dart';

enum VenueCanvasMode {
  emptyPreview,
  infrastructureBase,
  layoutBuilder,
  seatAllocation,
  publishedPlan,
}

/// Interactive 2D Venue & Seating canvas supporting drag-and-drop of Stage,
/// Entry, Exit, Sofas, Cabaret Round Tables (4/6/8 open stage-facing side),
/// Theatre Rows, seat selection, pinch-to-zoom, pan, and Fit-to-Screen.
class VenueInteractiveCanvas extends StatefulWidget {
  const VenueInteractiveCanvas({
    super.key,
    required this.venue,
    required this.mode,
    this.height = 320,
    this.usePublishedSnapshot = false,
    this.selectedElementId,
    this.selectedInfraId,
    this.selectedSeatId,
    this.greenHighlightSeatIds = const {},
    this.vacantPreviewSeatIds = const {},
    this.multiSelectedSeatIds = const {},
    this.conflictElementIds = const {},
    this.onSelectElement,
    this.onSelectInfra,
    this.onMoveInfra,
    this.onMoveElement,
    this.onTapSeat,
    this.showZoomToolbar = true,
    this.showCardBorder = true,
    this.topDimPrefix = 'W',
    this.rightDimPrefix = 'L',
  });

  final VenueSeatingRecord venue;
  final VenueCanvasMode mode;
  final double height;
  final bool usePublishedSnapshot;
  final String? selectedElementId;
  final String? selectedInfraId;
  final String? selectedSeatId;
  final Set<String> greenHighlightSeatIds;
  final Set<String> vacantPreviewSeatIds;
  final Set<String> multiSelectedSeatIds;
  final Set<String> conflictElementIds;
  final ValueChanged<String?>? onSelectElement;
  final ValueChanged<String?>? onSelectInfra;
  final void Function(String infraId, double xFt, double yFt)? onMoveInfra;
  final void Function(String elementId, double xFt, double yFt)? onMoveElement;
  final ValueChanged<String>? onTapSeat;
  final bool showZoomToolbar;
  final bool showCardBorder;
  final String topDimPrefix;
  final String rightDimPrefix;

  @override
  State<VenueInteractiveCanvas> createState() => _VenueInteractiveCanvasState();
}

class _VenueInteractiveCanvasState extends State<VenueInteractiveCanvas> {
  final TransformationController _transformCtrl = TransformationController();
  double _currentScale = 1.0;

  // Active drag state in venue feet coordinates
  String? _draggingInfraId;
  String? _draggingElementId;
  Offset? _dragStartLocal;
  double _dragOriginXFt = 0;
  double _dragOriginYFt = 0;
  double? _dragPreviewXFt;
  double? _dragPreviewYFt;
  bool _dragPreviewConflict = false;
  String? _dragPreviewError;

  // Cached layout geometry for hit-testing
  Rect _lastVenueRectPx = Rect.zero;
  double _lastPxPerFt = 1.0;
  double _lastPxPerFtX = 1.0;
  double _lastPxPerFtY = 1.0;

  @override
  void dispose() {
    _transformCtrl.dispose();
    super.dispose();
  }

  void _setZoom(double nextScale) {
    final clamped = nextScale.clamp(0.7, 3.5);
    setState(() {
      _currentScale = clamped;
      _transformCtrl.value = Matrix4.diagonal3Values(clamped, clamped, 1.0);
    });
  }

  void _fitToScreen() {
    setState(() {
      _currentScale = 1.0;
      _transformCtrl.value = Matrix4.identity();
    });
  }

  bool get _canDragInfra =>
      widget.mode == VenueCanvasMode.infrastructureBase ||
      widget.mode == VenueCanvasMode.layoutBuilder;

  bool get _canDragSeating =>
      widget.mode == VenueCanvasMode.layoutBuilder ||
      (widget.mode == VenueCanvasMode.infrastructureBase &&
          widget.onMoveElement != null);

  bool get _canTapSeats =>
      widget.mode == VenueCanvasMode.seatAllocation ||
      widget.mode == VenueCanvasMode.publishedPlan;

  List<VenueInfrastructureItem> get _activeInfra {
    if (widget.usePublishedSnapshot && widget.venue.publishedSnapshot != null) {
      return widget.venue.publishedSnapshot!.infrastructure;
    }
    return widget.venue.infrastructure;
  }

  List<SeatingElementModel> get _activeElements {
    if (widget.usePublishedSnapshot && widget.venue.publishedSnapshot != null) {
      return widget.venue.publishedSnapshot!.elements;
    }
    return widget.venue.elements;
  }

  Map<String, SeatPositionModel> get _activeSeats {
    if (widget.usePublishedSnapshot && widget.venue.publishedSnapshot != null) {
      return widget.venue.publishedSnapshot!.seats;
    }
    return widget.venue.seats;
  }

  double get _venueW =>
      widget.usePublishedSnapshot && widget.venue.publishedSnapshot != null
          ? widget.venue.publishedSnapshot!.widthFt
          : widget.venue.widthFt;

  double get _venueL =>
      widget.usePublishedSnapshot && widget.venue.publishedSnapshot != null
          ? widget.venue.publishedSnapshot!.lengthFt
          : widget.venue.lengthFt;

  Offset _toVenueFt(Offset localPx) {
    if (_lastPxPerFtX <= 0 || _lastPxPerFtY <= 0) return Offset.zero;
    return Offset(
      (localPx.dx - _lastVenueRectPx.left) / _lastPxPerFtX,
      (localPx.dy - _lastVenueRectPx.top) / _lastPxPerFtY,
    );
  }

  void _handleTapDown(TapDownDetails details) {
    final ptFt = _toVenueFt(details.localPosition);

    // 1. Seat tap in Allocation / Published mode
    if (_canTapSeats) {
      final hitSeat = _hitTestSeat(details.localPosition);
      if (hitSeat != null) {
        widget.onTapSeat?.call(hitSeat);
        return;
      }
      widget.onSelectElement?.call(null);
    }

    // 2. Infrastructure hit-test
    if (_canDragInfra) {
      for (final infra in _activeInfra.reversed) {
        final r = infra.rect;
        final pad = infra.type == 'door' ? 9.0 : 1.0;
        if (ptFt.dx >= r.left - pad &&
            ptFt.dx <= r.right + pad &&
            ptFt.dy >= r.top - pad &&
            ptFt.dy <= r.bottom + pad) {
          widget.onSelectInfra?.call(infra.id);
          widget.onSelectElement?.call(null);
          return;
        }
      }
    }

    // 3. Seating element hit-test in Builder mode
    if (_canDragSeating) {
      for (final el in _activeElements.reversed) {
        final r = el.rect;
        if (ptFt.dx >= r.left - 0.5 &&
            ptFt.dx <= r.right + 0.5 &&
            ptFt.dy >= r.top - 0.5 &&
            ptFt.dy <= r.bottom + 0.5) {
          widget.onSelectElement?.call(el.id);
          widget.onSelectInfra?.call(null);
          return;
        }
      }
      widget.onSelectElement?.call(null);
      widget.onSelectInfra?.call(null);
    }
  }

  void _handlePanStart(DragStartDetails details) {
    if (!_canDragInfra && !_canDragSeating) return;
    final ptFt = _toVenueFt(details.localPosition);
    _draggingInfraId = null;
    _draggingElementId = null;

    if (_canDragInfra) {
      for (final infra in _activeInfra.reversed) {
        final r = infra.rect;
        final pad = infra.type == 'door' ? 9.0 : 1.0;
        if (ptFt.dx >= r.left - pad &&
            ptFt.dx <= r.right + pad &&
            ptFt.dy >= r.top - pad &&
            ptFt.dy <= r.bottom + pad) {
          _draggingInfraId = infra.id;
          _dragStartLocal = details.localPosition;
          _dragOriginXFt = infra.xFt;
          _dragOriginYFt = infra.yFt;
          _dragPreviewXFt = infra.xFt;
          _dragPreviewYFt = infra.yFt;
          _dragPreviewConflict = false;
          _dragPreviewError = null;
          widget.onSelectInfra?.call(infra.id);
          widget.onSelectElement?.call(null);
          return;
        }
      }
    }

    if (_canDragSeating) {
      for (final el in _activeElements.reversed) {
        final r = el.rect;
        if (ptFt.dx >= r.left - 0.5 &&
            ptFt.dx <= r.right + 0.5 &&
            ptFt.dy >= r.top - 0.5 &&
            ptFt.dy <= r.bottom + 0.5) {
          _draggingElementId = el.id;
          _dragStartLocal = details.localPosition;
          _dragOriginXFt = el.xFt;
          _dragOriginYFt = el.yFt;
          _dragPreviewXFt = el.xFt;
          _dragPreviewYFt = el.yFt;
          _dragPreviewConflict = false;
          _dragPreviewError = null;
          widget.onSelectElement?.call(el.id);
          widget.onSelectInfra?.call(null);
          return;
        }
      }
    }
  }

  void _handlePanUpdate(DragUpdateDetails details) {
    if (_dragStartLocal == null || _lastPxPerFtX <= 0 || _lastPxPerFtY <= 0) {
      return;
    }
    final dxFt =
        (details.localPosition.dx - _dragStartLocal!.dx) / _lastPxPerFtX;
    final dyFt =
        (details.localPosition.dy - _dragStartLocal!.dy) / _lastPxPerFtY;

    if (_draggingInfraId != null) {
      final draggedItem =
          _activeInfra.where((i) => i.id == _draggingInfraId).firstOrNull;
      if (draggedItem == null) return;
      if (draggedItem.type == 'door') {
        // Doors track the pointer directly and snap smoothly along the 4 hall walls.
        final ptFt = _toVenueFt(details.localPosition);
        widget.onMoveInfra?.call(_draggingInfraId!, ptFt.dx, ptFt.dy);
      } else {
        final candX = (_dragOriginXFt + dxFt)
            .clamp(0.0, math.max(0.0, _venueW - draggedItem.effectiveWidthFt))
            .toDouble();
        final candY = (_dragOriginYFt + dyFt)
            .clamp(0.0, math.max(0.0, _venueL - draggedItem.effectiveDepthFt))
            .toDouble();
        final err = widget.venue.checkInfrastructureDropConflict(
          draggedItem.id,
          candX,
          candY,
        );
        setState(() {
          _dragPreviewXFt = candX;
          _dragPreviewYFt = candY;
          _dragPreviewConflict = err != null;
          _dragPreviewError = err;
        });
      }
    } else if (_draggingElementId != null) {
      final draggedEl =
          _activeElements.where((e) => e.id == _draggingElementId).firstOrNull;
      if (draggedEl == null) return;
      final snapped = widget.venue.snapSeatingToRowLine(
        draggedEl.id,
        _dragOriginXFt + dxFt,
        _dragOriginYFt + dyFt,
      );
      final err = widget.venue.checkSeatingDropConflict(
        draggedEl.id,
        snapped.$1,
        snapped.$2,
      );
      setState(() {
        _dragPreviewXFt = snapped.$1;
        _dragPreviewYFt = snapped.$2;
        _dragPreviewConflict = err != null;
        _dragPreviewError = err;
      });
    }
  }

  void _handlePanEnd(DragEndDetails _) {
    final infraId = _draggingInfraId;
    final elId = _draggingElementId;
    final dropX = _dragPreviewXFt;
    final dropY = _dragPreviewYFt;
    final hadConflict = _dragPreviewConflict;
    final conflictMsg = _dragPreviewError;

    setState(() {
      _draggingInfraId = null;
      _draggingElementId = null;
      _dragStartLocal = null;
      _dragPreviewXFt = null;
      _dragPreviewYFt = null;
      _dragPreviewConflict = false;
      _dragPreviewError = null;
    });

    if (infraId != null) {
      final item = _activeInfra.where((i) => i.id == infraId).firstOrNull;
      if (item != null && item.type == 'door') return;
      if (hadConflict) {
        showBnzToast(
          context,
          conflictMsg ?? 'Cannot place here — returned to previous position.',
          isError: true,
        );
        return;
      }
      if (dropX != null && dropY != null) {
        widget.onMoveInfra?.call(infraId, dropX, dropY);
      }
    } else if (elId != null) {
      if (hadConflict) {
        showBnzToast(
          context,
          conflictMsg ?? 'Cannot place here — returned to previous position.',
          isError: true,
        );
        return;
      }
      if (dropX != null && dropY != null) {
        widget.onMoveElement?.call(elId, dropX, dropY);
      }
    }
  }

  /// Computes exact pixel positions of every individual chair for hit-testing.
  String? _hitTestSeat(Offset localPx) {
    final stageItem = _activeInfra.where((i) => i.type == 'stage').firstOrNull;
    final stageCenterFt = stageItem != null
        ? Offset(stageItem.rect.centerX, stageItem.rect.centerY)
        : Offset(_venueW / 2, 0);

    String? bestSeatId;
    var bestDist = 18.0; // generous touch radius

    for (final el in _activeElements) {
      final positions = computeElementSeatCentersPx(
        element: el,
        venueRectPx: _lastVenueRectPx,
        pxPerFt: _lastPxPerFt,
        pxPerFtX: _lastPxPerFtX,
        pxPerFtY: _lastPxPerFtY,
        stageCenterFt: stageCenterFt,
      );
      for (final entry in positions.entries) {
        final d = (entry.value - localPx).distance;
        if (d < bestDist) {
          bestDist = d;
          bestSeatId = entry.key;
        }
      }
    }
    return bestSeatId;
  }

  @override
  Widget build(BuildContext context) {
    final allowPanZoom = widget.mode != VenueCanvasMode.emptyPreview;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.showZoomToolbar && allowPanZoom)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(
              children: [
                Text(
                  '${(_currentScale * 100).round()}%',
                  style: BnzTypography.caption(color: BnzColors.deepPlum)
                      .copyWith(fontWeight: FontWeight.w700),
                ),
                const Spacer(),
                _toolbarIconBtn(
                  icon: Icons.remove,
                  tooltip: 'Zoom Out',
                  onTap: () => _setZoom(_currentScale - 0.25),
                ),
                const SizedBox(width: 6),
                _toolbarIconBtn(
                  icon: Icons.add,
                  tooltip: 'Zoom In',
                  onTap: () => _setZoom(_currentScale + 0.25),
                ),
                const SizedBox(width: 6),
                _toolbarIconBtn(
                  icon: Icons.fit_screen_outlined,
                  tooltip: 'Fit to Screen',
                  onTap: _fitToScreen,
                ),
              ],
            ),
          ),
        Container(
          height: widget.height,
          width: double.infinity,
          clipBehavior: widget.showCardBorder ? Clip.antiAlias : Clip.none,
          decoration: widget.showCardBorder
              ? BoxDecoration(
                  color: BnzColors.white,
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: BnzColors.borderCard),
                )
              : null,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final canvasSize =
                  Size(constraints.maxWidth, constraints.maxHeight);
              final isCleanCanvas = !widget.showCardBorder ||
                  widget.mode == VenueCanvasMode.emptyPreview ||
                  widget.mode == VenueCanvasMode.infrastructureBase;
              final metrics = _computeVenueMetrics(
                canvasSize,
                _venueW,
                _venueL,
                isCleanLayout: isCleanCanvas,
                reserveBottomDoorSpace:
                    widget.mode != VenueCanvasMode.emptyPreview &&
                        isCleanCanvas,
              );
              _lastVenueRectPx = metrics.$1;
              _lastPxPerFtX = metrics.$2;
              _lastPxPerFtY = metrics.$3;
              _lastPxPerFt = math.min(metrics.$2, metrics.$3);

              final painted = GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTapDown: _handleTapDown,
                onPanStart:
                    (_canDragInfra || _canDragSeating) ? _handlePanStart : null,
                onPanUpdate: (_canDragInfra || _canDragSeating)
                    ? _handlePanUpdate
                    : null,
                onPanEnd:
                    (_canDragInfra || _canDragSeating) ? _handlePanEnd : null,
                child: CustomPaint(
                  size: canvasSize,
                  painter: _VenueCanvasCustomPainter(
                    venue: widget.venue,
                    mode: widget.mode,
                    venueRectPx: metrics.$1,
                    pxPerFt: math.min(metrics.$2, metrics.$3),
                    pxPerFtX: metrics.$2,
                    pxPerFtY: metrics.$3,
                    zoomScale: _currentScale,
                    cleanStyle: isCleanCanvas,
                    infrastructure: _activeInfra,
                    elements: _activeElements,
                    seats: _activeSeats,
                    venueWidthFt: _venueW,
                    venueLengthFt: _venueL,
                    selectedElementId: widget.selectedElementId,
                    selectedInfraId: widget.selectedInfraId,
                    selectedSeatId: widget.selectedSeatId,
                    greenHighlightSeatIds: widget.greenHighlightSeatIds,
                    vacantPreviewSeatIds: widget.vacantPreviewSeatIds,
                    multiSelectedSeatIds: widget.multiSelectedSeatIds,
                    conflictElementIds: {
                      ...widget.conflictElementIds,
                      if (_dragPreviewConflict && _draggingElementId != null)
                        _draggingElementId!,
                    },
                    draggingElementId: _draggingElementId,
                    draggingInfraId: _draggingInfraId,
                    dragPreviewXFt: _dragPreviewXFt,
                    dragPreviewYFt: _dragPreviewYFt,
                    dragPreviewConflict: _dragPreviewConflict,
                    topDimPrefix: widget.topDimPrefix,
                    rightDimPrefix: widget.rightDimPrefix,
                  ),
                ),
              );

              if (!allowPanZoom) return painted;

              return InteractiveViewer(
                clipBehavior:
                    widget.showCardBorder ? Clip.hardEdge : Clip.none,
                transformationController: _transformCtrl,
                minScale: 0.7,
                maxScale: 3.5,
                panEnabled: _draggingInfraId == null && _draggingElementId == null,
                onInteractionUpdate: (_) {
                  final s = _transformCtrl.value.getMaxScaleOnAxis();
                  if ((s - _currentScale).abs() > 0.03) {
                    setState(() => _currentScale = s);
                  }
                },
                child: painted,
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _toolbarIconBtn({
    required IconData icon,
    required String tooltip,
    required VoidCallback onTap,
  }) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            color: BnzColors.surfaceLavender,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: BnzColors.borderDefault),
          ),
          child: Icon(icon, size: 16, color: BnzColors.primaryMagenta),
        ),
      ),
    );
  }
}

(Rect, double, double) _computeVenueMetrics(
  Size canvasSize,
  double venueWidthFt,
  double venueLengthFt, {
  bool isCleanLayout = false,
  bool reserveBottomDoorSpace = false,
}) {
  final topPad = isCleanLayout
      ? (reserveBottomDoorSpace ? 42.0 : 36.0)
      : 32.0; // space for top Width pill & outward door
  final rightPad = isCleanLayout
      ? (reserveBottomDoorSpace ? 42.0 : 38.0)
      : 48.0; // space for right Length pill & outward door
  final bottomPad = isCleanLayout
      ? (reserveBottomDoorSpace ? 22.0 : 6.0)
      : 28.0;
  final leftPad = isCleanLayout
      ? (reserveBottomDoorSpace ? 14.0 : 2.0)
      : 18.0;

  final availW = math.max(40.0, canvasSize.width - leftPad - rightPad);
  final availH = math.max(40.0, canvasSize.height - topPad - bottomPad);

  final safeW = venueWidthFt > 0 ? venueWidthFt : 80.0;
  final safeL = venueLengthFt > 0 ? venueLengthFt : 120.0;

  final baseScale = math.min(availW / safeW, availH / safeL);
  final drawW = safeW * baseScale;
  var drawH = safeL * baseScale;

  // In landscape on clean canvases, give the vertical length extra visual
  // height so the floor, stage, clearance, and seating feel big and clear
  // while staying clearly wider than tall.
  if (isCleanLayout && safeW > safeL) {
    final maxLandscapeH = math.min(availH, drawW * 0.86);
    drawH = math.min(maxLandscapeH, drawH * 1.28);
  }

  final pxPerFtX = drawW / safeW;
  final pxPerFtY = drawH / safeL;

  final left = leftPad + (availW - drawW) / 2;
  final top = topPad + (availH - drawH) / 2;
  return (Rect.fromLTWH(left, top, drawW, drawH), pxPerFtX, pxPerFtY);
}

/// Computes exact screen pixel center for every individual seat belonging to
/// [element], ensuring Corporate Cabaret Round Tables keep their stage-facing
/// side open and dynamically aimed toward [stageCenterFt].
Map<String, Offset> computeElementSeatCentersPx({
  required SeatingElementModel element,
  required Rect venueRectPx,
  required double pxPerFt,
  double? pxPerFtX,
  double? pxPerFtY,
  required Offset stageCenterFt,
}) {
  final out = <String, Offset>{};
  final sx = pxPerFtX ?? pxPerFt;
  final sy = pxPerFtY ?? pxPerFt;
  final rFt = element.rect;
  final elRectPx = Rect.fromLTWH(
    venueRectPx.left + rFt.left * sx,
    venueRectPx.top + rFt.top * sy,
    rFt.width * sx,
    rFt.height * sy,
  );
  final count = element.seatIds.length;
  if (count == 0) return out;

  if (element.isRoundTable) {
    final centerPx = elRectPx.center;
    final tableRadiusPx = math.min(elRectPx.width, elRectPx.height) * 0.28;
    final chairOrbitPx = math.min(elRectPx.width, elRectPx.height) * 0.42;

    // Direction from table center toward the Stage's actual center
    final angleToStage = math.atan2(
      stageCenterFt.dy - rFt.centerY,
      stageCenterFt.dx - rFt.centerX,
    );
    // Leave a 110-degree opening facing the stage; arrange chairs around remaining 250 deg
    const openHalfRad = 55.0 * math.pi / 180.0;
    final startAngle = angleToStage + openHalfRad + (element.rotationDeg * math.pi / 180.0);
    const sweep = (2 * math.pi) - (2 * openHalfRad);

    for (var i = 0; i < count; i++) {
      final frac = count > 1 ? i / (count - 1) : 0.5;
      final theta = startAngle + frac * sweep;
      final dist = math.max(tableRadiusPx + 3.0, chairOrbitPx);
      out[element.seatIds[i]] = Offset(
        centerPx.dx + dist * math.cos(theta),
        centerPx.dy + dist * math.sin(theta),
      );
    }
    return out;
  }

  // Sofa or Theatre Row: evenly distribute seats along major axis
  final isVertical = element.rotationDeg.round() % 180 == 90;
  for (var i = 0; i < count; i++) {
    final frac = (i + 0.5) / count;
    if (isVertical) {
      out[element.seatIds[i]] = Offset(
        elRectPx.center.dx,
        elRectPx.top + frac * elRectPx.height,
      );
    } else {
      out[element.seatIds[i]] = Offset(
        elRectPx.left + frac * elRectPx.width,
        elRectPx.center.dy,
      );
    }
  }
  return out;
}

class _VenueCanvasCustomPainter extends CustomPainter {
  const _VenueCanvasCustomPainter({
    required this.venue,
    required this.mode,
    required this.venueRectPx,
    required this.pxPerFt,
    double? pxPerFtX,
    double? pxPerFtY,
    required this.zoomScale,
    this.cleanStyle = false,
    required this.infrastructure,
    required this.elements,
    required this.seats,
    required this.venueWidthFt,
    required this.venueLengthFt,
    this.selectedElementId,
    this.selectedInfraId,
    this.selectedSeatId,
    this.greenHighlightSeatIds = const {},
    this.vacantPreviewSeatIds = const {},
    this.multiSelectedSeatIds = const {},
    this.conflictElementIds = const {},
    this.draggingElementId,
    this.draggingInfraId,
    this.dragPreviewXFt,
    this.dragPreviewYFt,
    this.dragPreviewConflict = false,
    this.topDimPrefix = 'W',
    this.rightDimPrefix = 'L',
  })  : pxPerFtX = pxPerFtX ?? pxPerFt,
        pxPerFtY = pxPerFtY ?? pxPerFt;

  final VenueSeatingRecord venue;
  final VenueCanvasMode mode;
  final Rect venueRectPx;
  final double pxPerFt;
  final double pxPerFtX;
  final double pxPerFtY;
  final double zoomScale;
  final bool cleanStyle;
  final List<VenueInfrastructureItem> infrastructure;
  final List<SeatingElementModel> elements;
  final Map<String, SeatPositionModel> seats;
  final double venueWidthFt;
  final double venueLengthFt;
  final String? selectedElementId;
  final String? selectedInfraId;
  final String? selectedSeatId;
  final Set<String> greenHighlightSeatIds;
  final Set<String> vacantPreviewSeatIds;
  final Set<String> multiSelectedSeatIds;
  final Set<String> conflictElementIds;
  final String? draggingElementId;
  final String? draggingInfraId;
  final double? dragPreviewXFt;
  final double? dragPreviewYFt;
  final bool dragPreviewConflict;
  final String topDimPrefix;
  final String rightDimPrefix;

  @override
  void paint(Canvas canvas, Size size) {
    final isCleanEmpty = mode == VenueCanvasMode.emptyPreview;
    final isCleanLayout =
        cleanStyle || isCleanEmpty || mode == VenueCanvasMode.infrastructureBase;
    // 1. Venue floor background + subtle engineering grid
    final bgPaint = Paint()
      ..color = isCleanLayout ? const Color(0xFFFCFAFB) : const Color(0xFFFAF8F9);
    final rrect = RRect.fromRectAndRadius(
      venueRectPx,
      Radius.circular(isCleanLayout ? 10 : 6),
    );
    canvas.drawRRect(rrect, bgPaint);

    // Subtle 10ft grid lines inside venue
    final gridPaint = Paint()
      ..color = const Color(0xFFEFEAF0)
      ..strokeWidth = 0.7;
    const stepFt = 10.0;
    for (var x = stepFt; x < venueWidthFt; x += stepFt) {
      final px = venueRectPx.left + x * pxPerFtX;
      canvas.drawLine(
        Offset(px, venueRectPx.top),
        Offset(px, venueRectPx.bottom),
        gridPaint,
      );
    }
    for (var y = stepFt; y < venueLengthFt; y += stepFt) {
      final py = venueRectPx.top + y * pxPerFtY;
      canvas.drawLine(
        Offset(venueRectPx.left, py),
        Offset(venueRectPx.right, py),
        gridPaint,
      );
    }

    // Venue outer boundary (soft, refined plum outline)
    final borderPaint = Paint()
      ..color = const Color(0xFFC4A7BD)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;
    canvas.drawRRect(rrect, borderPaint);

    // 2. Dimension annotations (Width at top, Length on right, Ceiling Height below)
    _drawDimensions(canvas);

    // Screen 03 (Empty Preview): stop right here — pristine grid with ZERO infrastructure/seating
    if (isCleanEmpty) {
      return;
    }

    // Build preview-adjusted infrastructure list during live drag
    final effectiveInfra = <VenueInfrastructureItem>[
      for (final infra in infrastructure)
        if (infra.id == draggingInfraId &&
            infra.type != 'door' &&
            dragPreviewXFt != null &&
            dragPreviewYFt != null)
          (infra.copy()
            ..xFt = dragPreviewXFt!
            ..yFt = dragPreviewYFt!)
        else
          infra,
    ];

    // Subtle origin ghost when dragging an infrastructure item
    if (draggingInfraId != null && dragPreviewXFt != null) {
      final orig =
          infrastructure.where((i) => i.id == draggingInfraId).firstOrNull;
      if (orig != null && orig.type != 'door') {
        _drawDashedRect(
          canvas,
          _ftRectToPx(orig.rect),
          Paint()
            ..color = BnzColors.textMuted.withValues(alpha: 0.45)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.1,
        );
      }
    }

    // 3. Protected Stage-to-Seating Clearance Zone(s) (subtle purple dashed area)
    final stageItems = effectiveInfra.where((i) => i.type == 'stage').toList();
    final stageItem = stageItems.firstOrNull;
    for (final st in stageItems) {
      final isDraggingStageConflict =
          st.id == draggingInfraId && dragPreviewConflict;
      final stClearanceFt = venue.clearanceForStage(st);
      final cRectFt = st.stageClearanceRect(
        clearanceFt: stClearanceFt,
        venueWidthFt: venueWidthFt,
        venueLengthFt: venueLengthFt,
      );
      final cRectPx = _ftRectToPx(cRectFt);
      canvas.drawRect(
        cRectPx,
        Paint()
          ..color = isDraggingStageConflict
              ? BnzColors.errorCrimson.withValues(alpha: 0.16)
              : const Color(0x1F9A0D70),
      );
      _drawDashedRect(
        canvas,
        cRectPx,
        Paint()
          ..color = isDraggingStageConflict
              ? BnzColors.errorCrimson
              : const Color(0xAA9A0D70)
          ..style = PaintingStyle.stroke
          ..strokeWidth = isDraggingStageConflict ? 1.5 : 1.1,
      );
      if (cRectPx.height >= 12 && cRectPx.width >= 48) {
        final cLabel =
            'Stage Clearance (${VenueUnitConverter.formatFromFeet(stClearanceFt, venue.unit)} ${VenueUnitConverter.shortLabel(venue.unit)})';
        _drawCenteredText(
          canvas,
          cLabel,
          cRectPx.center,
          TextStyle(
            fontSize: 7.5,
            fontWeight: FontWeight.w600,
            color: isDraggingStageConflict
                ? BnzColors.errorCrimson
                : BnzColors.primaryMagenta,
          ),
        );
      }
    }

    // 4. Venue Infrastructure (Stage, Door, Console, Counter, legacy Entry/Exit)
    for (final infra in effectiveInfra) {
      final selected = infra.id == selectedInfraId;
      final isConflictDrag =
          infra.id == draggingInfraId && dragPreviewConflict;
      if (infra.type == 'door') {
        _drawArchitecturalDoor(canvas, infra, selected: selected);
        continue;
      }
      final pxRect = _ftRectToPx(infra.rect);
      final fillColor = isConflictDrag
          ? BnzColors.errorCrimson
          : switch (infra.type) {
              'stage' => BnzColors.deepPlum,
              'entry' => BnzColors.successGreen,
              'console' => const Color(0xFF5E2B97),
              'counter' => const Color(0xFF7A1C6B),
              _ => BnzColors.errorCrimson,
            };
      canvas.drawRRect(
        RRect.fromRectAndRadius(pxRect, const Radius.circular(5)),
        Paint()..color = fillColor,
      );
      if (selected || isConflictDrag) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(pxRect.inflate(2), const Radius.circular(6)),
          Paint()
            ..color = isConflictDrag
                ? BnzColors.errorCrimson
                : BnzColors.primaryMagenta
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.0,
        );
      }
      // Fit infrastructure label strictly inside its rectangle (auto-rotating
      // vertical bars such as a 90°-rotated Stage so text never overflows).
      final isVertical = pxRect.height > pxRect.width * 1.35;
      final spanAlong = isVertical ? pxRect.height : pxRect.width;
      final spanCross = isVertical ? pxRect.width : pxRect.height;
      if (spanCross >= 6.5 && spanAlong >= 14.0) {
        final maxByCross = (spanCross * 0.52).clamp(5.0, 10.0);
        final maxByAlong =
            ((spanAlong - 4.0) / math.max(1.0, infra.label.length * 0.68))
                .clamp(4.5, 10.0);
        final fontSize = math.min(maxByCross, maxByAlong);
        canvas.save();
        canvas.clipRRect(
          RRect.fromRectAndRadius(pxRect, const Radius.circular(5)),
        );
        if (isVertical) {
          canvas.translate(pxRect.center.dx, pxRect.center.dy);
          canvas.rotate(-math.pi / 2);
          _drawCenteredText(
            canvas,
            infra.label,
            Offset.zero,
            TextStyle(
              fontSize: fontSize,
              fontWeight: FontWeight.w700,
              color: BnzColors.white,
            ),
          );
        } else {
          _drawCenteredText(
            canvas,
            infra.label,
            pxRect.center,
            TextStyle(
              fontSize: fontSize,
              fontWeight: FontWeight.w700,
              color: BnzColors.white,
            ),
          );
        }
        canvas.restore();
      }
    }

    if (mode == VenueCanvasMode.infrastructureBase && elements.isEmpty) return;

    // 5. Seating Elements (Sofas, Cabaret Round Tables, Theatre Rows)
    final stageCenterFt = stageItem != null
        ? Offset(stageItem.rect.centerX, stageItem.rect.centerY)
        : Offset(venueWidthFt / 2, 0);

    final showDetailedLabels =
        elements.length <= 45 || zoomScale >= 1.5;

    // Subtle origin ghost when dragging a seating element
    if (draggingElementId != null && dragPreviewXFt != null) {
      final orig =
          elements.where((e) => e.id == draggingElementId).firstOrNull;
      if (orig != null) {
        _drawDashedRect(
          canvas,
          _ftRectToPx(orig.rect),
          Paint()
            ..color = BnzColors.textMuted.withValues(alpha: 0.45)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.1,
        );
      }
    }

    for (final rawEl in elements) {
      final el = (rawEl.id == draggingElementId &&
              dragPreviewXFt != null &&
              dragPreviewYFt != null)
          ? (rawEl.copy()
            ..xFt = dragPreviewXFt!
            ..yFt = dragPreviewYFt!)
          : rawEl;
      final pxRect = _ftRectToPx(el.rect);
      final isSelected = el.id == selectedElementId;
      final hasConflict = conflictElementIds.contains(el.id);

      final seatCenters = computeElementSeatCentersPx(
        element: el,
        venueRectPx: venueRectPx,
        pxPerFt: pxPerFt,
        pxPerFtX: pxPerFtX,
        pxPerFtY: pxPerFtY,
        stageCenterFt: stageCenterFt,
      );

      if (el.isRoundTable) {
        _drawRoundTable(
          canvas,
          el,
          pxRect,
          seatCenters,
          isSelected: isSelected,
          hasConflict: hasConflict,
          showLabels: showDetailedLabels,
        );
      } else if (el.isSofa) {
        _drawSofa(
          canvas,
          el,
          pxRect,
          seatCenters,
          stageCenterFt: stageCenterFt,
          isSelected: isSelected,
          hasConflict: hasConflict,
          showLabels: showDetailedLabels,
        );
      } else {
        _drawTheatreRow(
          canvas,
          el,
          pxRect,
          seatCenters,
          isSelected: isSelected,
          hasConflict: hasConflict,
          showLabels: showDetailedLabels,
        );
      }
    }
  }

  void _drawRoundTable(
    Canvas canvas,
    SeatingElementModel el,
    Rect pxRect,
    Map<String, Offset> seatCenters, {
    required bool isSelected,
    required bool hasConflict,
    required bool showLabels,
  }) {
    final center = pxRect.center;
    final tableRadius = math.min(pxRect.width, pxRect.height) * 0.27;
    final chairRadius = (pxPerFt * 0.65).clamp(2.2, 6.5);

    // Table surface
    canvas.drawCircle(
      center,
      tableRadius,
      Paint()
        ..color = hasConflict
            ? BnzColors.errorSurface
            : BnzColors.surfaceLavender,
    );
    canvas.drawCircle(
      center,
      tableRadius,
      Paint()
        ..color = hasConflict
            ? BnzColors.errorCrimson
            : (isSelected ? BnzColors.primaryMagenta : BnzColors.borderSoftPlum)
        ..style = PaintingStyle.stroke
        ..strokeWidth = (isSelected || hasConflict) ? 1.8 : 1.0,
    );

    if (tableRadius >= 7) {
      _drawCenteredText(
        canvas,
        el.label,
        center,
        TextStyle(
          fontSize: (tableRadius * 0.65).clamp(5.5, 8.5),
          fontWeight: FontWeight.w700,
          color: hasConflict ? BnzColors.errorCrimson : BnzColors.deepPlum,
        ),
      );
    }

    // Individual chairs around the non-stage-facing arc (open toward stage)
    for (final sid in el.seatIds) {
      final pos = seatCenters[sid];
      if (pos == null) continue;
      _drawSeatMarker(
        canvas,
        pos,
        chairRadius,
        seats[sid],
        isSelectedSeat: sid == selectedSeatId,
        showGuestName: showLabels &&
            (mode == VenueCanvasMode.seatAllocation ||
                mode == VenueCanvasMode.publishedPlan),
      );
    }
  }

  void _drawSofa(
    Canvas canvas,
    SeatingElementModel el,
    Rect pxRect,
    Map<String, Offset> seatCenters, {
    required Offset stageCenterFt,
    required bool isSelected,
    required bool hasConflict,
    required bool showLabels,
  }) {
    final seatCount = el.seatIds.length.clamp(2, 3);
    final isVert = pxRect.height > pxRect.width;
    final double w = isVert ? pxRect.height : pxRect.width;
    final double h = isVert ? pxRect.width : pxRect.height;

    // Orient sofa so its seat cushions (-y in local space) always face Stage
    // (upright when Stage is at Top, rotating cleanly for Bottom, Left & Right).
    final double rotRad;
    if (isVert) {
      rotRad =
          stageCenterFt.dx < el.rect.centerX ? (-math.pi / 2) : (math.pi / 2);
    } else {
      rotRad = stageCenterFt.dy < el.rect.centerY ? 0.0 : math.pi;
    }

    final armW = (w * 0.13).clamp(1.8, 7.5);
    final armR = (armW * 0.48).clamp(1.0, 3.8);
    final backTop = -h / 2;
    final seatLedgeY = h * 0.04;
    final armTop = -h * 0.16;
    final baseBottom = h / 2;
    final baseCornerR = (h * 0.22).clamp(1.4, 4.5);
    final cushionR = (h * 0.24).clamp(1.2, 4.5);

    final innerLeft = -w / 2 + armW;
    final innerRight = w / 2 - armW;
    final innerSpan = math.max(2.0, innerRight - innerLeft);
    final cushionW = innerSpan / seatCount;

    final borderColor = hasConflict
        ? BnzColors.errorCrimson
        : (isSelected ? BnzColors.primaryMagenta : const Color(0xFF9C7EA6));

    // Continuous front body + raised left/right armrests silhouette
    final bodyPath = Path()
      ..moveTo(-w / 2, armTop + armR)
      ..arcToPoint(
        Offset(-w / 2 + armR, armTop),
        radius: Radius.circular(armR),
      )
      ..lineTo(innerLeft - armR * 0.7, armTop)
      ..arcToPoint(
        Offset(innerLeft, armTop + armR * 0.7),
        radius: Radius.circular(armR * 0.7),
      )
      ..lineTo(innerLeft, seatLedgeY)
      ..lineTo(innerRight, seatLedgeY)
      ..lineTo(innerRight, armTop + armR * 0.7)
      ..arcToPoint(
        Offset(innerRight + armR * 0.7, armTop),
        radius: Radius.circular(armR * 0.7),
      )
      ..lineTo(w / 2 - armR, armTop)
      ..arcToPoint(
        Offset(w / 2, armTop + armR),
        radius: Radius.circular(armR),
      )
      ..lineTo(w / 2, baseBottom - baseCornerR)
      ..arcToPoint(
        Offset(w / 2 - baseCornerR, baseBottom),
        radius: Radius.circular(baseCornerR),
      )
      ..lineTo(-w / 2 + baseCornerR, baseBottom)
      ..arcToPoint(
        Offset(-w / 2, baseBottom - baseCornerR),
        radius: Radius.circular(baseCornerR),
      )
      ..close();

    canvas.save();
    canvas.translate(pxRect.center.dx, pxRect.center.dy);
    canvas.rotate(rotRad);

    // 1. Individual rounded back cushions (2 for 2-seater, 3 for 3-seater)
    for (var i = 0; i < seatCount; i++) {
      final sid = i < el.seatIds.length ? el.seatIds[i] : '';
      final seat = seats[sid];
      final status = seat?.status ?? SeatStatus.available;
      final isSelSeat = sid.isNotEmpty &&
          (sid == selectedSeatId || multiSelectedSeatIds.contains(sid));
      final isVacantPreview =
          sid.isNotEmpty && vacantPreviewSeatIds.contains(sid);
      final isGreenHighlight =
          sid.isNotEmpty && greenHighlightSeatIds.contains(sid);

      final cLeft = innerLeft + i * cushionW + 0.35;
      final cRight = innerLeft + (i + 1) * cushionW - 0.35;
      final cushionRect = Rect.fromLTRB(cLeft, backTop, cRight, seatLedgeY + 1.0);
      final cushionRRect = RRect.fromRectAndCorners(
        cushionRect,
        topLeft: Radius.circular(cushionR),
        topRight: Radius.circular(cushionR),
      );

      final Color topTint;
      final Color botTint;
      if (hasConflict) {
        topTint = const Color(0xFFE97489);
        botTint = BnzColors.errorCrimson;
      } else if (isVacantPreview) {
        topTint = const Color(0xFFF3EFF5);
        botTint = const Color(0xFFD9D1DE);
      } else if (isGreenHighlight) {
        topTint = const Color(0xFF56C987);
        botTint = BnzColors.successGreen;
      } else {
        switch (status) {
          case SeatStatus.allocated:
            topTint = const Color(0xFF4CAF7D);
            botTint = BnzColors.successGreen;
          case SeatStatus.reserved:
            topTint = const Color(0xFFC23A98);
            botTint = BnzColors.primaryMagenta;
          case SeatStatus.blocked:
            topTint = const Color(0xFFE05A72);
            botTint = BnzColors.errorCrimson;
          case SeatStatus.available:
            topTint = const Color(0xFF8C7396);
            botTint = const Color(0xFF63486E);
        }
      }

      canvas.drawRRect(
        cushionRRect,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [topTint, botTint],
          ).createShader(cushionRect),
      );
      canvas.drawRRect(
        cushionRRect,
        Paint()
          ..color = isSelSeat
              ? BnzColors.deepPlum
              : (isVacantPreview ? BnzColors.deepPlum : borderColor)
          ..style = PaintingStyle.stroke
          ..strokeWidth = (isSelSeat || isVacantPreview) ? 1.6 : 0.75,
      );
    }

    // 2. Sculpted sofa front base + left/right armrests
    final bodyBounds = Rect.fromLTRB(-w / 2, armTop, w / 2, baseBottom);
    final bodyTopColor = hasConflict
        ? const Color(0xFFD94A65)
        : const Color(0xFF7B6086);
    final bodyBotColor = hasConflict
        ? const Color(0xFF9E1F39)
        : const Color(0xFF4E2A5B);
    canvas.drawPath(
      bodyPath,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [bodyTopColor, bodyBotColor],
        ).createShader(bodyBounds),
    );
    canvas.drawPath(
      bodyPath,
      Paint()
        ..color = borderColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = (isSelected || hasConflict) ? 1.5 : 0.85
        ..strokeJoin = StrokeJoin.round,
    );

    // Subtle crisp seat-ledge highlight matching reference sofa depth
    canvas.drawLine(
      Offset(innerLeft + 0.6, seatLedgeY + 0.4),
      Offset(innerRight - 0.6, seatLedgeY + 0.4),
      Paint()
        ..color = const Color(0xCCEADDF0)
        ..strokeWidth = 0.8,
    );

    // Clean sofa badge (S1, S2, …) inside the front apron when large enough
    final apronH = baseBottom - seatLedgeY;
    if (w >= 16 && apronH >= 5.5) {
      final badge = el.sofaNumber != null ? 'S${el.sofaNumber}' : el.label;
      canvas.save();
      canvas.translate(0, (seatLedgeY + baseBottom) / 2);
      // Keep text upright when sofa is rotated 180° (facing top Stage)
      if ((rotRad - math.pi).abs() < 0.01) {
        canvas.rotate(math.pi);
      }
      _drawCenteredText(
        canvas,
        badge,
        Offset.zero,
        TextStyle(
          fontSize: (apronH * 0.72).clamp(4.5, 7.5),
          fontWeight: FontWeight.w700,
          color: BnzColors.white,
        ),
      );
      canvas.restore();
    }

    canvas.restore();

    // Show guest first names when zoomed in during Allocation / Published view
    if (showLabels &&
        (mode == VenueCanvasMode.seatAllocation ||
            mode == VenueCanvasMode.publishedPlan)) {
      for (final sid in el.seatIds) {
        final seat = seats[sid];
        final pos = seatCenters[sid];
        if (pos == null ||
            seat == null ||
            !seat.isAllocated ||
            (seat.allocatedGuestName ?? '').isEmpty) {
          continue;
        }
        final first = seat.allocatedGuestName!.split(' ').first;
        _drawCenteredText(
          canvas,
          first.length > 7 ? '${first.substring(0, 6)}.' : first,
          Offset(pos.dx, pos.dy + h * 0.45),
          const TextStyle(
            fontSize: 5.5,
            fontWeight: FontWeight.w700,
            color: BnzColors.inkPrimary,
          ),
        );
      }
    }
  }

  void _drawTheatreRow(
    Canvas canvas,
    SeatingElementModel el,
    Rect pxRect,
    Map<String, Offset> seatCenters, {
    required bool isSelected,
    required bool hasConflict,
    required bool showLabels,
  }) {
    if (isSelected || hasConflict) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(pxRect.inflate(1.5), const Radius.circular(3)),
        Paint()
          ..color = hasConflict
              ? BnzColors.errorCrimson
              : BnzColors.primaryMagenta
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.4,
      );
    }

    final chairRadius = (pxPerFt * 0.65).clamp(1.8, 5.2);
    for (final sid in el.seatIds) {
      final pos = seatCenters[sid];
      if (pos == null) continue;
      _drawSeatMarker(
        canvas,
        pos,
        chairRadius,
        seats[sid],
        isSelectedSeat: sid == selectedSeatId,
        showGuestName: false,
      );
    }

    if (showLabels && pxPerFt >= 1.9) {
      final isVert = pxRect.height > pxRect.width;
      final compactLabel = el.rowNumber != null ? 'R${el.rowNumber}' : el.label;
      if (isVert) {
        if (pxRect.top - venueRectPx.top >= 10) {
          _drawCenteredText(
            canvas,
            compactLabel,
            Offset(pxRect.center.dx, pxRect.top - 5),
            const TextStyle(
              fontSize: 5.0,
              fontWeight: FontWeight.w700,
              color: BnzColors.textSecondary,
            ),
          );
        } else if (venueRectPx.bottom - pxRect.bottom >= 10) {
          _drawCenteredText(
            canvas,
            compactLabel,
            Offset(pxRect.center.dx, pxRect.bottom + 5),
            const TextStyle(
              fontSize: 5.0,
              fontWeight: FontWeight.w700,
              color: BnzColors.textSecondary,
            ),
          );
        }
      } else if (pxRect.left - venueRectPx.left >= 22) {
        _drawCenteredText(
          canvas,
          compactLabel,
          Offset(pxRect.left - 11, pxRect.center.dy),
          const TextStyle(
            fontSize: 6.0,
            fontWeight: FontWeight.w700,
            color: BnzColors.textSecondary,
          ),
        );
      } else if (pxRect.top - venueRectPx.top >= 10) {
        _drawCenteredText(
          canvas,
          compactLabel,
          Offset(pxRect.center.dx, pxRect.top - 5),
          const TextStyle(
            fontSize: 5.5,
            fontWeight: FontWeight.w700,
            color: BnzColors.textSecondary,
          ),
        );
      }
    }
  }

  void _drawSeatMarker(
    Canvas canvas,
    Offset center,
    double radius,
    SeatPositionModel? seat, {
    required bool isSelectedSeat,
    required bool showGuestName,
  }) {
    final sid = seat?.seatId ?? '';
    final status = seat?.status ?? SeatStatus.available;
    final isVacantPreview =
        sid.isNotEmpty && vacantPreviewSeatIds.contains(sid);
    final isGreenHighlight =
        sid.isNotEmpty && greenHighlightSeatIds.contains(sid);
    final isMultiSelected =
        sid.isNotEmpty && multiSelectedSeatIds.contains(sid);

    final Color fill;
    if (isVacantPreview) {
      fill = const Color(0xFFE8E3EC); // Visually vacant preview during swap
    } else if (isGreenHighlight) {
      fill = BnzColors.successGreen; // Eligible target / vacant green highlight
    } else {
      fill = switch (status) {
        SeatStatus.available => const Color(0xFFB5AEB6), // Grey - Available
        SeatStatus.allocated => BnzColors.successGreen, // Green - Allocated
        SeatStatus.reserved => BnzColors.primaryMagenta, // Purple - Reserved
        SeatStatus.blocked => BnzColors.errorCrimson, // Red - Blocked
      };
    }

    canvas.drawCircle(center, radius, Paint()..color = fill);
    if (isSelectedSeat || isMultiSelected || isVacantPreview) {
      canvas.drawCircle(
        center,
        radius + 2.0,
        Paint()
          ..color = isVacantPreview ? BnzColors.deepPlum : BnzColors.inkPrimary
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.8,
      );
    }

    if (showGuestName &&
        seat != null &&
        seat.isAllocated &&
        seat.allocatedGuestName != null &&
        radius >= 3.0) {
      final first = seat.allocatedGuestName!.split(' ').first;
      _drawCenteredText(
        canvas,
        first.length > 7 ? '${first.substring(0, 6)}.' : first,
        Offset(center.dx, center.dy + radius + 5),
        const TextStyle(
          fontSize: 5.5,
          fontWeight: FontWeight.w700,
          color: BnzColors.inkPrimary,
        ),
      );
    }
  }

  void _drawDimensionPill(Canvas canvas, String text, Offset center) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: const TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: BnzColors.deepPlum,
          height: 1.1,
        ),
      ),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    final pillRect = Rect.fromCenter(
      center: center,
      width: tp.width + 16,
      height: tp.height + 8,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(pillRect, const Radius.circular(10)),
      Paint()..color = const Color(0xFFF7ECF3),
    );
    tp.paint(canvas, Offset(center.dx - tp.width / 2, center.dy - tp.height / 2));
  }

  void _drawDimensions(Canvas canvas) {
    final isCleanLayout = cleanStyle ||
        mode == VenueCanvasMode.emptyPreview ||
        mode == VenueCanvasMode.infrastructureBase;
    final dimPaint = Paint()
      ..color = const Color(0xFFD0B6C9)
      ..strokeWidth = 0.9;
    final unitStr = VenueUnitConverter.shortLabel(venue.unit);
    final wNum = VenueUnitConverter.formatFromFeet(venueWidthFt, venue.unit);
    final lNum = VenueUnitConverter.formatFromFeet(venueLengthFt, venue.unit);
    final hNum = VenueUnitConverter.formatFromFeet(venue.heightFt, venue.unit);

    // Top horizontal width line
    final reserveDoorGap =
        isCleanLayout && mode != VenueCanvasMode.emptyPreview;
    final topY =
        venueRectPx.top - (reserveDoorGap ? 21 : (isCleanLayout ? 11 : 12));
    canvas.drawLine(
      Offset(venueRectPx.left, topY),
      Offset(venueRectPx.right, topY),
      dimPaint,
    );
    canvas.drawLine(
      Offset(venueRectPx.left, topY - 4),
      Offset(venueRectPx.left, topY + 4),
      dimPaint,
    );
    canvas.drawLine(
      Offset(venueRectPx.right, topY - 4),
      Offset(venueRectPx.right, topY + 4),
      dimPaint,
    );
    if (isCleanLayout) {
      _drawDimensionPill(
        canvas,
        '$topDimPrefix: $wNum $unitStr',
        Offset(venueRectPx.center.dx, topY - 14),
      );
    } else {
      _drawCenteredText(
        canvas,
        'Width: $wNum $unitStr',
        Offset(venueRectPx.center.dx, topY - 9),
        const TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w700,
          color: BnzColors.deepPlum,
        ),
      );
    }

    // Right vertical length line
    final rightX =
        venueRectPx.right + (reserveDoorGap ? 21 : (isCleanLayout ? 11 : 12));
    canvas.drawLine(
      Offset(rightX, venueRectPx.top),
      Offset(rightX, venueRectPx.bottom),
      dimPaint,
    );
    canvas.drawLine(
      Offset(rightX - 4, venueRectPx.top),
      Offset(rightX + 4, venueRectPx.top),
      dimPaint,
    );
    canvas.drawLine(
      Offset(rightX - 4, venueRectPx.bottom),
      Offset(rightX + 4, venueRectPx.bottom),
      dimPaint,
    );
    canvas.save();
    canvas.translate(rightX + (isCleanLayout ? 17 : 16), venueRectPx.center.dy);
    canvas.rotate(math.pi / 2);
    if (isCleanLayout) {
      _drawDimensionPill(canvas, '$rightDimPrefix: $lNum $unitStr', Offset.zero);
    } else {
      _drawCenteredText(
        canvas,
        'Length: $lNum $unitStr',
        Offset.zero,
        const TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w700,
          color: BnzColors.deepPlum,
        ),
      );
    }
    canvas.restore();

    // Bottom ceiling height caption (omitted on clean layout views)
    if (!isCleanLayout) {
      _drawCenteredText(
        canvas,
        'Ceiling Height: $hNum $unitStr',
        Offset(venueRectPx.center.dx, venueRectPx.bottom + 14),
        const TextStyle(
          fontSize: 9,
          fontWeight: FontWeight.w600,
          color: BnzColors.textSecondary,
        ),
      );
    }
  }

  Rect _ftRectToPx(VenueRectFt r) => Rect.fromLTWH(
        venueRectPx.left + r.left * pxPerFtX,
        venueRectPx.top + r.top * pxPerFtY,
        r.width * pxPerFtX,
        r.height * pxPerFtY,
      );

  /// Draws an architectural floor-plan door opening on the venue perimeter wall:
  /// cleanly breaks the plum wall line, renders a dashed straight door leaf
  /// and a solid quarter-circle swing arc meeting its tip.
  void _drawArchitecturalDoor(
    Canvas canvas,
    VenueInfrastructureItem door, {
    required bool selected,
  }) {
    final wall = door.doorWall(venueWidthFt, venueLengthFt);
    final flipped = door.doorFlipped;
    final gapPaint = Paint()
      ..color = const Color(0xFFFCFBFD)
      ..strokeWidth = 4.2
      ..strokeCap = StrokeCap.butt;
    final lineColor =
        selected ? BnzColors.primaryMagenta : const Color(0xFF2D292C);
    final arcPaint = Paint()
      ..color = lineColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = selected ? 2.0 : 1.7
      ..strokeCap = StrokeCap.round;
    final dashPaint = Paint()
      ..color = lineColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = selected ? 1.9 : 1.6
      ..strokeCap = StrokeCap.round;

    void drawDashedLine(Offset a, Offset b) {
      const dash = 3.5;
      const gap = 3.0;
      final total = (b - a).distance;
      if (total <= 0) return;
      final dir = (b - a) / total;
      var d = 0.0;
      while (d < total) {
        final end = math.min(d + dash, total);
        canvas.drawLine(a + dir * d, a + dir * end, dashPaint);
        d += dash + gap;
      }
    }

    void drawArcWithSelection(Rect arcRect, double startAngle, double sweepAngle) {
      if (selected) {
        canvas.drawArc(
          arcRect,
          startAngle,
          sweepAngle,
          true,
          Paint()..color = BnzColors.primaryMagenta.withValues(alpha: 0.12),
        );
      }
      canvas.drawArc(arcRect, startAngle, sweepAngle, false, arcPaint);
    }

    final minVenueSide = math.min(venueRectPx.width, venueRectPx.height);
    final minDoorPx = (minVenueSide * 0.08).clamp(8.0, 16.0);
    final maxSwingPx = (minVenueSide * 0.11).clamp(8.0, 18.0);

    if (wall == 'bottom' || wall == 'top') {
      final rawLeft = venueRectPx.left + door.xFt * pxPerFtX;
      final rawW =
          (door.widthFt * pxPerFtX).clamp(minDoorPx, venueRectPx.width * 0.45);
      final leftX = rawLeft.clamp(
          venueRectPx.left + 8.0, venueRectPx.right - rawW - 8.0);
      final rightX = leftX + rawW;
      final wallY = wall == 'bottom' ? venueRectPx.bottom : venueRectPx.top;
      final swingD = math.min(rawW, maxSwingPx);
      final hingeX = flipped ? leftX : rightX;

      // Break the plum perimeter wall cleanly across the doorway
      canvas.drawLine(Offset(leftX, wallY), Offset(rightX, wallY), gapPaint);

      final arcRect = Rect.fromCenter(
        center: Offset(hingeX, wallY),
        width: rawW * 2,
        height: swingD * 2,
      );
      if (wall == 'bottom') {
        drawDashedLine(Offset(hingeX, wallY), Offset(hingeX, wallY + swingD));
        drawArcWithSelection(arcRect, flipped ? 0.0 : math.pi / 2, math.pi / 2);
      } else {
        drawDashedLine(Offset(hingeX, wallY), Offset(hingeX, wallY - swingD));
        drawArcWithSelection(arcRect, flipped ? -math.pi / 2 : math.pi, math.pi / 2);
      }
    } else {
      final rawTop = venueRectPx.top + door.yFt * pxPerFtY;
      final rawH =
          (door.widthFt * pxPerFtY).clamp(minDoorPx, venueRectPx.height * 0.45);
      final topY = rawTop.clamp(
          venueRectPx.top + 8.0, venueRectPx.bottom - rawH - 8.0);
      final bottomY = topY + rawH;
      final wallX = wall == 'left' ? venueRectPx.left : venueRectPx.right;
      final swingD = math.min(rawH, maxSwingPx);
      final hingeY = flipped ? topY : bottomY;

      // Break the plum perimeter wall cleanly across the doorway
      canvas.drawLine(Offset(wallX, topY), Offset(wallX, bottomY), gapPaint);

      final arcRect = Rect.fromCenter(
        center: Offset(wallX, hingeY),
        width: swingD * 2,
        height: rawH * 2,
      );
      if (wall == 'left') {
        drawDashedLine(Offset(wallX, hingeY), Offset(wallX - swingD, hingeY));
        drawArcWithSelection(arcRect, flipped ? math.pi / 2 : math.pi, math.pi / 2);
      } else {
        drawDashedLine(Offset(wallX, hingeY), Offset(wallX + swingD, hingeY));
        drawArcWithSelection(arcRect, flipped ? 0.0 : -math.pi / 2, math.pi / 2);
      }
    }
  }

  void _drawDashedRect(Canvas canvas, Rect rect, Paint paint) {
    const dash = 4.0;
    const gap = 3.0;
    void drawSeg(Offset a, Offset b) {
      final total = (b - a).distance;
      if (total <= 0) return;
      final dir = (b - a) / total;
      var d = 0.0;
      while (d < total) {
        final end = math.min(d + dash, total);
        canvas.drawLine(a + dir * d, a + dir * end, paint);
        d += dash + gap;
      }
    }

    drawSeg(rect.topLeft, rect.topRight);
    drawSeg(rect.topRight, rect.bottomRight);
    drawSeg(rect.bottomRight, rect.bottomLeft);
    drawSeg(rect.bottomLeft, rect.topLeft);
  }

  void _drawCenteredText(
    Canvas canvas,
    String text,
    Offset center,
    TextStyle style,
  ) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    tp.paint(canvas, Offset(center.dx - tp.width / 2, center.dy - tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _VenueCanvasCustomPainter oldDelegate) => true;
}

/// Miniature cabaret round-table diagram used on Screen 05 (Seating Configuration)
/// showing exact 4, 6, or 8 chairs with the stage-facing top side open.
class CabaretTableDiagram extends StatelessWidget {
  const CabaretTableDiagram({
    super.key,
    required this.chairCount,
    this.size = 44,
  });

  final int chairCount;
  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _CabaretMiniPainter(chairCount),
    );
  }
}

class _CabaretMiniPainter extends CustomPainter {
  const _CabaretMiniPainter(this.chairCount);
  final int chairCount;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final tableR = size.width * 0.27;
    final orbitR = size.width * 0.43;
    final chairR = size.width * 0.068;

    canvas.drawCircle(
      center,
      tableR,
      Paint()..color = const Color(0xFFFDF3F8),
    );
    canvas.drawCircle(
      center,
      tableR,
      Paint()
        ..color = const Color(0xFF8B145B)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.35,
    );

    // Leave top (-pi/2) open facing the stage
    const openHalf = 52.0 * math.pi / 180.0;
    const startAngle = -math.pi / 2 + openHalf;
    const sweep = 2 * math.pi - 2 * openHalf;
    final chairPaint = Paint()..color = const Color(0xFF9A0D70);

    for (var i = 0; i < chairCount; i++) {
      final frac = chairCount > 1 ? i / (chairCount - 1) : 0.5;
      final angle = startAngle + frac * sweep;
      canvas.drawCircle(
        Offset(
          center.dx + orbitR * math.cos(angle),
          center.dy + orbitR * math.sin(angle),
        ),
        chairR,
        chairPaint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _CabaretMiniPainter oldDelegate) =>
      oldDelegate.chairCount != chairCount;
}
