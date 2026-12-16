import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';
import 'venue_canvas_painter.dart';

/// Figma Section 2459:23072 — Venue Planner (4 tabs: Venue | Elements | Aisles | Seating).
/// Supports Feet (ft) <-> Metres (m) live conversion, 18 Element presets + Custom element,
/// 5 Aisle reservations, and Sofa / Theatre / Round Tables (4, 6, 8 chairs).
class VenuePlannerScreen extends StatefulWidget {
  const VenuePlannerScreen({super.key, this.venueId});

  final String? venueId;

  @override
  State<VenuePlannerScreen> createState() => _VenuePlannerScreenState();
}

class _VenuePlannerScreenState extends State<VenuePlannerScreen> {
  int _tab = 0; // 0 = Venue, 1 = Elements, 2 = Aisles, 3 = Seating
  bool _init = false;
  late VenuePlanModel _draft;
  late TextEditingController _nameCtrl;
  late TextEditingController _lenCtrl;
  late TextEditingController _widCtrl;
  late TextEditingController _ceilCtrl;

  static const Map<String, (double, double)> _elementPresets = {
    // Fixtures
    'Gate': (10, 3),
    'Exit': (12, 8),
    'Pillar': (3, 3),
    'Restroom': (12, 8),
    // Corporate
    'Stage': (36, 12),
    'Green Room': (14, 12),
    'LED Wall': (12, 8),
    'Lectern': (12, 8),
    'Registration Desk': (12, 8),
    'AV Console': (12, 8),
    'Sponsor Booth': (12, 8),
    // Family
    'Mandap': (12, 8),
    'Buffet': (12, 8),
    'Bar Station': (12, 6),
    'Photo Booth': (12, 8),
    'Gift Table': (12, 8),
  };

  static const Map<String, (double, double)> _aislePresets = {
    'In front of stage': (84, 6),
    'Left pillar side': (6, 52),
    'Right pillar side': (6, 52),
    'Back pillar side': (84, 6),
    'Centre aisle': (6, 52),
  };

