import 'package:flutter/material.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';
import 'bnz_inline_date_picker.dart';
import 'bnz_inline_time_picker.dart';

export 'bnz_inline_date_picker.dart';
export 'bnz_inline_time_picker.dart';

/// Standard labeled input field matching Figma forms (48px height, #F6F5F6 fill, 10px radius).
class BnzTextField extends StatelessWidget {
  const BnzTextField({
    super.key,
    required this.label,
    required this.controller,
    this.hintText,
    this.keyboardType,
    this.maxLines = 1,
    this.readOnly = false,
    this.trailingAction,
    this.onChanged,
  });

  final String label;
  final TextEditingController controller;
  final String? hintText;
  final TextInputType? keyboardType;
  final int maxLines;
  final bool readOnly;
  final Widget? trailingAction;
  final ValueChanged<String>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: BnzTypography.fieldLabel()),
            if (trailingAction != null) trailingAction!,
          ],
        ),
        const SizedBox(height: 8),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          maxLines: maxLines,
          readOnly: readOnly,
          onChanged: onChanged,
          style: BnzTypography.body(color: BnzColors.inkPrimary),
          decoration: InputDecoration(
            hintText: hintText,
            hintStyle: BnzTypography.body(color: BnzColors.textPlaceholder),
            filled: true,
            fillColor: BnzColors.surfaceInput,
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 14,
              vertical: 14,
            ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: BorderSide.none,
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: BorderSide.none,
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(10),
              borderSide: const BorderSide(
                color: BnzColors.primaryMagenta,
                width: 1,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Inline expandable dropdown matching Figma's `Inline options` pattern (chevron ⌄ / ⌃ + inline list).
class BnzInlineDropdown extends StatefulWidget {
  const BnzInlineDropdown({
    super.key,
    required this.label,
    required this.placeholder,
    required this.options,
    required this.value,
    required this.onChanged,
    this.trailingLabelAction,
    this.enabled = true,
    this.outlined = false,
  });

  final String label;
  final String placeholder;
  final List<String> options;
  final String? value;
  final ValueChanged<String> onChanged;
  final Widget? trailingLabelAction;
  final bool enabled;
  final bool outlined;

  @override
  State<BnzInlineDropdown> createState() => _BnzInlineDropdownState();
}

class _BnzInlineDropdownState extends State<BnzInlineDropdown> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.label.isNotEmpty) ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(widget.label, style: BnzTypography.fieldLabel()),
              if (widget.trailingLabelAction != null)
                widget.trailingLabelAction!,
            ],
          ),
          const SizedBox(height: 8),
        ],
        InkWell(
          onTap: widget.enabled
              ? () => setState(() => _open = !_open)
              : null,
          borderRadius: BorderRadius.circular(10),
          child: Container(
            height: 48,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(
              color: widget.outlined ? BnzColors.white : BnzColors.surfaceInput,
              borderRadius: BorderRadius.circular(10),
              border: widget.outlined
                  ? Border.all(color: BnzColors.borderDefault, width: 1)
                  : null,
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    widget.value ?? widget.placeholder,
                    style: BnzTypography.body(
                      color: widget.value != null
                          ? BnzColors.inkPrimary
                          : BnzColors.textPlaceholder,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Icon(
                  _open ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down,
                  color: BnzColors.primaryMagenta,
                  size: 20,
                ),
              ],
            ),
          ),
        ),
        if (_open) ...[
          const SizedBox(height: 6),
          Container(
            decoration: BoxDecoration(
              color: BnzColors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: BnzColors.borderDefault),
              boxShadow: BnzColors.subtleShadow,
            ),
            child: Column(
              children: List.generate(widget.options.length, (i) {
                final opt = widget.options[i];
                final isSelected = opt == widget.value;
                return Column(
                  children: [
                    InkWell(
                      onTap: () {
                        widget.onChanged(opt);
                        setState(() => _open = false);
                      },
                      child: Container(
                        height: 44,
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        color: isSelected
                            ? BnzColors.surfaceBlush
                            : Colors.transparent,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          opt,
                          style: BnzTypography.body(
                            color: isSelected
                                ? BnzColors.primaryMagenta
                                : BnzColors.inkPrimary,
                          ).copyWith(
                            fontWeight:
                                isSelected ? FontWeight.w600 : FontWeight.w400,
                          ),
                        ),
                      ),
                    ),
                    if (i < widget.options.length - 1)
                      const Divider(
                        height: 1,
                        indent: 12,
                        endIndent: 12,
                        color: BnzColors.borderDivider,
                      ),
                  ],
                );
              }),
            ),
          ),
        ],
      ],
    );
  }
}

