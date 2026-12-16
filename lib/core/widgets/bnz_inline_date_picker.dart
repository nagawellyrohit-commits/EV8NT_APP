import 'dart:math' as math;
import 'dart:ui' show PointerDeviceKind;
import 'package:flutter/material.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

enum _DateFieldSlot { day, month, year }

/// Enables smooth vertical touch AND mouse-drag scrolling inside compact scrollers.
class _InlineScrollerBehavior extends MaterialScrollBehavior {
  const _InlineScrollerBehavior();

  @override
  Set<PointerDeviceKind> get dragDevices => {
        PointerDeviceKind.touch,
        PointerDeviceKind.mouse,
        PointerDeviceKind.trackpad,
        PointerDeviceKind.stylus,
      };
}

/// Reusable compact inline date selection component (Day | Month | Year).
///
/// - Uses existing BNZ ONE surfaces, borders, magenta accents, and typography.
/// - Opens a compact inline vertical scroller directly beneath the tapped field.
/// - Auto-adjusts days for month length & leap years, enforces [firstDate]/[lastDate]
///   bounds, prevents invalid dates, and emits strictly `DD/MM/YYYY`.
/// - Automatically closes on selection (no OK/Confirm button, no search bar,
///   no full-screen calendar popup, no formatted date line below).
class BnzInlineDatePicker extends StatefulWidget {
  const BnzInlineDatePicker({
    super.key,
    this.label = '',
    this.value,
    required this.onChanged,
    this.firstDate,
    this.lastDate,
    this.historical = false,
    this.enabled = true,
  });

  final String label;
  final String? value;
  final ValueChanged<String> onChanged;
  final DateTime? firstDate;
  final DateTime? lastDate;
  final bool historical;
  final bool enabled;

  static const List<String> shortMonths = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  static bool isLeapYear(int year) {
    if (year % 400 == 0) return true;
    if (year % 100 == 0) return false;
    return year % 4 == 0;
  }

  static int daysInMonth(int year, int month) {
    const base = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (month < 1 || month > 12) return 31;
    if (month == 2 && isLeapYear(year)) return 29;
    return base[month - 1];
  }

  static String formatDdMmYyyy(DateTime date) {
    final dd = date.day.toString().padLeft(2, '0');
    final mm = date.month.toString().padLeft(2, '0');
    final yyyy = date.year.toString().padLeft(4, '0');
    return '$dd/$mm/$yyyy';
  }

  /// Parses `DD/MM/YYYY`, `DD/MM/YYYY, hh:mm AM/PM`, or legacy `16 Jan 2027, 12:00`.
  static DateTime? parseDate(String? raw) {
    if (raw == null) return null;
    final datePart = raw.split(',').first.trim();
    if (datePart.isEmpty) return null;

    // Primary: DD/MM/YYYY
    final slashParts = datePart.split('/');
    if (slashParts.length == 3) {
      final d = int.tryParse(slashParts[0].trim());
      final m = int.tryParse(slashParts[1].trim());
      final y = int.tryParse(slashParts[2].trim());
      if (d != null && m != null && y != null && m >= 1 && m <= 12) {
        final maxD = daysInMonth(y, m);
        if (d >= 1 && d <= maxD) return DateTime(y, m, d);
      }
    }

    // Legacy fallback: "16 Jan 2027"
    final spaceParts = datePart.split(RegExp(r'\s+'));
    if (spaceParts.length == 3) {
      final d = int.tryParse(spaceParts[0]);
      final mIdx = shortMonths.indexWhere(
        (m) => m.toLowerCase() == spaceParts[1].toLowerCase(),
      );
      final y = int.tryParse(spaceParts[2]);
      if (d != null && mIdx != -1 && y != null) {
        final m = mIdx + 1;
        final maxD = daysInMonth(y, m);
        if (d >= 1 && d <= maxD) return DateTime(y, m, d);
      }
    }
    return null;
  }

  static DateTime clampDate(DateTime date, DateTime minDate, DateTime maxDate) {
    final minOnly = DateTime(minDate.year, minDate.month, minDate.day);
    final maxOnly = DateTime(maxDate.year, maxDate.month, maxDate.day);
    final cur = DateTime(date.year, date.month, date.day);
    if (cur.isBefore(minOnly)) return minOnly;
    if (cur.isAfter(maxOnly)) return maxOnly;
    return cur;
  }

