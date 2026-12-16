import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../data/models/bnz_models.dart';

/// 2D Venue Floorplan Canvas reproducing Figma's Venue Planner preview grid,
/// Fixtures/Corporate/Family elements, Aisles, and Round Tables (4/6/8 chairs open towards stage).
class VenueFloorplanView extends StatelessWidget {
  const VenueFloorplanView({
    super.key,
    required this.plan,
    this.height = 200,
    this.zoom = 1.0,
  });

  final VenuePlanModel plan;
  final double height;
  final double zoom;

  String _fmtDim(double ft) {
    if (plan.unit == 'm') {
      return '${(ft * 0.3048).toStringAsFixed(2)} m';
    }
    return '${ft.toStringAsFixed(0)} ft';
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: BnzColors.surfaceBlush,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Text(
            '${_fmtDim(plan.lengthFt)} length',
            style: const TextStyle(fontSize: 10, color: BnzColors.textPlumMuted),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              RotatedBox(
                quarterTurns: 3,
                child: Text(
                  '${_fmtDim(plan.widthFt)} width',
                  style: const TextStyle(
                      fontSize: 10, color: BnzColors.textPlumMuted),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: SizedBox(
                    height: height,
                    child: Transform.scale(
                      scale: zoom,
                      child: CustomPaint(
                        painter: _VenueGridPainter(plan: plan),
                        size: Size.infinite,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _VenueGridPainter extends CustomPainter {
  _VenueGridPainter({required this.plan});

  final VenuePlanModel plan;

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = BnzColors.white;
    canvas.drawRect(Offset.zero & size, bgPaint);

    // Subtle magenta-tinted grid lines
    final gridPaint = Paint()
      ..color = BnzColors.trackTint
      ..strokeWidth = 0.7;

    const cols = 16;
    const rows = 12;
    final cellW = size.width / cols;
    final cellH = size.height / rows;

    for (var i = 0; i <= cols; i++) {
      final x = i * cellW;
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (var j = 0; j <= rows; j++) {
      final y = j * cellH;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    // Outer venue boundary
    final borderPaint = Paint()
      ..color = BnzColors.borderSoftPlum
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;
    canvas.drawRect(Offset.zero & size, borderPaint);

    // Render placed items cleanly
    var elemIdx = 0;
    for (final item in plan.items) {
      final wRatio = (item.widthFt / plan.lengthFt).clamp(0.08, 0.75);
      final hRatio = (item.depthFt / plan.widthFt).clamp(0.08, 0.55);
      final rectW = size.width * wRatio;
      final rectH = size.height * hRatio;

      Offset topLeft;
      Color fill;
      Color stroke;

      if (item.kind == 'aisle') {
        fill = const Color(0x2A476391);
        stroke = BnzColors.infoSlate;
        if (item.name == 'Centre aisle') {
          topLeft = Offset((size.width - rectW) / 2, size.height * 0.25);
        } else if (item.name == 'In front of stage') {
          topLeft = Offset((size.width - rectW) / 2, size.height * 0.2);
        } else if (item.name == 'Left pillar side') {
          topLeft = Offset(4, size.height * 0.25);
        } else if (item.name == 'Right pillar side') {
          topLeft = Offset(size.width - rectW - 4, size.height * 0.25);
        } else {
          topLeft = Offset((size.width - rectW) / 2, size.height - rectH - 4);
        }
      } else if (item.kind == 'seating') {
        fill = const Color(0x28781A61);
        stroke = BnzColors.deepPlum;
        topLeft = Offset(
          item.positionIndex == 0
              ? (size.width - rectW) / 2
              : (size.width - rectW) * 0.75,
          size.height * 0.44,
        );
      } else {
        fill = const Color(0x269A0D70);
        stroke = BnzColors.primaryMagenta;
        if (item.name == 'Stage' || item.name == 'Mandap') {
          final xPos = item.positionIndex == 0
              ? (size.width - rectW) / 2
              : 10.0;
          topLeft = Offset(xPos, 6);
        } else if (item.name == 'Gate' || item.name == 'Exit') {
          topLeft = Offset(
            item.positionIndex == 0
                ? (size.width - rectW) / 2
                : size.width - rectW - 8,
            size.height - rectH - 4,
          );
        } else {
          final col = elemIdx % 3;
          final row = elemIdx ~/ 3;
          topLeft = Offset(
            8 + col * (size.width * 0.3),
            24 + row * (size.height * 0.22),
          );
          elemIdx++;
        }
      }

      final rect = Rect.fromLTWH(
        topLeft.dx.clamp(2, math.max(2, size.width - rectW - 2)),
        topLeft.dy.clamp(2, math.max(2, size.height - rectH - 2)),
        rectW,
        rectH,
      );

      canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(4)),
        Paint()..color = fill,
      );
      canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(4)),
        Paint()
          ..color = stroke
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1,
      );

      // Special Round Table symbols (4/6/8 chairs open towards stage — Figma 2477:10/16/24)
      if (item.kind == 'seating' && item.name == 'Round Tables') {
        _drawRoundTables(canvas, rect, item.chairsPerTable);
      }

      final tp = TextPainter(
        text: TextSpan(
          text: item.name,
          style: TextStyle(
            fontSize: 8.5,
            fontWeight: FontWeight.w600,
            color: stroke,
          ),
        ),
        textDirection: TextDirection.ltr,
        maxLines: 1,
      )..layout(maxWidth: rect.width - 4);
      tp.paint(
        canvas,
        Offset(
          rect.center.dx - tp.width / 2,
          rect.top + 3,
        ),
      );
    }
  }

  void _drawRoundTables(Canvas canvas, Rect zone, int chairs) {
    final tablePaint = Paint()
      ..color = BnzColors.deepPlum
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final chairPaint = Paint()..color = BnzColors.primaryMagenta;

    const cols = 4;
    const rows = 2;
    final stepX = zone.width / (cols + 1);
    final stepY = (zone.height - 12) / (rows + 1);
    final radius = math.min(stepX, stepY) * 0.28;

    for (var r = 1; r <= rows; r++) {
      for (var c = 1; c <= cols; c++) {
        final center = Offset(zone.left + c * stepX, zone.top + 12 + r * stepY);
        canvas.drawCircle(center, radius, tablePaint);
        // Distribute chairs on arc leaving stage-facing top (-pi/2) open
        const startAngle = -math.pi * 0.15;
        const sweep = math.pi * 1.3;
        for (var k = 0; k < chairs; k++) {
          final frac = chairs > 1 ? k / (chairs - 1) : 0.5;
          final angle = startAngle + frac * sweep;
          final chairPos = Offset(
            center.dx + (radius + 3) * math.cos(angle),
            center.dy + (radius + 3) * math.sin(angle),
          );
          canvas.drawCircle(chairPos, 1.4, chairPaint);
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant _VenueGridPainter oldDelegate) => true;
}
