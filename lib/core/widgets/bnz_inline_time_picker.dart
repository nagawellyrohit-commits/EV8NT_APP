import 'dart:ui' show PointerDeviceKind;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

class _TimeScrollerBehavior extends MaterialScrollBehavior {
  const _TimeScrollerBehavior();

  @override
  Set<PointerDeviceKind> get dragDevices => {
        PointerDeviceKind.touch,
        PointerDeviceKind.mouse,
        PointerDeviceKind.trackpad,
        PointerDeviceKind.stylus,
      };
}

/// Formats numeric keyboard input into `HH:MM`, automatically inserting `:`
/// between hours and minutes while supporting smooth backspacing.
class BnzTimeInputFormatter extends TextInputFormatter {
  const BnzTimeInputFormatter();

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final digitsOnly = newValue.text.replaceAll(RegExp(r'[^0-9]'), '');
    final clamped =
        digitsOnly.length > 4 ? digitsOnly.substring(0, 4) : digitsOnly;

    final String formatted;
    if (clamped.length <= 2) {
      formatted = clamped;
    } else {
      formatted = '${clamped.substring(0, 2)}:${clamped.substring(2)}';
    }

    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

/// Reusable compact inline time selection component (`HH:MM` | `AM/PM`).
///
/// - Two horizontally aligned fields matching [BnzInlineDatePicker] height (`38px`),
///   radius (`10px`), padding, colours, borders, and typography.
/// - `HH:MM` is directly typable via the native numeric keyboard with automatic
///   colon insertion and strict `01–12` hour / `00–59` minute validation.
/// - Narrower `AM/PM` field opens a compact inline vertical scroller (no search bar,
///   highlights active value, auto-closes on selection).
/// - No clock dial, no pop-up dialog, no keyboard icon, no confirmation button,
///   and no extra labels or formatted time below the fields.
class BnzInlineTimePicker extends StatefulWidget {
  const BnzInlineTimePicker({
    super.key,
    this.label = '',
    this.value,
    required this.onChanged,
    this.enabled = true,
  });

  final String label;
  final String? value;
  final ValueChanged<String> onChanged;
  final bool enabled;

  /// Validates a complete `HH:MM` string: hours `01–12` and minutes `00–59`.
  static (int, int)? parseValidHhMm(String raw) {
    final m = RegExp(r'^(\d{2}):(\d{2})$').firstMatch(raw.trim());
    if (m == null) return null;
    final h = int.tryParse(m.group(1)!);
    final min = int.tryParse(m.group(2)!);
    if (h == null || min == null) return null;
    if (h < 1 || h > 12 || min < 0 || min > 59) return null;
    return (h, min);
  }

  /// Parses `10:00 AM`, `16/01/2027, 10:00 AM`, or legacy 24h `16 Jan 2027, 17:00`.
  static (int, int, String)? parseTime(String? raw) {
    if (raw == null) return null;
    final parts = raw.split(',');
    final timeStr = (parts.length > 1 ? parts[1] : raw).trim();
    if (timeStr.isEmpty) return null;

    // 12-hour format: "10:00 AM"
    final m12 = RegExp(r'^(\d{1,2}):(\d{2})\s*(AM|PM)$', caseSensitive: false)
        .firstMatch(timeStr);
    if (m12 != null) {
      final h = int.tryParse(m12.group(1)!);
      final min = int.tryParse(m12.group(2)!);
      final period = m12.group(3)!.toUpperCase();
      if (h != null && min != null && h >= 1 && h <= 12 && min >= 0 && min <= 59) {
        return (h, min, period);
      }
      return null;
    }

    // 24-hour legacy format: "12:00" or "17:00"
    final m24 = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(timeStr);
    if (m24 != null) {
      final h24 = int.tryParse(m24.group(1)!);
      final min = int.tryParse(m24.group(2)!);
      if (h24 != null && min != null && h24 >= 0 && h24 <= 23 && min >= 0 && min <= 59) {
        final period = h24 >= 12 ? 'PM' : 'AM';
        final h12 = h24 % 12 == 0 ? 12 : h24 % 12;
        return (h12, min, period);
      }
    }
    return null;
  }

