import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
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

/// Screen 04 — Venue Layout Base.
/// Independently movable Stage, Door, Console, Counter, and live inline Seating
/// configuration (Sofa, Round Table, Theatre) mapped immediately onto the hall
/// floor starting flush from the Stage-to-Seating clearance line with zero
/// overlaps and all seats facing the Stage.
class VenueLayoutBaseScreen extends StatefulWidget {
  const VenueLayoutBaseScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenueLayoutBaseScreen> createState() => _VenueLayoutBaseScreenState();
}

class _VenueLayoutBaseScreenState extends State<VenueLayoutBaseScreen> {
  String? _selectedInfraId;
  String? _selectedElementId;
  bool _seatingActive = false;
  String _seatingType = 'Sofa'; // 'Sofa' | 'Round Table' | 'Theatre'

  bool _initializedSelection = false;
  bool _clearanceInitialized = false;
  bool _seatingCtrlsInitialized = false;

  final _itemNameCtrl = TextEditingController();
  final _lengthCtrl = TextEditingController();
  final _widthCtrl = TextEditingController();
  final _heightCtrl = TextEditingController();
  final _clearanceCtrl = TextEditingController();

  final _sofasPerRowCtrl = TextEditingController();
  final _tablesPerRowCtrl = TextEditingController();
  final _theatreChairsCtrl = TextEditingController();
  final _theatrePerRowCtrl = TextEditingController();

  @override
  void dispose() {
    _itemNameCtrl.dispose();
    _lengthCtrl.dispose();
    _widthCtrl.dispose();
    _heightCtrl.dispose();
    _clearanceCtrl.dispose();
    _sofasPerRowCtrl.dispose();
    _tablesPerRowCtrl.dispose();
    _theatreChairsCtrl.dispose();
    _theatrePerRowCtrl.dispose();
    super.dispose();
  }

  VenueSeatingRecord _venue(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    if (widget.venueId != null) {
      final found = store.venueRecordById(widget.venueId!);
      if (found != null) return found;
    }
    return store.venueRecords.first;
  }

  VenueInfrastructureItem? _selectedItem(VenueSeatingRecord venue) {
    if (_selectedInfraId == null) return null;
    for (final item in venue.infrastructure) {
      if (item.id == _selectedInfraId) return item;
    }
    return null;
  }

  void _syncDimensionControllers(
    VenueSeatingRecord venue,
    VenueInfrastructureItem? item,
  ) {
    if (item == null) {
      _itemNameCtrl.text = '';
      _lengthCtrl.text = '';
      _widthCtrl.text = '';
      _heightCtrl.text = '';
      return;
    }
    _itemNameCtrl.text = item.label;
    _lengthCtrl.text = item.type == 'door'
        ? '—'
        : VenueUnitConverter.formatFromFeet(item.depthFt, venue.unit);
    _widthCtrl.text =
        VenueUnitConverter.formatFromFeet(item.widthFt, venue.unit);
    _heightCtrl.text =
        VenueUnitConverter.formatFromFeet(item.heightFt, venue.unit);
    if (item.type == 'stage') {
      _clearanceCtrl.text = VenueUnitConverter.formatFromFeet(
        venue.clearanceForStage(item),
        venue.unit,
      );
    }
  }

  void _syncSeatingControllers(VenueSeatingRecord venue) {
    final cfg = venue.seatingConfig;
    _sofasPerRowCtrl.text = '${cfg.sofasPerRow}';
    _tablesPerRowCtrl.text = '${cfg.tablesPerRow}';
    _theatreChairsCtrl.text = '${cfg.theatreChairQty}';
    _theatrePerRowCtrl.text = '${cfg.theatreChairsPerRow}';
  }