/// Outlined rounded search field used on Client Directory, Team Directory, Guest Directory.
class BnzSearchField extends StatelessWidget {
  const BnzSearchField({
    super.key,
    required this.controller,
    required this.hintText,
    this.onChanged,
    this.showIcon = true,
  });

  final TextEditingController controller;
  final String hintText;
  final ValueChanged<String>? onChanged;
  final bool showIcon;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      onChanged: onChanged,
      style: BnzTypography.body(color: BnzColors.inkPrimary),
      decoration: InputDecoration(
        hintText: hintText,
        hintStyle: BnzTypography.body(color: BnzColors.textMuted),
        prefixIcon: showIcon
            ? const Icon(Icons.search, color: BnzColors.primaryMagenta, size: 20)
            : null,
        filled: true,
        fillColor: BnzColors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BnzColors.borderDefault),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BnzColors.borderDefault),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: BnzColors.primaryMagenta),
        ),
      ),
    );
  }
}

/// Dashed-style upload dropzone matching Figma `+ Upload Brand Logo` / KYC document upload cards.
class BnzFileUploadBox extends StatelessWidget {
  const BnzFileUploadBox({
    super.key,
    required this.label,
    required this.helperText,
    required this.attachedFileName,
    required this.onTap,
  });

  final String label;
  final String helperText;
  final String? attachedFileName;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            height: 76,
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(
              color: BnzColors.surfaceMuted,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: BnzColors.borderSoftPlum,
                width: 1,
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    attachedFileName != null
                        ? 'Attached — $attachedFileName'
                        : label,
                    style: BnzTypography.fieldLabel(
                      color: attachedFileName != null
                          ? BnzColors.successGreen
                          : BnzColors.primaryMagenta,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Icon(
                  attachedFileName != null
                      ? Icons.check_circle_outline
                      : Icons.upload_file_outlined,
                  color: attachedFileName != null
                      ? BnzColors.successGreen
                      : BnzColors.primaryMagenta,
                  size: 20,
                ),
              ],
            ),
          ),
        ),
        if (helperText.isNotEmpty) ...[
          const SizedBox(height: 5),
          Align(
            alignment: Alignment.centerRight,
            child: Text(helperText, style: BnzTypography.caption()),
          ),
        ],
      ],
    );
  }
}

/// Compact inline date (and optional time) selector using [BnzInlineDatePicker].
class BnzDateTimePickerField extends StatefulWidget {
  const BnzDateTimePickerField({
    super.key,
    required this.label,
    required this.value,
    required this.placeholder,
    required this.onSelected,
    this.includeTime = true,
    this.historical = false,
    this.firstDate,
    this.lastDate,
    this.enabled = true,
  });

  final String label;
  final String? value;
  final String placeholder;
  final ValueChanged<String> onSelected;
  final bool includeTime;
  final bool historical;
  final DateTime? firstDate;
  final DateTime? lastDate;
  final bool enabled;

  @override
  State<BnzDateTimePickerField> createState() => _BnzDateTimePickerFieldState();
}

class _BnzDateTimePickerFieldState extends State<BnzDateTimePickerField> {
  String? _datePart;
  String? _timePart;

  @override
  void initState() {
    super.initState();
    _sync(widget.value);
  }