  @override
  State<BnzInlineDatePicker> createState() => _BnzInlineDatePickerState();
}

class _BnzInlineDatePickerState extends State<BnzInlineDatePicker> {
  static const double _fieldHeight = 38;
  static const double _itemHeight = 34;
  static const double _scrollerMaxHeight = 156;

  int? _day;
  int? _month;
  int? _year;
  _DateFieldSlot? _openSlot;
  ScrollController? _scrollCtrl;

  DateTime get _minDate {
    final raw = widget.firstDate ??
        (widget.historical ? DateTime(1940, 1, 1) : DateTime(2024, 1, 1));
    return DateTime(raw.year, raw.month, raw.day);
  }

  DateTime get _maxDate {
    final now = DateTime.now();
    final raw = widget.lastDate ??
        (widget.historical
            ? DateTime(now.year, now.month, now.day)
            : DateTime(2050, 12, 31));
    final normalized = DateTime(raw.year, raw.month, raw.day);
    return normalized.isBefore(_minDate) ? _minDate : normalized;
  }

  @override
  void initState() {
    super.initState();
    _syncFromValue(widget.value);
  }

  @override
  void didUpdateWidget(covariant BnzInlineDatePicker oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      _syncFromValue(widget.value);
    }
    if (oldWidget.firstDate != widget.firstDate ||
        oldWidget.lastDate != widget.lastDate ||
        oldWidget.historical != widget.historical) {
      final before = (_day, _month, _year);
      _clampPartsToBounds(emitIfChanged: false);
      final after = (_day, _month, _year);
      if (before != after && _day != null && _month != null && _year != null) {
        final formatted = BnzInlineDatePicker.formatDdMmYyyy(
          DateTime(_year!, _month!, _day!),
        );
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) widget.onChanged(formatted);
        });
      }
    }
  }

  @override
  void dispose() {
    _scrollCtrl?.dispose();
    super.dispose();
  }

  void _syncFromValue(String? raw) {
    final parsed = BnzInlineDatePicker.parseDate(raw);
    if (parsed != null) {
      _day = parsed.day;
      _month = parsed.month;
      _year = parsed.year;
    } else if (raw == null || raw.trim().isEmpty) {
      _day = null;
      _month = null;
      _year = null;
    }
  }

  int get _effectiveYearForCalc {
    if (_year != null) return _year!;
    final fallback = widget.historical ? 1990 : 2027;
    return fallback.clamp(_minDate.year, _maxDate.year);
  }

  List<int> get _availableYears => [
        for (int y = _minDate.year; y <= _maxDate.year; y++) y,
      ];

  List<int> get _availableMonths {
    final y = _year;
    int minM = 1;
    int maxM = 12;
    if (y != null) {
      if (y == _minDate.year) minM = _minDate.month;
      if (y == _maxDate.year) maxM = _maxDate.month;
    } else if (_minDate.year == _maxDate.year) {
      minM = _minDate.month;
      maxM = _maxDate.month;
    }
    return [for (int m = minM; m <= maxM; m++) m];
  }

  List<int> get _availableDays {
    final y = _effectiveYearForCalc;
    final m = _month ?? 1;
    int minD = 1;
    int maxD = BnzInlineDatePicker.daysInMonth(y, m);
    if (_year != null && _month != null) {
      if (_year == _minDate.year && _month == _minDate.month) {
        minD = math.max(minD, _minDate.day);
      }
      if (_year == _maxDate.year && _month == _maxDate.month) {
        maxD = math.min(maxD, _maxDate.day);
      }
    }
    if (maxD < minD) maxD = minD;
    return [for (int d = minD; d <= maxD; d++) d];
  }

  void _clampPartsToBounds({required bool emitIfChanged}) {
    final prevD = _day;
    final prevM = _month;
    final prevY = _year;

    if (_year != null) {
      _year = _year!.clamp(_minDate.year, _maxDate.year);
    }
    if (_month != null) {
      final months = _availableMonths;
      if (!months.contains(_month)) {
        _month = _month! < months.first ? months.first : months.last;
      }
    }
    if (_day != null) {
      final days = _availableDays;
      if (!days.contains(_day)) {
        _day = _day! < days.first ? days.first : days.last;
      }
    }

    if (emitIfChanged &&
        _day != null &&
        _month != null &&
        _year != null &&
        (_day != prevD || _month != prevM || _year != prevY)) {
      final validated = BnzInlineDatePicker.clampDate(
        DateTime(_year!, _month!, _day!),
        _minDate,
        _maxDate,
      );
      _day = validated.day;
      _month = validated.month;
      _year = validated.year;
      widget.onChanged(BnzInlineDatePicker.formatDdMmYyyy(validated));
    }
  }

  void _toggleSlot(_DateFieldSlot slot) {
    if (!widget.enabled) return;
    if (_openSlot == slot) {
      setState(() => _openSlot = null);
      return;
    }

    final initialIndex = _initialScrollIndexFor(slot);
    _scrollCtrl?.dispose();
    final targetOffset = math.max(0.0, (initialIndex - 1.5) * _itemHeight);
    _scrollCtrl = ScrollController(initialScrollOffset: targetOffset);

    setState(() => _openSlot = slot);
  }

  int _initialScrollIndexFor(_DateFieldSlot slot) {
    switch (slot) {
      case _DateFieldSlot.day:
        final days = _availableDays;
        if (_day != null) {
          final idx = days.indexOf(_day!);
          if (idx >= 0) return idx;
        }
        return 0;
      case _DateFieldSlot.month:
        final months = _availableMonths;
        if (_month != null) {
          final idx = months.indexOf(_month!);
          if (idx >= 0) return idx;
        }
        return 0;
      case _DateFieldSlot.year:
        final years = _availableYears;
        final target = _year ?? _effectiveYearForCalc;
        final idx = years.indexOf(target);
        return idx >= 0 ? idx : 0;
    }
  }

  void _selectDay(int day) {
    setState(() {
      _day = day;
      _openSlot = null;
      _finalizeAndEmit();
    });
  }

  void _selectMonth(int month) {
    setState(() {
      _month = month;
      _openSlot = null;
      _clampPartsToBounds(emitIfChanged: false);
      _finalizeAndEmit();
    });
  }

  void _selectYear(int year) {
    setState(() {
      _year = year;
      _openSlot = null;
      _clampPartsToBounds(emitIfChanged: false);
      _finalizeAndEmit();
    });
  }

  void _finalizeAndEmit() {
    if (_day == null || _month == null || _year == null) return;
    final maxD = BnzInlineDatePicker.daysInMonth(_year!, _month!);
    if (_day! > maxD) _day = maxD;
    final clamped = BnzInlineDatePicker.clampDate(
      DateTime(_year!, _month!, _day!),
      _minDate,
      _maxDate,
    );
    _day = clamped.day;
    _month = clamped.month;
    _year = clamped.year;
    widget.onChanged(BnzInlineDatePicker.formatDdMmYyyy(clamped));
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label.isNotEmpty) ...[
          Text(widget.label, style: BnzTypography.fieldLabel()),
          const SizedBox(height: 6),
        ],
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 10,
              child: _buildTriggerField(
                slot: _DateFieldSlot.day,
                subLabel: 'Day',
                displayText:
                    _day != null ? _day!.toString().padLeft(2, '0') : 'DD',
                hasValue: _day != null,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 11,
              child: _buildTriggerField(
                slot: _DateFieldSlot.month,
                subLabel: 'Month',
                displayText: _month != null
                    ? BnzInlineDatePicker.shortMonths[_month! - 1]
                    : 'Mon',
                hasValue: _month != null,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 12,
              child: _buildTriggerField(
                slot: _DateFieldSlot.year,
                subLabel: 'Year',
                displayText: _year != null ? '$_year' : 'YYYY',
                hasValue: _year != null,
              ),
            ),
          ],
        ),
        if (_openSlot != null) ...[
          const SizedBox(height: 5),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                flex: 10,
                child: _openSlot == _DateFieldSlot.day
                    ? _buildScrollerPanel(
                        items: _availableDays
                            .map((d) => (d, d.toString().padLeft(2, '0')))
                            .toList(),
                        selectedValue: _day,
                        onPick: _selectDay,
                      )
                    : const SizedBox.shrink(),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 11,
                child: _openSlot == _DateFieldSlot.month
                    ? _buildScrollerPanel(
                        items: _availableMonths
                            .map((m) =>
                                (m, BnzInlineDatePicker.shortMonths[m - 1]))
                            .toList(),
                        selectedValue: _month,
                        onPick: _selectMonth,
                      )
                    : const SizedBox.shrink(),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 12,
                child: _openSlot == _DateFieldSlot.year
                    ? _buildScrollerPanel(
                        items: _availableYears.map((y) => (y, '$y')).toList(),
                        selectedValue: _year,
                        onPick: _selectYear,
                      )
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _buildTriggerField({
    required _DateFieldSlot slot,
    required String subLabel,
    required String displayText,
    required bool hasValue,
  }) {
    final isOpen = _openSlot == slot;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 2, bottom: 4),
          child: Text(
            subLabel,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: BnzTypography.caption(
              color:
                  isOpen ? BnzColors.primaryMagenta : BnzColors.textSecondary,
            ).copyWith(fontSize: 11, fontWeight: FontWeight.w500),
          ),
        ),
        Material(
          color: Colors.transparent,
          child: InkWell(
            key: ValueKey('bnz_date_${slot.name}'),
            onTap: widget.enabled ? () => _toggleSlot(slot) : null,
            borderRadius: BorderRadius.circular(10),
            child: Container(
              height: _fieldHeight,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: isOpen ? BnzColors.white : BnzColors.surfaceInput,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: isOpen
                      ? BnzColors.primaryMagenta
                      : BnzColors.borderDefault,
                  width: isOpen ? 1.2 : 1,
                ),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      displayText,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BnzTypography.body(
                        color: hasValue
                            ? BnzColors.inkPrimary
                            : BnzColors.textPlaceholder,
                      ).copyWith(
                        fontSize: 13,
                        fontWeight:
                            hasValue ? FontWeight.w500 : FontWeight.w400,
                      ),
                    ),
                  ),
                  Icon(
                    isOpen
                        ? Icons.keyboard_arrow_up_rounded
                        : Icons.keyboard_arrow_down_rounded,
                    size: 18,
                    color: isOpen
                        ? BnzColors.primaryMagenta
                        : BnzColors.textSecondary,
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildScrollerPanel({
    required List<(int, String)> items,
    required int? selectedValue,
    required ValueChanged<int> onPick,
  }) {
    final height = math.min(_scrollerMaxHeight, items.length * _itemHeight + 8);
    return Container(
      key: ValueKey('bnz_date_scroller_${_openSlot!.name}'),
      height: height,
      decoration: BoxDecoration(
        color: BnzColors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: BnzColors.borderDefault, width: 1),
        boxShadow: BnzColors.subtleShadow,
      ),
      clipBehavior: Clip.antiAlias,
      child: ScrollConfiguration(
        behavior: const _InlineScrollerBehavior(),
        child: Scrollbar(
          controller: _scrollCtrl,
          thumbVisibility: items.length > 5,
          thickness: 3,
          radius: const Radius.circular(4),
          child: ListView.builder(
            controller: _scrollCtrl,
            padding: const EdgeInsets.symmetric(vertical: 4),
            physics: const BouncingScrollPhysics(
              parent: AlwaysScrollableScrollPhysics(),
            ),
            itemCount: items.length,
            itemExtent: _itemHeight,
            itemBuilder: (_, idx) {
              final (val, label) = items[idx];
              final isSelected = val == selectedValue;
              return Material(
                color: isSelected ? BnzColors.surfaceBlush : Colors.transparent,
                child: InkWell(
                  onTap: () => onPick(val),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: BnzTypography.body(
                          color: isSelected
                              ? BnzColors.primaryMagenta
                              : BnzColors.inkPrimary,
                        ).copyWith(
                          fontSize: 13,
                          fontWeight:
                              isSelected ? FontWeight.w700 : FontWeight.w400,
                        ),
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
