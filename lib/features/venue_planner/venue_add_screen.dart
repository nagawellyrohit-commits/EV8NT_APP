import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/store/store_provider.dart';
import 'venue_interactive_canvas.dart';
import 'venue_journey_chrome.dart';
import 'venue_seating_models.dart';

/// Screen 03 — Add Venue (Compact clean single-screen layout:
/// Orientation + Venue Name + Unit inline row, blush L/W/H dimensions bar,
/// spacious Live Empty Venue Preview with pill annotations, and Next CTA).
class VenueAddScreen extends StatefulWidget {
  const VenueAddScreen({
    super.key,
    this.eventId,
    this.venueId,
  });

  final String? eventId;
  final String? venueId;

  @override
  State<VenueAddScreen> createState() => _VenueAddScreenState();
}

class _VenueAddScreenState extends State<VenueAddScreen> {
  bool _initialized = false;
  late VenueSeatingRecord _draft;
  late TextEditingController _nameCtrl;
  late TextEditingController _widthCtrl;
  late TextEditingController _lengthCtrl;
  late TextEditingController _heightCtrl;
  double _enteredWidthFt = 80;
  double _enteredLengthFt = 120;
  bool _axesSwappedFromInput = false;
  String? _validationError;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) return;
    final store = BnzStoreProvider.of(context);
    final ev = store.eventByIdOrFirst(widget.eventId);
    final existing =
        widget.venueId != null ? store.venueRecordById(widget.venueId!) : null;

    _draft = existing != null
        ? existing.copy()
        : VenueSeatingRecord(
            id: 'vn_rec_${DateTime.now().millisecondsSinceEpoch}',
            eventId: ev.id,
            eventName: ev.name,
            clientName: ev.clientName,
            name: '',
            orientation: VenueOrientation.portrait,
            unit: VenueUnit.feet,
            widthFt: 80,
            lengthFt: 120,
            heightFt: 18,
            stageClearanceFt:
                VenuePhysicalConfig.provisional.defaultStageClearanceFt,
          );

    _enteredWidthFt = _draft.widthFt;
    _enteredLengthFt = _draft.lengthFt;
    _nameCtrl = TextEditingController(text: _draft.name);
    _widthCtrl = TextEditingController(
      text: VenueUnitConverter.formatFromFeet(_enteredWidthFt, _draft.unit),
    );
    _lengthCtrl = TextEditingController(
      text: VenueUnitConverter.formatFromFeet(_enteredLengthFt, _draft.unit),
    );
    _heightCtrl = TextEditingController(
      text: VenueUnitConverter.formatFromFeet(_draft.heightFt, _draft.unit),
    );
    _initialized = true;
  }

  /// True when the chosen orientation rotated the entered (W, L) axes 90°.
  bool get _isRotated => _axesSwappedFromInput;

  void _syncDraftAxesForTypedDimensions() {
    if (_axesSwappedFromInput) {
      _draft.widthFt = _enteredLengthFt;
      _draft.lengthFt = _enteredWidthFt;
    } else {
      _draft.widthFt = _enteredWidthFt;
      _draft.lengthFt = _enteredLengthFt;
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _widthCtrl.dispose();
    _lengthCtrl.dispose();
    _heightCtrl.dispose();
    super.dispose();
  }

  void _changeUnit(VenueUnit nextUnit) {
    if (_draft.unit == nextUnit) return;
    setState(() {
      _draft.unit = nextUnit;
      _widthCtrl.text =
          VenueUnitConverter.formatFromFeet(_enteredWidthFt, nextUnit);
      _lengthCtrl.text =
          VenueUnitConverter.formatFromFeet(_enteredLengthFt, nextUnit);
      _heightCtrl.text =
          VenueUnitConverter.formatFromFeet(_draft.heightFt, nextUnit);
    });
  }

  void _onDimensionTyped() {
    final wVal = double.tryParse(_widthCtrl.text.trim());
    final lVal = double.tryParse(_lengthCtrl.text.trim());
    final hVal = double.tryParse(_heightCtrl.text.trim());
    setState(() {
      _draft.name = _nameCtrl.text.trim();
      if (wVal != null && wVal > 0) {
        _enteredWidthFt = VenueUnitConverter.toFeet(wVal, _draft.unit);
      }
      if (lVal != null && lVal > 0) {
        _enteredLengthFt = VenueUnitConverter.toFeet(lVal, _draft.unit);
      }
      if (hVal != null && hVal > 0) {
        _draft.heightFt = VenueUnitConverter.toFeet(hVal, _draft.unit);
      }
      _syncDraftAxesForTypedDimensions();
      _validationError = null;
    });
  }

  void _selectOrientation(VenueOrientation next) {
    if (_draft.orientation == next) return;
    setState(() {
      _draft.setOrientation(next);
      _axesSwappedFromInput = !_axesSwappedFromInput;
      _validationError = null;
    });
  }

  String? _validate() {
    if (_nameCtrl.text.trim().isEmpty) {
      return 'Venue Name is required.';
    }
    final wVal = double.tryParse(_widthCtrl.text.trim());
    final lVal = double.tryParse(_lengthCtrl.text.trim());
    final hVal = double.tryParse(_heightCtrl.text.trim());
    if (wVal == null || wVal <= 0) {
      return 'Width (W) must be a positive number.';
    }
    if (lVal == null || lVal <= 0) {
      return 'Length (L) must be a positive number.';
    }
    if (hVal == null || hVal <= 0) {
      return 'Height (H) must be a positive number.';
    }
    return null;
  }

  void _proceedNext() {
    final err = _validate();
    if (err != null) {
      setState(() => _validationError = err);
      showBnzToast(context, err, isError: true);
      return;
    }
    _draft.name = _nameCtrl.text.trim();
    _syncDraftAxesForTypedDimensions();
    final store = BnzStoreProvider.of(context);
    store.saveVenueRecord(_draft);
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueLayoutBase,
      arguments: _draft.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final unitShort = VenueUnitConverter.shortLabel(_draft.unit);
    final activeAlert = _validationError;

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFCFBFD),
      child: Scaffold(
        backgroundColor: const Color(0xFFFCFBFD),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Add Venue',
              onBack: () => Navigator.of(context).pushReplacementNamed(
                AppRoutes.venueDirectory,
                arguments: _draft.eventId,
              ),
            ),
            Expanded(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  // Expand the preview canvas to fill all remaining vertical space
                  // between the compact controls and the Next button cleanly.
                  final reservedHeight = activeAlert != null ? 290.0 : 244.0;
                  final previewHeight =
                      (constraints.maxHeight - reservedHeight).clamp(280.0, 460.0);
                  return SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    // Row 1: Clean full-width Venue Name*
                    Text(
                      'Venue Name*',
                      style: BnzTypography.caption(
                        color: BnzColors.inkPrimary,
                      ).copyWith(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 6),
                    SizedBox(
                      height: 40,
                      child: TextField(
                        controller: _nameCtrl,
                        onChanged: (_) => _onDimensionTyped(),
                        style: BnzTypography.body(
                          color: BnzColors.inkPrimary,
                        ).copyWith(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w500,
                        ),
                        decoration: InputDecoration(
                          hintText: 'Hall',
                          hintStyle: BnzTypography.body(
                            color: BnzColors.textPlaceholder,
                          ).copyWith(fontSize: 13.5),
                          filled: true,
                          fillColor: BnzColors.white,
                          isDense: true,
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(
                              color: Color(0xFFEBE4EA),
                            ),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(
                              color: Color(0xFFEBE4EA),
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(10),
                            borderSide: const BorderSide(
                              color: BnzColors.deepPlum,
                              width: 1.2,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),

                    // Row 2: Direct flat inline controls (no outer card): Unit | Width (W)* | Length (L)* | Height (H)*
                    Row(
                      children: [
                        // First tab: compact Unit dropdown (just the initial: Mt / Ft / In / Mm)
                        Expanded(
                          flex: 7,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Unit',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: BnzTypography.caption(
                                  color: BnzColors.inkPrimary,
                                ).copyWith(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 5),
                              BnzDownwardDropdown<VenueUnit>(
                                value: _draft.unit,
                                height: 38,
                                borderRadius: 10,
                                borderColor: const Color(0xFFEBE4EA),
                                padding:
                                    const EdgeInsets.only(left: 9, right: 6),
                                iconColor: BnzColors.textSecondary,
                                iconSize: 16,
                                minMenuWidth: 72,
                                textStyle: BnzTypography.body(
                                  color: BnzColors.inkPrimary,
                                ).copyWith(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                ),
                                options: [
                                  for (final u in const [
                                    VenueUnit.metres,
                                    VenueUnit.feet,
                                    VenueUnit.inches,
                                    VenueUnit.millimetres,
                                  ])
                                    BnzDropdownOption<VenueUnit>(
                                      value: u,
                                      label: VenueUnitConverter.shortLabel(u),
                                    ),
                                ],
                                onChanged: _changeUnit,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 9,
                          child: _compactDimField(
                            label: 'Width (W)*',
                            controller: _widthCtrl,
                            unitShort: unitShort,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 9,
                          child: _compactDimField(
                            label: 'Length (L)*',
                            controller: _lengthCtrl,
                            unitShort: unitShort,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 8,
                          child: _compactDimField(
                            label: 'Height (H)*',
                            controller: _heightCtrl,
                            unitShort: unitShort,
                          ),
                        ),
                      ],
                    ),

                    if (activeAlert != null) ...[
                      const SizedBox(height: 8),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: BnzColors.errorSurface,
                          borderRadius: BorderRadius.circular(9),
                          border: Border.all(
                            color: BnzColors.errorCrimson.withValues(alpha: 0.6),
                          ),
                        ),
                        child: Text(
                          activeAlert,
                          style: BnzTypography.caption(
                            color: BnzColors.errorCrimson,
                          ).copyWith(fontWeight: FontWeight.w600, fontSize: 11),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),

                    // Open, borderless Live Empty Venue Preview
                    Text(
                      'Live Empty Venue Preview',
                      style: BnzTypography.caption(
                        color: BnzColors.textSecondary,
                      ).copyWith(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 2),
                    VenueInteractiveCanvas(
                      venue: _draft,
                      mode: VenueCanvasMode.emptyPreview,
                      height: previewHeight,
                      showZoomToolbar: false,
                      showCardBorder: false,
                      topDimPrefix: _isRotated ? 'L' : 'W',
                      rightDimPrefix: _isRotated ? 'W' : 'L',
                    ),
                    const SizedBox(height: 6),
                    // Portrait / Landscape / Rotate toggles positioned in the bottom-right corner
                    Align(
                      alignment: Alignment.centerRight,
                      child: VenueOrientationToggle(
                        orientation: _draft.orientation,
                        onChanged: _selectOrientation,
                        onRotateLayout: () {
                          setState(() {
                            _draft.rotateLayout90();
                          });
                        },
                      ),
                    ),
                    const SizedBox(height: 10),

                    // Primary signature BNZ CTA Next button
                    BnzCtaButton(
                      label: 'Next',
                      onPressed: _proceedNext,
                    ),
                  ],
                ),
              );
                },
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

  Widget _compactDimField({
    required String label,
    required TextEditingController controller,
    required String unitShort,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: BnzTypography.caption(color: BnzColors.inkPrimary).copyWith(
            fontSize: 11,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 5),
        Container(
          height: 38,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFFEBE4EA)),
          ),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  onChanged: (_) => _onDimensionTyped(),
                  style: BnzTypography.body(color: BnzColors.inkPrimary)
                      .copyWith(fontSize: 13.5, fontWeight: FontWeight.w700),
                  decoration: const InputDecoration(
                    hintText: '0',
                    isDense: true,
                    contentPadding: EdgeInsets.zero,
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                  ),
                ),
              ),
              Text(
                unitShort,
                style: BnzTypography.caption(color: BnzColors.textMuted)
                    .copyWith(fontSize: 10.5, fontWeight: FontWeight.w500),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