  static String formatTime(int hour12, int minute, String period) {
    return '${hour12.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')} $period';
  }

  /// Combines parsed date + time into a [DateTime] for start/end comparisons.
  static DateTime? parseDateTime(String? raw, DateTime? parsedDate) {
    if (parsedDate == null) return null;
    final t = parseTime(raw);
    if (t == null) return DateTime(parsedDate.year, parsedDate.month, parsedDate.day);
    var h24 = t.$1 % 12;
    if (t.$3 == 'PM') h24 += 12;
    return DateTime(parsedDate.year, parsedDate.month, parsedDate.day, h24, t.$2);
  }

  @override
  State<BnzInlineTimePicker> createState() => _BnzInlineTimePickerState();
}

class _BnzInlineTimePickerState extends State<BnzInlineTimePicker> {
  static const double _fieldHeight = 38;
  static const double _itemHeight = 34;
  static const List<String> _periods = ['AM', 'PM'];

  final TextEditingController _ctrl = TextEditingController();
  final FocusNode _focusNode = FocusNode();

  String _period = 'AM';
  String? _lastValidHhMm;
  bool _isInvalid = false;
  bool _periodOpen = false;
  bool _isFocused = false;

  @override
  void initState() {
    super.initState();
    _syncFromValue(widget.value);
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void didUpdateWidget(covariant BnzInlineTimePicker oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && !_focusNode.hasFocus) {
      _syncFromValue(widget.value);
    }
  }

  @override
  void dispose() {
    _focusNode.removeListener(_onFocusChange);
    _focusNode.dispose();
    _ctrl.dispose();
    super.dispose();
  }

  void _syncFromValue(String? raw) {
    final parsed = BnzInlineTimePicker.parseTime(raw);
    if (parsed != null) {
      final hhMm =
          '${parsed.$1.toString().padLeft(2, '0')}:${parsed.$2.toString().padLeft(2, '0')}';
      _ctrl.text = hhMm;
      _lastValidHhMm = hhMm;
      _period = parsed.$3;
      _isInvalid = false;
    } else if (raw == null || raw.trim().isEmpty) {
      _ctrl.clear();
      _lastValidHhMm = null;
      _isInvalid = false;
    }
  }

  void _onFocusChange() {
    if (!mounted) return;
    setState(() {
      _isFocused = _focusNode.hasFocus;
      if (_isFocused) {
        _periodOpen = false;
      } else {
        _validateOnBlur();
      }
    });
  }

  void _validateOnBlur() {
    final text = _ctrl.text.trim();
    if (text.isEmpty) {
      _isInvalid = false;
      return;
    }
    if (RegExp(r'^\d{1,2}$').hasMatch(text)) {
      final h = int.tryParse(text);
      if (h != null && h >= 1 && h <= 12) {
        final normalized = '${h.toString().padLeft(2, '0')}:00';
        _ctrl.text = normalized;
        _lastValidHhMm = normalized;
        _isInvalid = false;
        widget.onChanged('$normalized $_period');
        return;
      }
    }
    final valid = BnzInlineTimePicker.parseValidHhMm(text);
    if (valid != null) {
      final normalized =
          '${valid.$1.toString().padLeft(2, '0')}:${valid.$2.toString().padLeft(2, '0')}';
      _ctrl.text = normalized;
      _lastValidHhMm = normalized;
      _isInvalid = false;
      widget.onChanged('$normalized $_period');
    } else {
      _isInvalid = true;
    }
  }