  @override
  void didUpdateWidget(covariant BnzDateTimePickerField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      _sync(widget.value);
    }
  }

  void _sync(String? raw) {
    final parsedDate = BnzInlineDatePicker.parseDate(raw);
    _datePart = parsedDate != null
        ? BnzInlineDatePicker.formatDdMmYyyy(parsedDate)
        : null;
    final parsedTime = BnzInlineTimePicker.parseTime(raw);
    _timePart = parsedTime != null
        ? BnzInlineTimePicker.formatTime(
            parsedTime.$1,
            parsedTime.$2,
            parsedTime.$3,
          )
        : null;
  }

  void _onDateChanged(String ddMmYyyy) {
    setState(() => _datePart = ddMmYyyy);
    if (!widget.includeTime) {
      widget.onSelected(ddMmYyyy);
      return;
    }
    final t = _timePart ?? '10:00 AM';
    _timePart = t;
    widget.onSelected('$ddMmYyyy, $t');
  }

  void _onTimeChanged(String formattedTime) {
    setState(() => _timePart = formattedTime);
    if (_datePart != null) {
      widget.onSelected('$_datePart, $formattedTime');
    }
  }

  (String, String) _splitDateAndTimeLabels(String raw) {
    final trimmed = raw.trim();
    final hasStar = trimmed.endsWith('*');
    final base = hasStar ? trimmed.substring(0, trimmed.length - 1).trim() : trimmed;
    final star = hasStar ? '*' : '';

    final match = RegExp(
      r'^(.*?)\s*date\s*(?:and|&)\s*time$',
      caseSensitive: false,
    ).firstMatch(base);
    if (match != null) {
      final prefix = match.group(1)!.trim();
      if (prefix.isEmpty) return ('Date$star', 'Time$star');
      return ('$prefix Date$star', '$prefix Time$star');
    }
    return ('$base Date$star', '$base Time$star');
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.includeTime) {
      return BnzInlineDatePicker(
        label: widget.label,
        value: _datePart ?? widget.value,
        historical: widget.historical,
        firstDate: widget.firstDate,
        lastDate: widget.lastDate,
        enabled: widget.enabled,
        onChanged: _onDateChanged,
      );
    }

    final (dateLabel, timeLabel) = _splitDateAndTimeLabels(widget.label);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        BnzInlineDatePicker(
          label: dateLabel,
          value: _datePart ?? widget.value,
          historical: widget.historical,
          firstDate: widget.firstDate,
          lastDate: widget.lastDate,
          enabled: widget.enabled,
          onChanged: _onDateChanged,
        ),
        const SizedBox(height: 14),
        BnzInlineTimePicker(
          label: timeLabel,
          value: _timePart ?? widget.value,
          enabled: widget.enabled,
          onChanged: _onTimeChanged,
        ),
      ],
    );
  }
}

/// Option entry for [BnzDownwardDropdown].
class BnzDropdownOption<T> {
  const BnzDropdownOption({required this.value, required this.label});

  final T value;
  final String label;
}

/// Reusable compact dropdown that ALWAYS opens strictly downward directly
/// underneath its trigger button — never centered over or floating above it.
class BnzDownwardDropdown<T> extends StatefulWidget {
  const BnzDownwardDropdown({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
    this.height = 36,
    this.borderRadius = 10,
    this.backgroundColor = BnzColors.white,
    this.borderColor = BnzColors.borderDefault,
    this.padding = const EdgeInsets.symmetric(horizontal: 10),
    this.textStyle,
    this.iconColor = BnzColors.deepPlum,
    this.iconSize = 18,
    this.minMenuWidth,
    this.expandTrigger = true,
  });

  final T value;
  final List<BnzDropdownOption<T>> options;
  final ValueChanged<T> onChanged;
  final double height;
  final double borderRadius;
  final Color backgroundColor;
  final Color borderColor;
  final EdgeInsetsGeometry padding;
  final TextStyle? textStyle;
  final Color iconColor;
  final double iconSize;
  final double? minMenuWidth;
  final bool expandTrigger;