  void _applySeatingChange(VenueSeatingRecord venue) {
    venue.generateLayoutFromConfig(preserveAllocations: true);
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  void _selectOrAddInfra(VenueSeatingRecord venue, String type) {
    final store = BnzStoreProvider.of(context);
    final existing =
        venue.infrastructure.where((i) => i.type == type).toList();
    setState(() {
      _seatingActive = false;
      _selectedElementId = null;
      if (existing.isEmpty) {
        final created = venue.addInfrastructureInstance(type);
        _selectedInfraId = created.id;
        _syncDimensionControllers(venue, created);
      } else {
        final curIdx = existing.indexWhere((i) => i.id == _selectedInfraId);
        final next = existing[(curIdx + 1) % existing.length];
        _selectedInfraId = next.id;
        _syncDimensionControllers(venue, next);
      }
    });
    store.saveVenueRecord(venue);
  }

  void _activateSeating(VenueSeatingRecord venue) {
    setState(() {
      _seatingActive = true;
      _selectedInfraId = null;
      _syncSeatingControllers(venue);
    });
  }

  void _addMoreOfSelected(VenueSeatingRecord venue) {
    final current = _selectedItem(venue);
    if (current == null) return;
    final store = BnzStoreProvider.of(context);
    setState(() {
      final created = venue.addInfrastructureInstance(current.type);
      _selectedInfraId = created.id;
      _syncDimensionControllers(venue, created);
    });
    store.saveVenueRecord(venue);
  }

  void _rotateSelected(VenueSeatingRecord venue) {
    if (_selectedElementId != null) {
      final err = venue.rotateSeatingElement(_selectedElementId!);
      if (err != null) {
        showBnzToast(context, err, isError: true);
        return;
      }
      setState(() {});
      BnzStoreProvider.of(context).saveVenueRecord(venue);
      return;
    }
    final current = _selectedItem(venue);
    if (current == null) return;
    final err = venue.rotateInfrastructure(current.id);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  void _removeSelected(VenueSeatingRecord venue) {
    final current = _selectedItem(venue);
    if (current == null) return;
    final store = BnzStoreProvider.of(context);
    final removedType = current.type;
    setState(() {
      venue.removeInfrastructureById(current.id);
      final sameType =
          venue.infrastructure.where((i) => i.type == removedType).lastOrNull;
      final fallback = sameType ??
          (venue.infrastructure.isNotEmpty ? venue.infrastructure.first : null);
      _selectedInfraId = fallback?.id;
      _syncDimensionControllers(venue, fallback);
    });
    store.saveVenueRecord(venue);
  }

  void _onItemNameChanged(VenueSeatingRecord venue) {
    final item = _selectedItem(venue);
    if (item == null) return;
    setState(() {
      venue.renameInfrastructure(item.id, _itemNameCtrl.text);
    });
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  void _onDimensionChanged(VenueSeatingRecord venue) {
    final item = _selectedItem(venue);
    if (item == null) return;
    final lVal = double.tryParse(_lengthCtrl.text.trim());
    final wVal = double.tryParse(_widthCtrl.text.trim());
    final hVal = double.tryParse(_heightCtrl.text.trim());
    setState(() {
      venue.resizeInfrastructure(
        item.id,
        depthFt: item.type != 'door' && lVal != null && lVal > 0
            ? VenueUnitConverter.toFeet(lVal, venue.unit)
            : null,
        widthFt: wVal != null && wVal > 0
            ? VenueUnitConverter.toFeet(wVal, venue.unit)
            : null,
        heightFt: hVal != null && hVal > 0
            ? VenueUnitConverter.toFeet(hVal, venue.unit)
            : null,
      );
    });
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  void _onClearanceChanged(VenueSeatingRecord venue) {
    final item = _selectedItem(venue);
    if (item == null || item.type != 'stage') return;
    final parsed = double.tryParse(_clearanceCtrl.text.trim());
    if (parsed == null || parsed < 0) return;
    final nextFt = VenueUnitConverter.toFeet(parsed, venue.unit);
    setState(() {
      venue.setStageClearance(item.id, nextFt);
      if (venue.elements.isNotEmpty) {
        venue.generateLayoutFromConfig(preserveAllocations: true);
      }
    });
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  void _moveInfra(
    VenueSeatingRecord venue,
    String infraId,
    double nextXFt,
    double nextYFt,
  ) {
    final err = venue.moveInfrastructure(infraId, nextXFt, nextYFt);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  Future<void> _handleConfirm(VenueSeatingRecord venue) async {
    final store = BnzStoreProvider.of(context);
    final hasSeating =
        venue.seatingConfig.totalCapacity > 0 || venue.seats.isNotEmpty;

    if (!hasSeating) {
      var skipSeating = false;
      final action = await showDialog<String>(
        context: context,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setDialogState) => AlertDialog(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            titlePadding: const EdgeInsets.fromLTRB(18, 18, 18, 6),
            contentPadding: const EdgeInsets.fromLTRB(18, 6, 18, 12),
            actionsPadding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
            title: Row(
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: BnzColors.errorSurface,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(
                    Icons.error_outline_rounded,
                    size: 18,
                    color: BnzColors.errorCrimson,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'No Seating Selected',
                    style: BnzTypography.cardTitle(
                      color: BnzColors.inkPrimary,
                    ).copyWith(fontSize: 15),
                  ),
                ),
              ],
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'You haven\'t selected any seats for this venue. Please add seating, or turn on the toggle below to skip seating and finish the layout.',
                  style: BnzTypography.body(color: BnzColors.textSecondary)
                      .copyWith(fontSize: 12.5, height: 1.4),
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFDF3F8),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFEEDBE7)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Skip Seating & Finish Layout',
                              style: BnzTypography.caption(
                                color: BnzColors.inkPrimary,
                              ).copyWith(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Note: Guest seat allocation will be skipped and this layout will be saved directly.',
                              style: BnzTypography.caption(
                                color: BnzColors.textSecondary,
                              ).copyWith(fontSize: 10.5, height: 1.3),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      Switch.adaptive(
                        key: const ValueKey('skip_seating_toggle'),
                        value: skipSeating,
                        activeTrackColor: BnzColors.deepPlum,
                        activeThumbColor: BnzColors.white,
                        onChanged: (v) =>
                            setDialogState(() => skipSeating = v),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            actions: [
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      key: const ValueKey('no_seating_add_btn'),
                      onPressed: () => Navigator.of(ctx).pop('add'),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 40),
                        side: const BorderSide(color: Color(0xFFD5B7CC)),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: Text(
                        'Add Seating',
                        style: BnzTypography.caption(color: BnzColors.deepPlum)
                            .copyWith(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: ElevatedButton(
                      key: const ValueKey('no_seating_skip_exit_btn'),
                      onPressed: skipSeating
                          ? () => Navigator.of(ctx).pop('skip')
                          : null,
                      style: ElevatedButton.styleFrom(
                        minimumSize: const Size(0, 40),
                        backgroundColor: BnzColors.deepPlum,
                        disabledBackgroundColor: const Color(0xFFD8D0D8),
                        foregroundColor: BnzColors.white,
                        disabledForegroundColor: BnzColors.white,
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: Text(
                        'Finish & Exit',
                        style: BnzTypography.caption(color: BnzColors.white)
                            .copyWith(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );

      if (!mounted) return;
      if (action == 'add') {
        _activateSeating(venue);
      } else if (action == 'skip') {
        store.saveVenueRecord(venue);
        showBnzToast(context, 'Venue layout saved without seating.');
        Navigator.of(context).pushReplacementNamed(
          AppRoutes.venueDirectory,
          arguments: venue.eventId,
        );
      }
      return;
    }

    if (venue.seatingConfig.totalCapacity > 0 && venue.elements.isEmpty) {
      venue.generateLayoutFromConfig(preserveAllocations: true);
    }
    store.saveVenueRecord(venue);
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.venueGuestAllocation,
      arguments: venue.id,
    );
  }

  void _moveElement(
    VenueSeatingRecord venue,
    String elementId,
    double nextXFt,
    double nextYFt,
  ) {
    final err = venue.moveSeatingElement(elementId, nextXFt, nextYFt);
    if (err != null) {
      showBnzToast(context, err, isError: true);
      return;
    }
    setState(() {});
    BnzStoreProvider.of(context).saveVenueRecord(venue);
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = _venue(context);

    if (!_clearanceInitialized) {
      _clearanceInitialized = true;
      if (venue.stageClearanceFt == 10.0) {
        venue.stageClearanceFt =
            VenuePhysicalConfig.provisional.defaultStageClearanceFt;
      }
      _clearanceCtrl.text =
          VenueUnitConverter.formatFromFeet(venue.stageClearanceFt, venue.unit);
    }

    if (!_seatingCtrlsInitialized) {
      _seatingCtrlsInitialized = true;
      _syncSeatingControllers(venue);
    }

    if (!_initializedSelection) {
      _initializedSelection = true;
      if (venue.infrastructure.isNotEmpty) {
        final first = venue.infrastructure.first;
        _selectedInfraId = first.id;
        _syncDimensionControllers(venue, first);
      }
    }

    final selectedItem = _seatingActive ? null : _selectedItem(venue);
    final selectedEl = _selectedElementId != null
        ? venue.elements.where((e) => e.id == _selectedElementId).firstOrNull
        : null;
    final stageCount = venue.countInfrastructureByType('stage');
    final doorCount = venue.countInfrastructureByType('door');
    final consoleCount = venue.countInfrastructureByType('console');
    final counterCount = venue.countInfrastructureByType('counter');
    final seatingCap = venue.seatingConfig.totalCapacity;
    final showStageClearanceBar = selectedItem?.type == 'stage';
    final unitStr = VenueUnitConverter.shortLabel(venue.unit);

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFCFBFD),
      child: Scaffold(
        backgroundColor: const Color(0xFFFCFBFD),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Venue Layout Base',
              onBack: () {
                store.saveVenueRecord(venue);
                Navigator.of(context).pushReplacementNamed(
                  AppRoutes.venueAdd,
                  arguments: {'eventId': venue.eventId, 'venueId': venue.id},
                );
              },
            ),
            Expanded(
              child: LayoutBuilder(
                builder: (context, constraints) {
                  var reservedHeight = 216.0;
                  if (_seatingActive) {
                    reservedHeight += 148.0;
                  } else if (selectedItem != null) {
                    reservedHeight += 116.0;
                    if (selectedItem.type == 'stage' ||
                        selectedItem.type == 'counter') {
                      reservedHeight += 42.0;
                    }
                  }
                  if (showStageClearanceBar) reservedHeight += 38.0;
                  final canvasHeight = (constraints.maxHeight - reservedHeight)
                      .clamp(240.0, 460.0);
                  return SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // 5 Infrastructure + Seating Cards
                        Row(
                          children: [
                            Expanded(
                              child: _infraCard(
                                type: 'stage',
                                label: 'Stage',
                                count: stageCount,
                                selected: selectedItem?.type == 'stage',
                                accent: const Color(0xFFA30064),
                                onTap: () => _selectOrAddInfra(venue, 'stage'),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: _infraCard(
                                type: 'door',
                                label: 'Door',
                                count: doorCount,
                                selected: selectedItem?.type == 'door',
                                accent: const Color(0xFF168A24),
                                onTap: () => _selectOrAddInfra(venue, 'door'),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: _infraCard(
                                type: 'console',
                                label: 'Console',
                                count: consoleCount,
                                selected: selectedItem?.type == 'console',
                                accent: const Color(0xFF5E2B97),
                                onTap: () =>
                                    _selectOrAddInfra(venue, 'console'),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: _infraCard(
                                type: 'counter',
                                label: 'Counter',
                                count: counterCount,
                                selected: selectedItem?.type == 'counter',
                                accent: const Color(0xFF7A1C6B),
                                onTap: () =>
                                    _selectOrAddInfra(venue, 'counter'),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: _infraCard(
                                type: 'seating',
                                label: 'Seating',
                                count: seatingCap > 0 ? seatingCap : 0,
                                showBadgeAtOne: true,
                                selected: _seatingActive,
                                accent: const Color(0xFF8B145B),
                                onTap: () => _activateSeating(venue),
                              ),
                            ),
                          ],
                        ),

                        // Inline Seating Panel when Seating card is active
                        if (_seatingActive) ...[
                          const SizedBox(height: 10),
                          _buildSeatingConfigPanel(venue),
                        ] else if (selectedItem != null) ...[
                          // Infrastructure Name (for Stage & Counter) + L / W / H Bar
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFDF3F8),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (selectedItem.type == 'stage' ||
                                    selectedItem.type == 'counter') ...[
                                  Row(
                                    children: [
                                      Text(
                                        selectedItem.type == 'stage'
                                            ? 'Stage Name'
                                            : 'Counter Name',
                                        style: BnzTypography.caption(
                                          color: const Color(0xFF3E3A3D),
                                        ).copyWith(
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Container(
                                          height: 32,
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                          ),
                                          decoration: BoxDecoration(
                                            color: BnzColors.white,
                                            borderRadius:
                                                BorderRadius.circular(9),
                                          ),
                                          alignment: Alignment.centerLeft,
                                          child: TextField(
                                            controller: _itemNameCtrl,
                                            textCapitalization:
                                                TextCapitalization.words,
                                            onChanged: (_) =>
                                                _onItemNameChanged(venue),
                                            style: BnzTypography.body(
                                              color: BnzColors.inkPrimary,
                                            ).copyWith(
                                              fontSize: 12.5,
                                              fontWeight: FontWeight.w700,
                                            ),
                                            decoration: InputDecoration(
                                              hintText:
                                                  selectedItem.type == 'stage'
                                                      ? 'e.g. Main Stage'
                                                      : 'e.g. Bar Counter',
                                              hintStyle: BnzTypography.body(
                                                color:
                                                    BnzColors.textPlaceholder,
                                              ).copyWith(fontSize: 12),
                                              border: InputBorder.none,
                                              isDense: true,
                                              contentPadding: EdgeInsets.zero,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                ],
                                Row(
                                  children: [
                                    Expanded(
                                      child: _dimInputColumn(
                                        label: selectedItem.type == 'door'
                                            ? 'Length (L)'
                                            : 'Length (L)*',
                                        controller: _lengthCtrl,
                                        unitStr: unitStr,
                                        enabled: selectedItem.type != 'door',
                                        onChanged: () =>
                                            _onDimensionChanged(venue),
                                      ),
                                    ),
                                    Container(
                                      width: 1,
                                      height: 36,
                                      margin: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                      ),
                                      color: const Color(0xFFEAD7E3),
                                    ),
                                    Expanded(
                                      child: _dimInputColumn(
                                        label: 'Width (W)*',
                                        controller: _widthCtrl,
                                        unitStr: unitStr,
                                        onChanged: () =>
                                            _onDimensionChanged(venue),
                                      ),
                                    ),
                                    Container(
                                      width: 1,
                                      height: 36,
                                      margin: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                      ),
                                      color: const Color(0xFFEAD7E3),
                                    ),
                                    Expanded(
                                      child: _dimInputColumn(
                                        label: 'Height (H)*',
                                        controller: _heightCtrl,
                                        unitStr: unitStr,
                                        onChanged: () =>
                                            _onDimensionChanged(venue),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],

                        // Stage to Seating clearance bar (only when Stage is selected)
                        if (showStageClearanceBar) ...[
                          const SizedBox(height: 8),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 5,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF7ECF3),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.space_bar_rounded,
                                  size: 14,
                                  color: BnzColors.deepPlum,
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    'Stage to Seating',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: BnzTypography.caption(
                                      color: BnzColors.deepPlum,
                                    ).copyWith(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Container(
                                  width: 74,
                                  height: 28,
                                  padding:
                                      const EdgeInsets.symmetric(horizontal: 8),
                                  decoration: BoxDecoration(
                                    color: BnzColors.white,
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: TextField(
                                          controller: _clearanceCtrl,
                                          keyboardType: const TextInputType
                                              .numberWithOptions(decimal: true),
                                          inputFormatters: [
                                            FilteringTextInputFormatter.allow(
                                              RegExp(r'^\d*\.?\d*'),
                                            ),
                                          ],
                                          onChanged: (_) =>
                                              _onClearanceChanged(venue),
                                          style: BnzTypography.body(
                                            color: BnzColors.deepPlum,
                                          ).copyWith(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w700,
                                          ),
                                          decoration: const InputDecoration(
                                            border: InputBorder.none,
                                            isDense: true,
                                            contentPadding: EdgeInsets.zero,
                                          ),
                                        ),
                                      ),
                                      Text(
                                        unitStr,
                                        style: BnzTypography.caption(
                                          color: BnzColors.textMuted,
                                        ).copyWith(fontSize: 10.5),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],

                        // Overflow warning if configured seating exceeds venue
                        if (venue.layoutOverflowWarning != null) ...[
                          const SizedBox(height: 8),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 7,
                            ),
                            decoration: BoxDecoration(
                              color: BnzColors.errorSurface,
                              borderRadius: BorderRadius.circular(9),
                              border: Border.all(
                                color: BnzColors.errorCrimson
                                    .withValues(alpha: 0.6),
                              ),
                            ),
                            child: Text(
                              venue.layoutOverflowWarning!,
                              style: BnzTypography.caption(
                                color: BnzColors.errorCrimson,
                              ).copyWith(fontSize: 11),
                            ),
                          ),
                        ],

                        // Action row above canvas: Selected Item (- count + / Rotate)
                        if (selectedItem != null) ...[
                          const SizedBox(height: 8),
                          Builder(
                            builder: (_) {
                              final selectedCount =
                                  venue.countInfrastructureByType(
                                selectedItem.type,
                              );
                              String formatTitle() {
                                if (selectedItem.type == 'stage' ||
                                    selectedItem.type == 'counter') {
                                  final raw = selectedItem.label.trim();
                                  if (raw.isNotEmpty) return raw;
                                }
                                final base = switch (selectedItem.type) {
                                  'stage' => 'Stage',
                                  'door' => 'Door',
                                  'console' => 'Console',
                                  'counter' => 'Counter',
                                  _ => selectedItem.label,
                                };
                                if (selectedCount <= 1) return base;
                                final sameType = venue.infrastructure
                                    .where((i) => i.type == selectedItem.type)
                                    .toList();
                                final numIdx = sameType
                                    .indexWhere((i) => i.id == selectedItem.id);
                                return numIdx >= 0
                                    ? '$base ${numIdx + 1}'
                                    : base;
                              }
                              final selectedTitle = formatTitle();
                              return Row(
                                children: [
                                  Text(
                                    selectedTitle,
                                    style: BnzTypography.body(
                                      color: BnzColors.inkPrimary,
                                    ).copyWith(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const Spacer(),
                                  Container(
                                    height: 32,
                                    decoration: BoxDecoration(
                                      color: BnzColors.white,
                                      borderRadius: BorderRadius.circular(10),
                                      border: Border.all(
                                        color: const Color(0xFFE4DFE3),
                                      ),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        InkWell(
                                          onTap: () => _removeSelected(venue),
                                          borderRadius:
                                              const BorderRadius.horizontal(
                                            left: Radius.circular(9),
                                          ),
                                          child: const SizedBox(
                                            width: 32,
                                            height: 32,
                                            child: Icon(
                                              Icons.remove_rounded,
                                              size: 16,
                                              color: BnzColors.deepPlum,
                                            ),
                                          ),
                                        ),
                                        Container(
                                          constraints: const BoxConstraints(
                                            minWidth: 24,
                                          ),
                                          alignment: Alignment.center,
                                          child: Text(
                                            '$selectedCount',
                                            style: BnzTypography.body(
                                              color: BnzColors.inkPrimary,
                                            ).copyWith(
                                              fontSize: 13,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                        InkWell(
                                          onTap: () =>
                                              _addMoreOfSelected(venue),
                                          borderRadius:
                                              const BorderRadius.horizontal(
                                            right: Radius.circular(9),
                                          ),
                                          child: const SizedBox(
                                            width: 32,
                                            height: 32,
                                            child: Icon(
                                              Icons.add_rounded,
                                              size: 16,
                                              color: BnzColors.deepPlum,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  _rotateIconBtn(
                                    onTap: () => _rotateSelected(venue),
                                  ),
                                ],
                              );
                            },
                          ),
                        ] else if (selectedEl != null) ...[
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Text(
                                selectedEl.label,
                                style: BnzTypography.body(
                                  color: BnzColors.inkPrimary,
                                ).copyWith(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              const Spacer(),
                              _rotateIconBtn(
                                onTap: () => _rotateSelected(venue),
                              ),
                            ],
                          ),
                        ],

                        const SizedBox(height: 6),
                        VenueInteractiveCanvas(
                          venue: venue,
                          mode: VenueCanvasMode.infrastructureBase,
                          height: canvasHeight,
                          showZoomToolbar: false,
                          showCardBorder: false,
                          selectedInfraId: _selectedInfraId,
                          selectedElementId: _selectedElementId,
                          conflictElementIds: venue.detectPlacementConflicts(),
                          onSelectInfra: (id) {
                            setState(() {
                              _selectedInfraId = id;
                              if (id != null) {
                                _seatingActive = false;
                                _selectedElementId = null;
                              }
                              final picked = id == null
                                  ? null
                                  : venue.infrastructure
                                      .where((i) => i.id == id)
                                      .firstOrNull;
                              _syncDimensionControllers(venue, picked);
                            });
                          },
                          onSelectElement: (id) {
                            setState(() {
                              _selectedElementId = id;
                              if (id != null) _selectedInfraId = null;
                            });
                          },
                          onMoveInfra: (id, x, y) =>
                              _moveInfra(venue, id, x, y),
                          onMoveElement: (id, x, y) =>
                              _moveElement(venue, id, x, y),
                        ),
                        const SizedBox(height: 6),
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
                        const SizedBox(height: 12),
                        BnzCtaButton(
                          label: 'Confirm',
                          onPressed: () => _handleConfirm(venue),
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

  Widget _buildSeatingConfigPanel(VenueSeatingRecord venue) {
    final cfg = venue.seatingConfig;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF3F8),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Seating Type dropdown + live total seats pill
          Row(
            children: [
              Text(
                'Seating Type',
                style: BnzTypography.caption(color: const Color(0xFF3E3A3D))
                    .copyWith(fontSize: 11.5, fontWeight: FontWeight.w700),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: BnzDownwardDropdown<String>(
                  key: const ValueKey('venue_base_seating_type_dropdown'),
                  value: _seatingType,
                  height: 32,
                  borderRadius: 9,
                  borderColor: const Color(0xFFEAD7E3),
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  textStyle: BnzTypography.body(color: BnzColors.inkPrimary)
                      .copyWith(fontSize: 12.5, fontWeight: FontWeight.w600),
                  options: const [
                    BnzDropdownOption(value: 'Sofa', label: 'Sofa'),
                    BnzDropdownOption(
                      value: 'Round Table',
                      label: 'Round Table',
                    ),
                    BnzDropdownOption(value: 'Theatre', label: 'Theatre'),
                  ],
                  onChanged: (val) => setState(() => _seatingType = val),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(
                  color: BnzColors.white,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${cfg.totalCapacity} seats',
                  style: BnzTypography.caption(color: BnzColors.deepPlum)
                      .copyWith(fontSize: 11, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Dynamic Seating Type Controls
          if (_seatingType == 'Sofa') ...[
            Row(
              children: [
                Expanded(
                  child: _compactStepperBlock(
                    label: '2-Seater Sofa',
                    value: cfg.sofa2Qty,
                    onChanged: (v) {
                      setState(() {
                        cfg.sofa2Qty = v;
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _compactStepperBlock(
                    label: '3-Seater Sofa',
                    value: cfg.sofa3Qty,
                    onChanged: (v) {
                      setState(() {
                        cfg.sofa3Qty = v;
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            _inlineCountRow(
              label: 'Sofas per Row',
              controller: _sofasPerRowCtrl,
              onChanged: (v) {
                if (v < 1) return;
                setState(() {
                  cfg.sofasPerRow = v.clamp(1, 30);
                  _applySeatingChange(venue);
                });
              },
            ),
          ] else if (_seatingType == 'Round Table') ...[
            Row(
              children: [
                Expanded(
                  child: _compactStepperBlock(
                    label: 'Table of 4',
                    value: cfg.table4Qty,
                    compact: true,
                    onChanged: (v) {
                      setState(() {
                        cfg.table4Qty = v;
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: _compactStepperBlock(
                    label: 'Table of 6',
                    value: cfg.table6Qty,
                    compact: true,
                    onChanged: (v) {
                      setState(() {
                        cfg.table6Qty = v;
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: _compactStepperBlock(
                    label: 'Table of 8',
                    value: cfg.table8Qty,
                    compact: true,
                    onChanged: (v) {
                      setState(() {
                        cfg.table8Qty = v;
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            _inlineCountRow(
              label: 'Tables per Row',
              controller: _tablesPerRowCtrl,
              onChanged: (v) {
                if (v < 1) return;
                setState(() {
                  cfg.tablesPerRow = v.clamp(1, 30);
                  _applySeatingChange(venue);
                });
              },
            ),
          ] else ...[
            Row(
              children: [
                Expanded(
                  child: _dimInputColumn(
                    label: 'Chairs',
                    controller: _theatreChairsCtrl,
                    unitStr: '',
                    isInteger: true,
                    onChanged: () {
                      final v =
                          int.tryParse(_theatreChairsCtrl.text.trim()) ?? 0;
                      setState(() {
                        cfg.theatreChairQty = v.clamp(0, 5000);
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
                Container(
                  width: 1,
                  height: 36,
                  margin: const EdgeInsets.symmetric(horizontal: 10),
                  color: const Color(0xFFEAD7E3),
                ),
                Expanded(
                  child: _dimInputColumn(
                    label: 'Chairs per Row',
                    controller: _theatrePerRowCtrl,
                    unitStr: '',
                    isInteger: true,
                    onChanged: () {
                      final v = int.tryParse(_theatrePerRowCtrl.text.trim());
                      if (v == null || v < 1) return;
                      setState(() {
                        cfg.theatreChairsPerRow = v.clamp(1, 60);
                        _applySeatingChange(venue);
                      });
                    },
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _compactStepperBlock({
    required String label,
    required int value,
    required ValueChanged<int> onChanged,
    bool compact = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: BnzTypography.caption(color: const Color(0xFF3E3A3D)).copyWith(
            fontSize: compact ? 10.5 : 11,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 5),
        Container(
          height: 32,
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(9),
          ),
          child: Row(
            children: [
              InkWell(
                onTap: value > 0 ? () => onChanged(value - 1) : null,
                borderRadius:
                    const BorderRadius.horizontal(left: Radius.circular(9)),
                child: SizedBox(
                  width: compact ? 28 : 34,
                  height: 32,
                  child: Icon(
                    Icons.remove_rounded,
                    size: 15,
                    color: value > 0
                        ? BnzColors.deepPlum
                        : const Color(0xFFC5BEC3),
                  ),
                ),
              ),
              Expanded(
                child: Center(
                  child: Text(
                    '$value',
                    style: BnzTypography.body(color: BnzColors.inkPrimary)
                        .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              InkWell(
                onTap: () => onChanged(value + 1),
                borderRadius:
                    const BorderRadius.horizontal(right: Radius.circular(9)),
                child: SizedBox(
                  width: compact ? 28 : 34,
                  height: 32,
                  child: const Icon(
                    Icons.add_rounded,
                    size: 15,
                    color: BnzColors.deepPlum,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _inlineCountRow({
    required String label,
    required TextEditingController controller,
    required ValueChanged<int> onChanged,
  }) {
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: BnzTypography.caption(color: const Color(0xFF3E3A3D))
                .copyWith(fontSize: 11.5, fontWeight: FontWeight.w600),
          ),
        ),
        Container(
          width: 72,
          height: 30,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(8),
          ),
          child: TextField(
            controller: controller,
            textAlign: TextAlign.center,
            keyboardType: TextInputType.number,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            onChanged: (txt) {
              final v = int.tryParse(txt.trim());
              if (v != null) onChanged(v);
            },
            style: BnzTypography.body(color: BnzColors.inkPrimary)
                .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
            decoration: const InputDecoration(
              border: InputBorder.none,
              isDense: true,
              contentPadding: EdgeInsets.symmetric(vertical: 6),
            ),
          ),
        ),
      ],
    );
  }

  Widget _rotateIconBtn({required VoidCallback onTap}) {
    return Tooltip(
      message: 'Rotate',
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFFE4DFE3)),
          ),
          child: const Icon(
            Icons.rotate_right_rounded,
            size: 17,
            color: BnzColors.deepPlum,
          ),
        ),
      ),
    );
  }

  Widget _infraCard({
    required String type,
    required String label,
    required int count,
    required bool selected,
    required Color accent,
    required VoidCallback onTap,
    bool showBadgeAtOne = false,
  }) {
    final added = count > 0;
    final showBadge = showBadgeAtOne ? count > 0 : count > 1;
    final bgColor = selected ? accent.withValues(alpha: 0.10) : BnzColors.white;
    final borderColor = selected
        ? accent
        : added
            ? accent.withValues(alpha: 0.45)
            : const Color(0xFFE4DFE3);

    return Stack(
      clipBehavior: Clip.none,
      children: [
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(13),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 9),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(13),
              border: Border.all(
                color: borderColor,
                width: selected ? 1.6 : 1.0,
              ),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                SizedBox(
                  width: 30,
                  height: 27,
                  child: CustomPaint(
                    painter: _InfraIconPainter(type: type, color: accent),
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.badge(
                    color: selected ? accent : const Color(0xFF3E3A3D),
                  ).copyWith(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ),
        if (showBadge)
          Positioned(
            top: 3,
            right: 4,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 4.5, vertical: 1),
              decoration: BoxDecoration(
                color: accent,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '$count',
                style: const TextStyle(
                  fontSize: 9,
                  fontWeight: FontWeight.w700,
                  color: BnzColors.white,
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _dimInputColumn({
    required String label,
    required TextEditingController controller,
    required String unitStr,
    required VoidCallback onChanged,
    bool isInteger = false,
    bool enabled = true,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: BnzTypography.caption(
            color: enabled ? const Color(0xFF3E3A3D) : const Color(0xFFA8A3AA),
          ).copyWith(fontSize: 10.5, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 5),
        Container(
          height: 32,
          padding: const EdgeInsets.symmetric(horizontal: 8),
          decoration: BoxDecoration(
            color: enabled ? BnzColors.white : const Color(0xFFEEEBF0),
            borderRadius: BorderRadius.circular(9),
          ),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  enabled: enabled,
                  keyboardType: isInteger
                      ? TextInputType.number
                      : const TextInputType.numberWithOptions(decimal: true),
                  inputFormatters: [
                    isInteger
                        ? FilteringTextInputFormatter.digitsOnly
                        : FilteringTextInputFormatter.allow(
                            RegExp(r'^\d*\.?\d*'),
                          ),
                  ],
                  onChanged: enabled ? (_) => onChanged() : null,
                  style: BnzTypography.body(
                    color: enabled
                        ? BnzColors.inkPrimary
                        : const Color(0xFFA6A0A8),
                  ).copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
                  decoration: const InputDecoration(
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: EdgeInsets.zero,
                  ),
                ),
              ),
              if (unitStr.isNotEmpty)
                Text(
                  unitStr,
                  style: BnzTypography.caption(
                    color: enabled
                        ? BnzColors.textMuted
                        : const Color(0xFFB7B2BA),
                  ).copyWith(fontSize: 11),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _InfraIconPainter extends CustomPainter {
  const _InfraIconPainter({required this.type, required this.color});

  final String type;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    switch (type) {
      case 'stage':
        _paintStage(canvas, size, stroke);
        break;
      case 'door':
        _paintDoor(canvas, size, stroke);
        break;
      case 'console':
        _paintConsole(canvas, size, stroke);
        break;
      case 'counter':
        _paintCounter(canvas, size, stroke);
        break;
      case 'seating':
        _paintSeating(canvas, size, stroke);
        break;
    }
  }

  void _paintStage(Canvas canvas, Size size, Paint stroke) {
    final w = size.width;
    final h = size.height;
    final left = w * 0.12;
    final right = w * 0.88;
    final top = h * 0.08;
    final trussBottom = h * 0.34;
    final bottom = h * 0.92;

    final beamPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          color.withValues(alpha: 0.28),
          color.withValues(alpha: 0.0),
        ],
      ).createShader(Rect.fromLTWH(0, trussBottom, w, bottom - trussBottom));

    for (final cx in [w * 0.35, w * 0.65]) {
      final path = Path()
        ..moveTo(cx - 2.0, trussBottom + 4)
        ..lineTo(cx + 2.0, trussBottom + 4)
        ..lineTo(cx + 6.5, bottom)
        ..lineTo(cx - 6.5, bottom)
        ..close();
      canvas.drawPath(path, beamPaint);
    }

    canvas.drawLine(Offset(left, top), Offset(right, top), stroke);
    canvas.drawLine(
        Offset(left, trussBottom), Offset(right, trussBottom), stroke);
    canvas.drawLine(Offset(left, top), Offset(left, bottom), stroke);
    canvas.drawLine(Offset(right, top), Offset(right, bottom), stroke);

    final thin = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;
    final seg = (right - left) / 4;
    for (var i = 0; i < 4; i++) {
      final x0 = left + seg * i;
      final x1 = x0 + seg;
      if (i.isEven) {
        canvas.drawLine(Offset(x0, trussBottom), Offset(x1, top), thin);
      } else {
        canvas.drawLine(Offset(x0, top), Offset(x1, trussBottom), thin);
      }
    }

    final lampFill = Paint()..color = color;
    for (final cx in [w * 0.35, w * 0.65]) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(cx, trussBottom + 3.0),
            width: 4.0,
            height: 4.0,
          ),
          const Radius.circular(1.2),
        ),
        lampFill,
      );
    }
  }

  void _paintDoor(Canvas canvas, Size size, Paint stroke) {
    final w = size.width;
    final h = size.height;
    final doorPath = Path()
      ..moveTo(w * 0.24, h * 0.16)
      ..lineTo(w * 0.60, h * 0.08)
      ..lineTo(w * 0.60, h * 0.92)
      ..lineTo(w * 0.24, h * 0.84)
      ..close();
    canvas.drawPath(doorPath, stroke);

    final framePath = Path()
      ..moveTo(w * 0.60, h * 0.16)
      ..lineTo(w * 0.74, h * 0.16)
      ..lineTo(w * 0.74, h * 0.84)
      ..lineTo(w * 0.60, h * 0.84);
    canvas.drawPath(framePath, stroke);

    canvas.drawCircle(
      Offset(w * 0.50, h * 0.52),
      1.6,
      Paint()..color = color,
    );
  }

  void _paintConsole(Canvas canvas, Size size, Paint stroke) {
    final w = size.width;
    final h = size.height;
    final xs = [w * 0.28, w * 0.50, w * 0.72];
    final knobYs = [h * 0.36, h * 0.66, h * 0.30];
    const r = 2.9;

    for (var i = 0; i < 3; i++) {
      final x = xs[i];
      final ky = knobYs[i];
      canvas.drawLine(Offset(x, h * 0.10), Offset(x, ky - r), stroke);
      canvas.drawLine(Offset(x, ky + r), Offset(x, h * 0.90), stroke);
      canvas.drawCircle(Offset(x, ky), r, stroke);
    }
  }

  void _paintCounter(Canvas canvas, Size size, Paint stroke) {
    final w = size.width;
    final h = size.height;
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(w * 0.10, h * 0.18, w * 0.90, h * 0.36),
        const Radius.circular(2.5),
      ),
      stroke,
    );
    canvas.drawRect(
      Rect.fromLTRB(w * 0.16, h * 0.36, w * 0.84, h * 0.78),
      stroke,
    );
    canvas.drawLine(
        Offset(w * 0.16, h * 0.78), Offset(w * 0.16, h * 0.88), stroke);
    canvas.drawLine(
        Offset(w * 0.84, h * 0.78), Offset(w * 0.84, h * 0.88), stroke);
  }

  void _paintSeating(Canvas canvas, Size size, Paint stroke) {
    final w = size.width;
    final h = size.height;
    // Crisp sofa / lounge seating icon
    canvas.drawRRect(
      RRect.fromRectAndCorners(
        Rect.fromLTRB(w * 0.18, h * 0.18, w * 0.82, h * 0.54),
        topLeft: const Radius.circular(4),
        topRight: const Radius.circular(4),
      ),
      stroke,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(w * 0.08, h * 0.42, w * 0.22, h * 0.78),
        const Radius.circular(2.5),
      ),
      stroke,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(w * 0.78, h * 0.42, w * 0.92, h * 0.78),
        const Radius.circular(2.5),
      ),
      stroke,
    );
    canvas.drawLine(
        Offset(w * 0.22, h * 0.56), Offset(w * 0.78, h * 0.56), stroke);
    canvas.drawLine(
        Offset(w * 0.22, h * 0.78), Offset(w * 0.78, h * 0.78), stroke);
    canvas.drawLine(
        Offset(w * 0.18, h * 0.78), Offset(w * 0.18, h * 0.88), stroke);
    canvas.drawLine(
        Offset(w * 0.82, h * 0.78), Offset(w * 0.82, h * 0.88), stroke);
  }

  @override
  bool shouldRepaint(covariant _InfraIconPainter oldDelegate) =>
      oldDelegate.type != type || oldDelegate.color != color;
}