  static const Map<String, (double, double)> _seatingPresets = {
    'Sofa': (32, 10),
    'Theatre': (48, 30),
    'Round Tables': (38, 22),
  };

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    final existing = widget.venueId != null
        ? store.venues.firstWhere(
            (v) => v.id == widget.venueId,
            orElse: () => store.venues.first,
          )
        : null;
    _draft = existing != null
        ? VenuePlanModel.fromJson(existing.toJson())
        : VenuePlanModel(
            id: 'vn_plan_${DateTime.now().millisecondsSinceEpoch}',
            name: 'Grand Ballroom',
            eventName: store.events.first.name,
            unit: 'ft',
            lengthFt: 120,
            widthFt: 80,
            ceilingHeightFt: 18,
          );
    _nameCtrl = TextEditingController(text: _draft.name);
    _lenCtrl = TextEditingController(text: _displayNum(_draft.lengthFt));
    _widCtrl = TextEditingController(text: _displayNum(_draft.widthFt));
    _ceilCtrl = TextEditingController(
      text: _draft.ceilingHeightFt != null
          ? _displayNum(_draft.ceilingHeightFt!)
          : '',
    );
    _init = true;
  }

  String _displayNum(double ft) {
    if (_draft.unit == 'm') {
      return (ft * 0.3048).toStringAsFixed(2);
    }
    return ft.toStringAsFixed(0);
  }

  void _switchUnit(String newUnit) {
    if (_draft.unit == newUnit) return;
    setState(() {
      _draft.unit = newUnit;
      _lenCtrl.text = _displayNum(_draft.lengthFt);
      _widCtrl.text = _displayNum(_draft.widthFt);
      if (_draft.ceilingHeightFt != null) {
        _ceilCtrl.text = _displayNum(_draft.ceilingHeightFt!);
      }
    });
  }

  void _syncDimensions() {
    final factor = _draft.unit == 'm' ? (1 / 0.3048) : 1.0;
    final l = double.tryParse(_lenCtrl.text);
    final w = double.tryParse(_widCtrl.text);
    final c = double.tryParse(_ceilCtrl.text);
    setState(() {
      _draft.name = _nameCtrl.text.trim().isEmpty
          ? 'Grand Ballroom'
          : _nameCtrl.text.trim();
      if (l != null && l > 0) _draft.lengthFt = l * factor;
      if (w != null && w > 0) _draft.widthFt = w * factor;
      _draft.ceilingHeightFt = c != null && c > 0 ? c * factor : null;
    });
  }

  void _toggleItem(String name, String kind, double w, double d) {
    setState(() {
      final idx = _draft.items.indexWhere((i) => i.name == name && i.kind == kind);
      if (idx != -1) {
        _draft.items.removeAt(idx);
      } else {
        _draft.items.add(VenueItemModel(
          name: name,
          kind: kind,
          widthFt: w,
          depthFt: d,
        ));
      }
    });
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _lenCtrl.dispose();
    _widCtrl.dispose();
    _ceilCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final areaLabel = _draft.unit == 'm'
        ? '${(_draft.totalSqFt * 0.092903).toStringAsFixed(0)} m²'
        : '${_draft.totalSqFt.toStringAsFixed(0)} sq ft';
    final freeLabel = _draft.unit == 'm'
        ? '${(_draft.freeSqFt * 0.092903).toStringAsFixed(0)} m²'
        : _draft.freeSqFt.toStringAsFixed(0);

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Venue'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Venue Planner',
                            style: BnzTypography.screenHeading()),
                        Text(
                          'BNZ ONE',
                          style: BnzTypography.badge(color: BnzColors.deepPlum),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    // 4-tab segmented control
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: BnzColors.trackTint,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: ['Venue', 'Elements', 'Aisles', 'Seating']
                            .asMap()
                            .entries
                            .map((entry) {
                          final active = _tab == entry.key;
                          return Expanded(
                            child: GestureDetector(
                              onTap: () => setState(() => _tab = entry.key),
                              child: Container(
                                height: 34,
                                decoration: BoxDecoration(
                                  color: active
                                      ? BnzColors.white
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  entry.value,
                                  style: BnzTypography.badge(
                                    color: active
                                        ? BnzColors.deepPlum
                                        : BnzColors.inkPrimary,
                                  ),
                                ),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                    const SizedBox(height: 14),
                    if (_tab == 0) _buildVenueSetupCard(),
                    if (_tab == 1) _buildElementsCard(),
                    if (_tab == 2) _buildAislesCard(),
                    if (_tab == 3) _buildSeatingCard(store),
                    const SizedBox(height: 14),
                    // Live 2D Floorplan Preview card (matches screenshot 11_venue_planner.png)
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_draft.name, style: BnzTypography.cardTitle()),
                          const SizedBox(height: 10),
                          VenueFloorplanView(plan: _draft, height: 185),
                          const SizedBox(height: 12),
                          Wrap(
                            spacing: 16,
                            runSpacing: 6,
                            children: [
                              Text('Total $areaLabel',
                                  style: BnzTypography.badge(
                                      color: BnzColors.inkPrimary)),
                              Text('Elements ${_draft.elementCount}',
                                  style: BnzTypography.subtitle()),
                              Text('Aisles ${_draft.aisleCount}',
                                  style: BnzTypography.subtitle()),
                              Text('Seating ${_draft.seatingCount}',
                                  style: BnzTypography.subtitle()),
                              Text('Free $freeLabel',
                                  style: BnzTypography.subtitle()),
                              Text('Planned seats ${_draft.plannedSeats}',
                                  style: BnzTypography.subtitle()),
                              if (_draft.ceilingHeightFt != null)
                                Text(
                                  'Ceiling ${_displayNum(_draft.ceilingHeightFt!)} ${_draft.unit}',
                                  style: BnzTypography.subtitle(),
                                ),
                            ],
                          ),
                        ],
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

  Widget _buildVenueSetupCard() {
    return BnzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Venue details', style: BnzTypography.cardTitle()),
          const SizedBox(height: 10),
          Text('Venue name or space type', style: BnzTypography.caption()),
          const SizedBox(height: 4),
          TextField(
            controller: _nameCtrl,
            onChanged: (_) => _syncDimensions(),
            decoration: _boxInputDecoration(),
          ),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Unit', style: BnzTypography.caption()),
                  const SizedBox(height: 4),
                  BnzDownwardDropdown<String>(
                    value: _draft.unit,
                    height: 38,
                    borderRadius: 8,
                    expandTrigger: false,
                    minMenuWidth: 112,
                    options: const [
                      BnzDropdownOption(value: 'ft', label: 'ft'),
                      BnzDropdownOption(value: 'm', label: 'Metres (m)'),
                    ],
                    onChanged: _switchUnit,
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Length', style: BnzTypography.caption()),
                    const SizedBox(height: 4),
                    TextField(
                      controller: _lenCtrl,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => _syncDimensions(),
                      decoration: _boxInputDecoration(),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Width', style: BnzTypography.caption()),
                    const SizedBox(height: 4),
                    TextField(
                      controller: _widCtrl,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => _syncDimensions(),
                      decoration: _boxInputDecoration(),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Ceiling height', style: BnzTypography.caption()),
                    const SizedBox(height: 4),
                    TextField(
                      controller: _ceilCtrl,
                      keyboardType: TextInputType.number,
                      onChanged: (_) => _syncDimensions(),
                      decoration: _boxInputDecoration(),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text('Leave ceiling height blank for an open ground.',
              style: BnzTypography.caption()),
          const SizedBox(height: 12),
          Align(
            alignment: Alignment.centerRight,
            child: BnzPlumButton(
              label: 'Continue to Elements',
              onPressed: () => setState(() => _tab = 1),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildElementsCard() {
    return BnzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Add elements', style: BnzTypography.cardTitle()),
          const SizedBox(height: 10),
          _chipGroup('Fixtures', ['Gate', 'Exit', 'Pillar', 'Restroom']),
          const SizedBox(height: 10),
          _chipGroup('Corporate', [
            'Stage',
            'Green Room',
            'LED Wall',
            'Lectern',
            'Registration Desk',
            'AV Console',
            'Sponsor Booth',
          ]),
          const SizedBox(height: 10),
          _chipGroup('Family', [
            'Mandap',
            'Buffet',
            'Bar Station',
            'Photo Booth',
            'Gift Table',
          ]),
          const SizedBox(height: 10),
          BnzOutlineButton(
            label: '+ Create element',
            onPressed: () => _toggleItem('Custom element', 'element', 12, 8),
          ),
          const SizedBox(height: 10),
          for (final item
              in _draft.items.where((i) => i.kind == 'element').toList())
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '${item.name} · ${item.widthFt.round()} × ${item.depthFt.round()} ft',
                    style: BnzTypography.subtitle(),
                  ),
                  GestureDetector(
                    onTap: () => setState(() {
                      item.positionIndex = item.positionIndex == 0 ? 1 : 0;
                    }),
                    child: Text('Flip Pos', style: BnzTypography.badge()),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _chipGroup(String title, List<String> names) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: BnzTypography.caption()),
        const SizedBox(height: 6),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: names.map((name) {
            final preset = _elementPresets[name] ?? (12.0, 8.0);
            final selected = _draft.items
                .any((i) => i.name == name && i.kind == 'element');
            return FilterChip(
              label: Text(name),
              selected: selected,
              selectedColor: BnzColors.surfaceLavender,
              labelStyle: BnzTypography.caption(
                color: selected ? BnzColors.deepPlum : BnzColors.inkPrimary,
              ),
              onSelected: (_) =>
                  _toggleItem(name, 'element', preset.$1, preset.$2),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildAislesCard() {
    return BnzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Reserve aisles', style: BnzTypography.cardTitle()),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: _aislePresets.entries.map((e) {
              final selected = _draft.items
                  .any((i) => i.name == e.key && i.kind == 'aisle');
              return FilterChip(
                label: Text(e.key),
                selected: selected,
                selectedColor: BnzColors.surfaceLavender,
                labelStyle: BnzTypography.caption(
                  color: selected ? BnzColors.deepPlum : BnzColors.inkPrimary,
                ),
                onSelected: (_) =>
                    _toggleItem(e.key, 'aisle', e.value.$1, e.value.$2),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildSeatingCard(dynamic store) {
    final roundTable = _draft.items.where((i) => i.name == 'Round Tables');
    return BnzCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Add seating zones', style: BnzTypography.cardTitle()),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: _seatingPresets.entries.map((e) {
              final selected = _draft.items
                  .any((i) => i.name == e.key && i.kind == 'seating');
              return FilterChip(
                label: Text(e.key),
                selected: selected,
                selectedColor: BnzColors.surfaceLavender,
                labelStyle: BnzTypography.badge(
                  color: selected ? BnzColors.deepPlum : BnzColors.inkPrimary,
                ),
                onSelected: (_) =>
                    _toggleItem(e.key, 'seating', e.value.$1, e.value.$2),
              );
            }).toList(),
          ),
          if (roundTable.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text('Chairs per Round Table (stage-facing side open)',
                style: BnzTypography.caption()),
            const SizedBox(height: 6),
            Row(
              children: [4, 6, 8].map((count) {
                final active = roundTable.first.chairsPerTable == count;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text('$count chairs'),
                    selected: active,
                    selectedColor: BnzColors.surfaceLavender,
                    onSelected: (_) => setState(
                        () => roundTable.first.chairsPerTable = count),
                  ),
                );
              }).toList(),
            ),
          ],
          const SizedBox(height: 14),
          BnzPlumButton(
            label: 'Create',
            fullWidth: true,
            onPressed: () {
              BnzStoreProvider.of(context).saveVenuePlan(_draft);
              showBnzToast(context, 'Venue plan saved');
              Navigator.of(context)
                  .pushReplacementNamed(AppRoutes.venueDirectory);
            },
          ),
        ],
      ),
    );
  }

  InputDecoration _boxInputDecoration() {
    return InputDecoration(
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: BnzColors.borderDefault),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: BnzColors.borderDefault),
      ),
    );
  }
}