  @override
  State<BnzDownwardDropdown<T>> createState() => _BnzDownwardDropdownState<T>();
}

class _BnzDownwardDropdownState<T> extends State<BnzDownwardDropdown<T>> {
  final LayerLink _layerLink = LayerLink();
  OverlayEntry? _entry;

  bool get _isOpen => _entry != null;

  @override
  void dispose() {
    _close(notify: false);
    super.dispose();
  }

  void _close({bool notify = true}) {
    _entry?.remove();
    _entry = null;
    if (notify && mounted) setState(() {});
  }

  void _toggle() {
    if (_isOpen) {
      _close();
      return;
    }
    final renderBox = context.findRenderObject() as RenderBox?;
    final triggerWidth = renderBox?.size.width ?? 120.0;
    final menuWidth = widget.minMenuWidth != null
        ? (triggerWidth < widget.minMenuWidth!
            ? widget.minMenuWidth!
            : triggerWidth)
        : triggerWidth;

    final overlay = Overlay.of(context);
    _entry = OverlayEntry(
      builder: (ctx) => Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onTap: _close,
            ),
          ),
          Positioned(
            width: menuWidth,
            child: CompositedTransformFollower(
              link: _layerLink,
              showWhenUnlinked: false,
              targetAnchor: Alignment.bottomLeft,
              followerAnchor: Alignment.topLeft,
              offset: const Offset(0, 4),
              child: Material(
                color: Colors.transparent,
                child: Container(
                  width: menuWidth,
                  constraints: const BoxConstraints(maxHeight: 220),
                  decoration: BoxDecoration(
                    color: BnzColors.white,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE8DFE5)),
                    boxShadow: const [
                      BoxShadow(
                        color: Color(0x1C240E1E),
                        blurRadius: 14,
                        offset: Offset(0, 6),
                      ),
                    ],
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (final opt in widget.options)
                          InkWell(
                            onTap: () {
                              _close();
                              widget.onChanged(opt.value);
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 9,
                              ),
                              color: opt.value == widget.value
                                  ? const Color(0xFFFDF0F7)
                                  : Colors.transparent,
                              child: Text(
                                opt.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: BnzTypography.body(
                                  color: opt.value == widget.value
                                      ? BnzColors.deepPlum
                                      : BnzColors.inkPrimary,
                                ).copyWith(
                                  fontSize: 13,
                                  fontWeight: opt.value == widget.value
                                      ? FontWeight.w700
                                      : FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
    overlay.insert(_entry!);
    setState(() {});
  }

  String _currentLabel() {
    for (final opt in widget.options) {
      if (opt.value == widget.value) return opt.label;
    }
    return widget.options.isNotEmpty ? widget.options.first.label : '';
  }

  @override
  Widget build(BuildContext context) {
    final labelStyle = widget.textStyle ??
        BnzTypography.body(color: BnzColors.inkPrimary)
            .copyWith(fontSize: 13, fontWeight: FontWeight.w600);

    final labelWidget = Text(
      _currentLabel(),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: labelStyle,
    );

    return CompositedTransformTarget(
      link: _layerLink,
      child: InkWell(
        onTap: _toggle,
        borderRadius: BorderRadius.circular(widget.borderRadius),
        child: Container(
          height: widget.height,
          padding: widget.padding,
          decoration: BoxDecoration(
            color: widget.backgroundColor,
            borderRadius: BorderRadius.circular(widget.borderRadius),
            border: Border.all(
              color: _isOpen ? BnzColors.primaryMagenta : widget.borderColor,
            ),
          ),
          child: Row(
            mainAxisSize:
                widget.expandTrigger ? MainAxisSize.max : MainAxisSize.min,
            children: [
              if (widget.expandTrigger)
                Expanded(child: labelWidget)
              else
                labelWidget,
              const SizedBox(width: 4),
              Icon(
                _isOpen
                    ? Icons.keyboard_arrow_up_rounded
                    : Icons.keyboard_arrow_down_rounded,
                size: widget.iconSize,
                color: widget.iconColor,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