  void _onTextChanged(String text) {
    if (text.isEmpty) {
      setState(() => _isInvalid = false);
      return;
    }
    final digits = text.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length >= 2) {
      final hh = int.tryParse(digits.substring(0, 2)) ?? -1;
      if (hh < 1 || hh > 12) {
        setState(() => _isInvalid = true);
        return;
      }
    }
    if (digits.length == 3) {
      final mTens = int.tryParse(digits.substring(2, 3)) ?? -1;
      if (mTens > 5) {
        setState(() => _isInvalid = true);
        return;
      }
    }
    if (digits.length == 4) {
      final valid = BnzInlineTimePicker.parseValidHhMm(text);
      if (valid == null) {
        setState(() => _isInvalid = true);
        return;
      }
      final hhMm =
          '${valid.$1.toString().padLeft(2, '0')}:${valid.$2.toString().padLeft(2, '0')}';
      setState(() {
        _lastValidHhMm = hhMm;
        _isInvalid = false;
      });
      widget.onChanged('$hhMm $_period');
      return;
    }
    setState(() => _isInvalid = false);
  }

  void _togglePeriod() {
    if (!widget.enabled) return;
    _focusNode.unfocus();
    setState(() => _periodOpen = !_periodOpen);
  }

  void _selectPeriod(String p) {
    setState(() {
      _period = p;
      _periodOpen = false;
    });
    final valid = BnzInlineTimePicker.parseValidHhMm(_ctrl.text);
    final hhMm = valid != null
        ? '${valid.$1.toString().padLeft(2, '0')}:${valid.$2.toString().padLeft(2, '0')}'
        : _lastValidHhMm;
    if (hhMm != null) {
      widget.onChanged('$hhMm $_period');
    }
  }

  @override
  Widget build(BuildContext context) {
    final borderColor = _isInvalid
        ? BnzColors.errorCrimson
        : _isFocused
            ? BnzColors.primaryMagenta
            : BnzColors.borderDefault;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label.isNotEmpty) ...[
          Text(widget.label, style: BnzTypography.fieldLabel()),
          const SizedBox(height: 6),
        ],
        Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              flex: 21,
              child: Container(
                height: _fieldHeight,
                decoration: BoxDecoration(
                  color: _isFocused ? BnzColors.white : BnzColors.surfaceInput,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: borderColor,
                    width: (_isFocused || _isInvalid) ? 1.2 : 1,
                  ),
                ),
                alignment: Alignment.centerLeft,
                child: TextField(
                  key: const ValueKey('bnz_time_input'),
                  controller: _ctrl,
                  focusNode: _focusNode,
                  enabled: widget.enabled,
                  keyboardType: TextInputType.number,
                  inputFormatters: const [BnzTimeInputFormatter()],
                  onChanged: _onTextChanged,
                  style: BnzTypography.body(color: BnzColors.inkPrimary)
                      .copyWith(fontSize: 13, fontWeight: FontWeight.w500),
                  decoration: InputDecoration(
                    hintText: 'HH:MM',
                    hintStyle:
                        BnzTypography.body(color: BnzColors.textPlaceholder)
                            .copyWith(fontSize: 13),
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 9,
                    ),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 12,
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  key: const ValueKey('bnz_time_period'),
                  onTap: widget.enabled ? _togglePeriod : null,
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    height: _fieldHeight,
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    decoration: BoxDecoration(
                      color:
                          _periodOpen ? BnzColors.white : BnzColors.surfaceInput,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: _periodOpen
                            ? BnzColors.primaryMagenta
                            : BnzColors.borderDefault,
                        width: _periodOpen ? 1.2 : 1,
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            _period,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style:
                                BnzTypography.body(color: BnzColors.inkPrimary)
                                    .copyWith(
                              fontSize: 13,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        Icon(
                          _periodOpen
                              ? Icons.keyboard_arrow_up_rounded
                              : Icons.keyboard_arrow_down_rounded,
                          size: 18,
                          color: _periodOpen
                              ? BnzColors.primaryMagenta
                              : BnzColors.textSecondary,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
        if (_periodOpen) ...[
          const SizedBox(height: 5),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Expanded(flex: 21, child: SizedBox.shrink()),
              const SizedBox(width: 8),
              Expanded(
                flex: 12,
                child: Container(
                  key: const ValueKey('bnz_time_scroller_period'),
                  height: _periods.length * _itemHeight + 8,
                  decoration: BoxDecoration(
                    color: BnzColors.white,
                    borderRadius: BorderRadius.circular(10),
                    border:
                        Border.all(color: BnzColors.borderDefault, width: 1),
                    boxShadow: BnzColors.subtleShadow,
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: ScrollConfiguration(
                    behavior: const _TimeScrollerBehavior(),
                    child: ListView.builder(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      physics: const BouncingScrollPhysics(
                        parent: AlwaysScrollableScrollPhysics(),
                      ),
                      itemCount: _periods.length,
                      itemExtent: _itemHeight,
                      itemBuilder: (_, idx) {
                        final p = _periods[idx];
                        final isSelected = p == _period;
                        return Material(
                          color: isSelected
                              ? BnzColors.surfaceBlush
                              : Colors.transparent,
                          child: InkWell(
                            onTap: () => _selectPeriod(p),
                            child: Padding(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 10),
                              child: Align(
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  p,
                                  style: BnzTypography.body(
                                    color: isSelected
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.inkPrimary,
                                  ).copyWith(
                                    fontSize: 13,
                                    fontWeight: isSelected
                                        ? FontWeight.w700
                                        : FontWeight.w400,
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
              ),
            ],
          ),
        ],
      ],
    );
  }
}
