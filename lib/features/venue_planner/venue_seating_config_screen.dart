import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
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

/// Screen 05 — Seating Configuration.
/// Allows Sofa (2/3-seater), Corporate Cabaret Round Tables (4/6/8-seater with
/// chair diagrams & tables per row), and Theatre Seating to coexist with live
/// capacity calculation against the actual Event Guest Management guest count.
class VenueSeatingConfigScreen extends StatefulWidget {
  const VenueSeatingConfigScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenueSeatingConfigScreen> createState() =>
      _VenueSeatingConfigScreenState();
}

class _VenueSeatingConfigScreenState extends State<VenueSeatingConfigScreen> {
  bool _init = false;
  late SeatingConfigModel _cfg;

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    _cfg = _venue(context).seatingConfig.copy();
    _init = true;
  }

  void _generateLayout() {
    if (_cfg.totalCapacity <= 0) {
      showBnzToast(
        context,
        'Configure at least one seating style with quantity > 0.',
        isError: true,
      );
      return;
    }
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    venue.seatingConfig = _cfg.copy();
    venue.generateLayoutFromConfig(preserveAllocations: true);
    store.saveVenueRecord(venue);
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueLayoutBuilder,
      arguments: venue.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);
    final ev = store.eventByIdOrFirst(venue.eventId);
    final totalGuests = store.guestsForEvent(ev).length;
    final totalCap = _cfg.totalCapacity;
    final surplus = totalCap > totalGuests ? totalCap - totalGuests : 0;
    final shortage = totalGuests > totalCap ? totalGuests - totalCap : 0;

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFAF8FA),
      child: Scaffold(
        backgroundColor: const Color(0xFFFAF8FA),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Seating Configuration',
              onBack: () {
                venue.seatingConfig = _cfg.copy();
                store.saveVenueRecord(venue);
                Navigator.of(context).pushReplacementNamed(
                  AppRoutes.venueLayoutBase,
                  arguments: venue.id,
                );
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Compact single-row KPI strip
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
                    const SizedBox(height: 16),

                    // A. Sofa Seating
                    _seatingSectionCard(
                      icon: const SizedBox(
                        width: 26,
                        height: 24,
                        child: CustomPaint(painter: _SofaSectionIconPainter()),
                      ),
                      title: 'Sofa Seating',
                      summary:
                          '${_cfg.sofa2Capacity + _cfg.sofa3Capacity} seats',
                      rows: [
                        _qtyRow(
                          label: '2-Seater Sofa',
                          value: _cfg.sofa2Qty,
                          onChanged: (v) => setState(() => _cfg.sofa2Qty = v),
                        ),
                        _qtyRow(
                          label: '3-Seater Sofa',
                          value: _cfg.sofa3Qty,
                          onChanged: (v) => setState(() => _cfg.sofa3Qty = v),
                        ),
                        _qtyRow(
                          label: 'Sofas per Row',
                          value: _cfg.sofasPerRow,
                          minVal: 1,
                          maxVal: 20,
                          onChanged: (v) =>
                              setState(() => _cfg.sofasPerRow = v),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // B. Round Table Seating (Cabaret)
                    _seatingSectionCard(
                      icon: const CabaretTableDiagram(chairCount: 6, size: 26),
                      title: 'Round Table Seating (Cabaret)',
                      subtitle: 'Open side faces stage.',
                      summary:
                          '${_cfg.table4Capacity + _cfg.table6Capacity + _cfg.table8Capacity} seats',
                      rows: [
                        _qtyRow(
                          label: '4-Seater Round Table',
                          value: _cfg.table4Qty,
                          leading:
                              const CabaretTableDiagram(chairCount: 4, size: 30),
                          onChanged: (v) => setState(() => _cfg.table4Qty = v),
                        ),
                        _qtyRow(
                          label: '6-Seater Round Table',
                          value: _cfg.table6Qty,
                          leading:
                              const CabaretTableDiagram(chairCount: 6, size: 30),
                          onChanged: (v) => setState(() => _cfg.table6Qty = v),
                        ),
                        _qtyRow(
                          label: '8-Seater Round Table',
                          value: _cfg.table8Qty,
                          leading:
                              const CabaretTableDiagram(chairCount: 8, size: 30),
                          onChanged: (v) => setState(() => _cfg.table8Qty = v),
                        ),
                        _qtyRow(
                          label: 'Tables per Row',
                          value: _cfg.tablesPerRow,
                          minVal: 1,
                          maxVal: 20,
                          onChanged: (v) =>
                              setState(() => _cfg.tablesPerRow = v),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // C. Theatre Seating
                    _seatingSectionCard(
                      icon: const Icon(
                        Icons.event_seat_outlined,
                        size: 24,
                        color: Color(0xFF8B145B),
                      ),
                      title: 'Theatre Seating',
                      summary: '${_cfg.theatreCapacity} chairs',
                      rows: [
                        _qtyRow(
                          label: 'Individual Chairs',
                          value: _cfg.theatreChairQty,
                          maxVal: 5000,
                          step: 10,
                          onChanged: (v) =>
                              setState(() => _cfg.theatreChairQty = v),
                        ),
                        _qtyRow(
                          label: 'Chairs per Row',
                          value: _cfg.theatreChairsPerRow,
                          minVal: 1,
                          maxVal: 60,
                          onChanged: (v) =>
                              setState(() => _cfg.theatreChairsPerRow = v),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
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

                    // Primary CTA
                    Opacity(
                      opacity: totalCap > 0 ? 1.0 : 0.45,
                      child: SizedBox(
                        width: double.infinity,
                        height: 46,
                        child: ElevatedButton(
                          onPressed: totalCap > 0 ? _generateLayout : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: BnzColors.deepPlum,
                            disabledBackgroundColor: BnzColors.deepPlum,
                            foregroundColor: BnzColors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(23),
                            ),
                          ),
                          child: Text(
                            'Generate Seating Layout',
                            style: BnzTypography.body(color: BnzColors.white)
                                .copyWith(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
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
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: BnzTypography.caption(color: const Color(0xFF5D565C))
                .copyWith(fontSize: 9.5, fontWeight: FontWeight.w500),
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

  Widget _seatingSectionCard({
    required Widget icon,
    required String title,
    String? subtitle,
    required String summary,
    required List<Widget> rows,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 15, 16, 6),
      decoration: BoxDecoration(
        color: BnzColors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0A240E1E),
            blurRadius: 16,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              icon,
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: BnzTypography.cardTitle(
                        color: BnzColors.inkPrimary,
                      ).copyWith(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: BnzTypography.caption(
                          color: const Color(0xFF7B737A),
                        ).copyWith(fontSize: 11),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFFDF0F7),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  summary,
                  style: BnzTypography.caption(
                    color: const Color(0xFF9A0D70),
                  ).copyWith(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const Divider(height: 1, thickness: 1, color: Color(0xFFF3EEF2)),
          for (var i = 0; i < rows.length; i++) ...[
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 11),
              child: rows[i],
            ),
            if (i < rows.length - 1)
              const Divider(height: 1, thickness: 1, color: Color(0xFFF6F2F5)),
          ],
        ],
      ),
    );
  }

  Widget _qtyRow({
    required String label,
    required int value,
    required ValueChanged<int> onChanged,
    Widget? leading,
    int minVal = 0,
    int maxVal = 500,
    int step = 1,
  }) {
    final canDecrement = value > minVal;
    final canIncrement = value < maxVal;

    return Row(
      children: [
        if (leading != null) ...[
          leading,
          const SizedBox(width: 12),
        ],
        Expanded(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: BnzTypography.body(color: const Color(0xFF282327)).copyWith(
              fontSize: 13.5,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
        const SizedBox(width: 10),
        _stepperButton(
          icon: Icons.remove,
          isPlus: false,
          onTap: canDecrement
              ? () => onChanged((value - step).clamp(minVal, maxVal))
              : null,
        ),
        const SizedBox(width: 6),
        SizedBox(
          width: 44,
          height: 30,
          child: TextFormField(
            key: ValueKey('${label}_$value'),
            initialValue: '$value',
            textAlign: TextAlign.center,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            style: BnzTypography.body(color: BnzColors.inkPrimary).copyWith(
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
            onChanged: (txt) {
              final parsed = int.tryParse(txt);
              if (parsed != null) {
                onChanged(parsed.clamp(minVal, maxVal));
              }
            },
            decoration: InputDecoration(
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 6),
              filled: true,
              fillColor: const Color(0xFFF6F5F7),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: BorderSide.none,
              ),
            ),
          ),
        ),
        const SizedBox(width: 6),
        _stepperButton(
          icon: Icons.add,
          isPlus: true,
          onTap: canIncrement
              ? () => onChanged((value + step).clamp(minVal, maxVal))
              : null,
        ),
      ],
    );
  }

  Widget _stepperButton({
    required IconData icon,
    required bool isPlus,
    VoidCallback? onTap,
  }) {
    final enabled = onTap != null;
    final bgColor = isPlus
        ? (enabled ? const Color(0xFFFDF0F7) : const Color(0xFFF5F4F6))
        : const Color(0xFFF5F4F6);
    final fgColor = isPlus
        ? (enabled ? const Color(0xFF9A0D70) : const Color(0xFFC2BCC0))
        : (enabled ? const Color(0xFF6B6269) : const Color(0xFFC2BCC0));

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 30,
        height: 30,
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(icon, size: 15, color: fgColor),
      ),
    );
  }
}

class _SofaSectionIconPainter extends CustomPainter {
  const _SofaSectionIconPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = Paint()
      ..color = const Color(0xFF8B145B)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final w = size.width;
    final h = size.height;

    // Backrest
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Rect.fromLTRB(w * 0.16, h * 0.16, w * 0.84, h * 0.56),
        topLeft: const Radius.circular(4),
        topRight: const Radius.circular(4),
      ),
      stroke,
    );
    // Left armrest
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(w * 0.06, h * 0.42, w * 0.22, h * 0.78),
        const Radius.circular(3),
      ),
      stroke,
    );
    // Right armrest
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(w * 0.78, h * 0.42, w * 0.94, h * 0.78),
        const Radius.circular(3),
      ),
      stroke,
    );
    // Seat base
    canvas.drawLine(
        Offset(w * 0.22, h * 0.56), Offset(w * 0.78, h * 0.56), stroke);
    canvas.drawLine(
        Offset(w * 0.22, h * 0.78), Offset(w * 0.78, h * 0.78), stroke);
    // Short legs
    canvas.drawLine(
        Offset(w * 0.16, h * 0.78), Offset(w * 0.16, h * 0.88), stroke);
    canvas.drawLine(
        Offset(w * 0.84, h * 0.78), Offset(w * 0.84, h * 0.88), stroke);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
