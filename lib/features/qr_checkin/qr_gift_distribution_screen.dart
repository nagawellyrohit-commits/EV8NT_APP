import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

enum _GiftStep { selectEvent, scanGuest, guestDetails, scanGift, confirmed }

/// Journey 02 — High-Volume Gift Distribution QR Scanner Flow:
/// Select Client -> Select Event -> Scan Guest Registration QR -> Guest Details
/// -> Scan Gift QR -> Distribution Confirmation -> Auto-return to Guest Scanner
/// (retaining selected Client, Event & Gift Distribution mode).
class QrGiftDistributionScreen extends StatefulWidget {
  const QrGiftDistributionScreen({super.key});

  @override
  State<QrGiftDistributionScreen> createState() =>
      _QrGiftDistributionScreenState();
}

class _QrGiftDistributionScreenState extends State<QrGiftDistributionScreen> {
  _GiftStep _step = _GiftStep.selectEvent;
  String? _selectedClient;
  String? _selectedEventId;
  GuestModel? _scannedGuest;
  GiftDistributionRecord? _lastConfirmation;
  String? _scanError;
  bool _allowDuplicateOverride = false;
  int _sampleGiftCounter = 1;
  Timer? _autoReturnTimer;
  bool _hasSearchedGuest = false;
  List<GuestModel> _searchMatches = const [];

  final TextEditingController _guestSearchCtrl = TextEditingController();
  final TextEditingController _giftQrCtrl = TextEditingController();

  @override
  void dispose() {
    _autoReturnTimer?.cancel();
    _guestSearchCtrl.dispose();
    _giftQrCtrl.dispose();
    super.dispose();
  }

  void _runGuestSearch(EventModel? selectedEvent) {
    if (selectedEvent == null) return;
    final raw = _guestSearchCtrl.text.trim();
    if (raw.isEmpty) {
      setState(() {
        _hasSearchedGuest = false;
        _searchMatches = const [];
        _scanError = null;
      });
      return;
    }
    // If operator entered/pasted a Guest Registration QR payload directly
    if (raw.toLowerCase().startsWith('bnzone://guest/') ||
        raw.toLowerCase().startsWith('guest:')) {
      handleGuestQrPayload(raw);
      return;
    }

    final store = BnzStoreProvider.of(context);
    final matches = store.searchEventGuestsForGift(
      query: raw,
      clientName: selectedEvent.clientName,
      eventName: selectedEvent.name,
    );
    setState(() {
      _hasSearchedGuest = true;
      _searchMatches = matches;
      _scanError = null;
    });
  }

  /// Processes a scanned Guest Registration QR payload (same QR as Guest Entry).
  /// Validates against the selected event and NEVER alters Guest Entry status.
  void handleGuestQrPayload(String payload) {
    final eventId = _selectedEventId;
    if (eventId == null) return;
    final store = BnzStoreProvider.of(context);
    final res = store.resolveGuestFromRegistrationQr(
      rawPayload: payload,
      eventId: eventId,
    );
    if (res.guest == null) {
      setState(() => _scanError = res.error ?? 'Invalid Guest Registration QR.');
      return;
    }
    setState(() {
      _scannedGuest = res.guest;
      _scanError = null;
      _allowDuplicateOverride = false;
      _hasSearchedGuest = false;
      _searchMatches = const [];
      _guestSearchCtrl.clear();
      _step = _GiftStep.guestDetails;
    });
  }

  /// Processes a scanned physical Gift QR payload for the active guest & event.
  void handleGiftQrPayload(String payload) {
    final eventId = _selectedEventId;
    final guest = _scannedGuest;
    if (eventId == null || guest == null) return;

    final store = BnzStoreProvider.of(context);
    final res = store.distributeGiftToGuest(
      guestId: guest.id,
      eventId: eventId,
      rawGiftQr: payload,
      allowAuthorizedDuplicate: _allowDuplicateOverride,
    );
    if (!res.ok || res.record == null) {
      setState(() => _scanError = res.error ?? 'Invalid Gift QR.');
      return;
    }

    _autoReturnTimer?.cancel();
    setState(() {
      _lastConfirmation = res.record;
      _scanError = null;
      _allowDuplicateOverride = false;
      _giftQrCtrl.clear();
      _sampleGiftCounter++;
      _step = _GiftStep.confirmed;
    });

    // Brief confirmation then automatically return to Guest Scanner retaining Client & Event
    _autoReturnTimer = Timer(const Duration(milliseconds: 1600), () {
      if (!mounted) return;
      _returnToGuestScanner();
    });
  }

  void _returnToGuestScanner() {
    _autoReturnTimer?.cancel();
    setState(() {
      _scannedGuest = null;
      _lastConfirmation = null;
      _scanError = null;
      _allowDuplicateOverride = false;
      _hasSearchedGuest = false;
      _searchMatches = const [];
      _guestSearchCtrl.clear();
      _step = _GiftStep.scanGuest;
    });
  }

  String _nextSampleGiftCode(String eventId) {
    final store = BnzStoreProvider.of(context);
    while (true) {
      final candidate =
          'GIFT-2027-${_sampleGiftCounter.toString().padLeft(3, '0')}';
      if (store.giftDistributionByGiftId(candidate) == null) {
        return 'bnzone://gift/$eventId/$candidate';
      }
      _sampleGiftCounter++;
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final clients = store.scopedClients.map((c) => c.companyName).toList();
    if (_selectedClient == null && clients.isNotEmpty) {
      _selectedClient = clients.first;
    }
    final clientEvents = store.scopedEvents
        .where((e) => _selectedClient == null || e.clientName == _selectedClient)
        .toList();
    final selectableEvents =
        clientEvents.isNotEmpty ? clientEvents : store.scopedEvents;
    if ((_selectedEventId == null ||
            !selectableEvents.any((e) => e.id == _selectedEventId)) &&
        selectableEvents.isNotEmpty) {
      _selectedEventId = selectableEvents.first.id;
    }

    final selectedEvent = selectableEvents
        .where((e) => e.id == _selectedEventId)
        .firstOrNull;

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Gift Distribution',
              onBack: () {
                if (_step == _GiftStep.scanGift) {
                  setState(() {
                    _scanError = null;
                    _step = _GiftStep.guestDetails;
                  });
                } else if (_step == _GiftStep.guestDetails ||
                    _step == _GiftStep.confirmed) {
                  _returnToGuestScanner();
                } else {
                  Navigator.of(context).pop();
                }
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
                child: switch (_step) {
                  _GiftStep.selectEvent => _buildSelectEventStep(
                      clients: clients,
                      events: selectableEvents,
                      selectedEvent: selectedEvent,
                    ),
                  _GiftStep.scanGuest => _buildScanGuestStep(
                      context,
                      selectedEvent: selectedEvent,
                    ),
                  _GiftStep.guestDetails => _buildGuestDetailsStep(
                      context,
                      selectedEvent: selectedEvent,
                    ),
                  _GiftStep.scanGift => _buildScanGiftStep(
                      context,
                      selectedEvent: selectedEvent,
                    ),
                  _GiftStep.confirmed => _buildConfirmedStep(),
                },
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.events),
          ],
        ),
      ),
    );
  }

  Widget _buildContextBar(EventModel? selectedEvent) {
    if (selectedEvent == null) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: const Color(0xFFFAF5F8),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: BnzColors.borderSoftPlum),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.card_giftcard_rounded,
            size: 16,
            color: BnzColors.primaryMagenta,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  selectedEvent.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.fieldLabel().copyWith(fontSize: 12.5),
                ),
                Text(
                  '${selectedEvent.clientName} · Gift Distribution Mode',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(),
                ),
              ],
            ),
          ),
          GestureDetector(
            key: const ValueKey('gift_change_event_btn'),
            onTap: () => setState(() {
              _scanError = null;
              _step = _GiftStep.selectEvent;
            }),
            child: Text(
              'Change',
              style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                  .copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSelectEventStep({
    required List<String> clients,
    required List<EventModel> events,
    required EventModel? selectedEvent,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Select Client & Event',
          style: GoogleFonts.dmSans(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: BnzColors.inkPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Choose once — your selection stays active for continuous guest scanning.',
          style: BnzTypography.subtitle(),
        ),
        const SizedBox(height: 18),
        Text('Client*', style: BnzTypography.fieldLabel()),
        const SizedBox(height: 6),
        if (clients.isNotEmpty)
          BnzDownwardDropdown<String>(
            value: _selectedClient ?? clients.first,
            height: 46,
            borderRadius: 12,
            borderColor: const Color(0xFFE6DFE4),
            options: [
              for (final c in clients)
                BnzDropdownOption<String>(value: c, label: c),
            ],
            onChanged: (v) => setState(() {
              _selectedClient = v;
              _selectedEventId = null;
            }),
          ),
        const SizedBox(height: 14),
        Text('Event*', style: BnzTypography.fieldLabel()),
        const SizedBox(height: 6),
        if (events.isNotEmpty && selectedEvent != null)
          BnzDownwardDropdown<String>(
            value: selectedEvent.id,
            height: 46,
            borderRadius: 12,
            borderColor: const Color(0xFFE6DFE4),
            options: [
              for (final e in events)
                BnzDropdownOption<String>(value: e.id, label: e.name),
            ],
            onChanged: (v) => setState(() => _selectedEventId = v),
          ),
        const SizedBox(height: 24),
        BnzCtaButton(
          key: const ValueKey('gift_start_scanner_btn'),
          label: 'Open Guest Scanner',
          enabled: selectedEvent != null,
          onPressed: () {
            if (selectedEvent == null) return;
            setState(() {
              _scanError = null;
              _step = _GiftStep.scanGuest;
            });
          },
        ),
      ],
    );
  }

  Widget _buildScanGuestStep(
    BuildContext context, {
    required EventModel? selectedEvent,
  }) {
    final store = BnzStoreProvider.of(context);
    final nextPending = selectedEvent == null
        ? null
        : store.guests
            .where((g) =>
                g.eventName.trim().toLowerCase() ==
                    selectedEvent.name.trim().toLowerCase() &&
                (g.clientName.trim().isEmpty ||
                    g.clientName.trim().toLowerCase() ==
                        selectedEvent.clientName.trim().toLowerCase()) &&
                store.giftDistributionForGuest(
                      guestId: g.id,
                      eventId: selectedEvent.id,
                    ) ==
                    null)
            .firstOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildContextBar(selectedEvent),
        const SizedBox(height: 16),

        // Top clean Search bar with search icon + Search button
        Row(
          children: [
            Expanded(
              child: TextField(
                key: const ValueKey('gift_guest_search_input'),
                controller: _guestSearchCtrl,
                textInputAction: TextInputAction.search,
                style: BnzTypography.body().copyWith(fontSize: 13),
                onSubmitted: (_) => _runGuestSearch(selectedEvent),
                onChanged: (v) {
                  if (v.trim().isEmpty && _hasSearchedGuest) {
                    setState(() {
                      _hasSearchedGuest = false;
                      _searchMatches = const [];
                    });
                  }
                },
                decoration: InputDecoration(
                  hintText: 'Guest ID, Name or Mobile',
                  hintStyle: BnzTypography.subtitle().copyWith(fontSize: 12.5),
                  prefixIcon: const Icon(
                    Icons.search_rounded,
                    size: 19,
                    color: BnzColors.primaryMagenta,
                  ),
                  suffixIcon: _guestSearchCtrl.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(
                            Icons.close_rounded,
                            size: 17,
                            color: BnzColors.textSecondary,
                          ),
                          onPressed: () {
                            _guestSearchCtrl.clear();
                            setState(() {
                              _hasSearchedGuest = false;
                              _searchMatches = const [];
                              _scanError = null;
                            });
                          },
                        )
                      : null,
                  isDense: true,
                  filled: true,
                  fillColor: BnzColors.white,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 11,
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(
                      color: BnzColors.primaryMagenta,
                      width: 1.3,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              key: const ValueKey('gift_guest_search_btn'),
              onTap: () => _runGuestSearch(selectedEvent),
              borderRadius: BorderRadius.circular(12),
              child: Container(
                height: 44,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: BoxDecoration(
                  gradient: BnzColors.buttonHorizontalGradient,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: BnzColors.subtleShadow,
                ),
                alignment: Alignment.center,
                child: Text(
                  'Search',
                  style: GoogleFonts.dmSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: BnzColors.white,
                  ),
                ),
              ),
            ),
          ],
        ),

        // Search results (strictly scoped to selected Client + Event)
        if (_hasSearchedGuest) ...[
          const SizedBox(height: 12),
          if (_searchMatches.isEmpty)
            Container(
              key: const ValueKey('gift_no_guest_found'),
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
              decoration: BoxDecoration(
                color: BnzColors.surfaceMuted,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: BnzColors.borderCard),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.person_search_outlined,
                    size: 19,
                    color: BnzColors.textSecondary,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'No guest found for ${selectedEvent?.name ?? 'this event'}.',
                      style: BnzTypography.subtitle(),
                    ),
                  ),
                ],
              ),
            )
          else
            for (final g in _searchMatches) ...[
              Builder(
                builder: (_) {
                  final existing = selectedEvent == null
                      ? null
                      : store.giftDistributionForGuest(
                          guestId: g.id,
                          eventId: selectedEvent.id,
                        );
                  return BnzCard(
                    key: ValueKey('gift_search_result_${g.id}'),
                    onTap: () => handleGuestQrPayload('bnzone://guest/${g.id}'),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                g.fullName,
                                style: BnzTypography.cardTitle(),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${g.id} · ${g.category} · ${g.mobile}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: BnzTypography.caption(),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        BnzStatusPill(
                          label: existing != null ? 'Distributed' : 'Pending',
                          backgroundColor: existing != null
                              ? BnzColors.successSurface
                              : BnzColors.surfaceBlush,
                          textColor: existing != null
                              ? BnzColors.successGreen
                              : BnzColors.primaryMagenta,
                        ),
                      ],
                    ),
                  );
                },
              ),
              const SizedBox(height: 8),
            ],
        ],

        const SizedBox(height: 18),

        // Clean Scanner Frame ONLY (tapping simulates scanning the next guest pass on web)
        GestureDetector(
          key: const ValueKey('gift_guest_scanner_frame'),
          onTap: nextPending != null
              ? () => handleGuestQrPayload('bnzone://guest/${nextPending.id}')
              : null,
          child: Container(
            height: 240,
            width: double.infinity,
            decoration: BoxDecoration(
              color: BnzColors.headerBackdrop,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: BnzColors.primaryMagenta, width: 1.5),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 126,
                  height: 126,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: BnzColors.white, width: 2),
                  ),
                  child: const Icon(
                    Icons.qr_code_scanner_rounded,
                    color: BnzColors.white,
                    size: 72,
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'Scan Guest Registration QR',
                  style: GoogleFonts.dmSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w600,
                    color: BnzColors.white,
                  ),
                ),
              ],
            ),
          ),
        ),

        if (_scanError != null) ...[
          const SizedBox(height: 12),
          _errorBanner(_scanError!),
        ],
      ],
    );
  }

  Widget _buildGuestDetailsStep(
    BuildContext context, {
    required EventModel? selectedEvent,
  }) {
    final store = BnzStoreProvider.of(context);
    final guest = _scannedGuest;
    if (guest == null || selectedEvent == null) {
      return const SizedBox.shrink();
    }

    final existingGift = store.giftDistributionForGuest(
      guestId: guest.id,
      eventId: selectedEvent.id,
    );
    final publishedSeat = store.publishedSeatingForGuest(
      guest.id,
      eventName: guest.eventName,
    );
    final seatAllocation = publishedSeat != null
        ? '${publishedSeat.guestFacingLabel} · ${publishedSeat.venue.name}'
        : (guest.seatTable.isNotEmpty || guest.seatNumber.isNotEmpty)
            ? 'Table ${guest.seatTable} · ${guest.seatNumber}'
            : 'Unallocated';

    final alreadyDistributed = existingGift != null;
    final canOverride = alreadyDistributed && store.activePermissions.isAdmin;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildContextBar(selectedEvent),
        const SizedBox(height: 16),
        Text(
          'Guest Details',
          style: GoogleFonts.dmSans(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: BnzColors.inkPrimary,
          ),
        ),
        const SizedBox(height: 12),
        BnzCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _detailRow('Guest Name', guest.fullName, boldValue: true),
              const Divider(height: 18, color: Color(0xFFF0EAF0)),
              _detailRow('Guest ID', guest.id),
              const Divider(height: 18, color: Color(0xFFF0EAF0)),
              _detailRow('Guest Category', guest.category),
              const Divider(height: 18, color: Color(0xFFF0EAF0)),
              _detailRow('Seat Allocation', seatAllocation),
              const Divider(height: 18, color: Color(0xFFF0EAF0)),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      'Gift Distribution Status',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BnzTypography.caption(),
                    ),
                  ),
                  const SizedBox(width: 8),
                  BnzStatusPill(
                    key: const ValueKey('gift_guest_status_pill'),
                    label: alreadyDistributed ? 'Distributed' : 'Pending',
                    backgroundColor: alreadyDistributed
                        ? BnzColors.successSurface
                        : BnzColors.surfaceBlush,
                    textColor: alreadyDistributed
                        ? BnzColors.successGreen
                        : BnzColors.primaryMagenta,
                  ),
                ],
              ),
              if (alreadyDistributed) ...[
                const SizedBox(height: 10),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: BnzColors.successSurface,
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Text(
                    'Gift ID: ${existingGift.giftId}\nDistributed on ${existingGift.distributedAtLabel} by ${existingGift.distributedByName}',
                    style: BnzTypography.caption(color: BnzColors.successGreen)
                        .copyWith(fontWeight: FontWeight.w600, height: 1.4),
                  ),
                ),
              ],
            ],
          ),
        ),
        if (alreadyDistributed) ...[
          const SizedBox(height: 12),
          _errorBanner(
            'Gift already distributed to ${guest.fullName}. Duplicate distribution is blocked unless explicitly authorised.',
          ),
          if (canOverride) ...[
            const SizedBox(height: 8),
            Material(
              type: MaterialType.transparency,
              child: CheckboxListTile(
                key: const ValueKey('gift_duplicate_override_checkbox'),
                contentPadding: EdgeInsets.zero,
                dense: true,
                controlAffinity: ListTileControlAffinity.leading,
                activeColor: BnzColors.primaryMagenta,
                value: _allowDuplicateOverride,
                onChanged: (v) =>
                    setState(() => _allowDuplicateOverride = v ?? false),
                title: Text(
                  'Authorise replacement / duplicate gift (Admin override)',
                  style: BnzTypography.caption(color: BnzColors.inkPrimary),
                ),
              ),
            ),
          ],
        ],
        const SizedBox(height: 22),
        if (!alreadyDistributed || _allowDuplicateOverride)
          BnzCtaButton(
            key: const ValueKey('gift_scan_gift_btn'),
            label: 'Scan Gift',
            onPressed: () => setState(() {
              _scanError = null;
              _step = _GiftStep.scanGift;
            }),
          )
        else
          BnzOutlineButton(
            key: const ValueKey('gift_back_to_guest_scanner_btn'),
            label: 'Scan Next Guest',
            fullWidth: true,
            onPressed: _returnToGuestScanner,
          ),
      ],
    );
  }

  Widget _buildScanGiftStep(
    BuildContext context, {
    required EventModel? selectedEvent,
  }) {
    final guest = _scannedGuest;
    if (guest == null || selectedEvent == null) {
      return const SizedBox.shrink();
    }
    final sampleGiftQr = _nextSampleGiftCode(selectedEvent.id);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildContextBar(selectedEvent),
        const SizedBox(height: 14),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(
            color: BnzColors.surfaceLavender,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            'Assigning Gift to: ${guest.fullName} (${guest.id})',
            style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta)
                .copyWith(fontSize: 12.5),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          'Scan Gift QR',
          style: GoogleFonts.dmSans(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: BnzColors.inkPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Scan the QR code attached to the physical gift.',
          style: BnzTypography.subtitle(),
        ),
        const SizedBox(height: 14),
        Container(
          height: 178,
          width: double.infinity,
          decoration: BoxDecoration(
            color: BnzColors.headerBackdrop,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: BnzColors.primaryMagenta, width: 1.5),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 102,
                height: 102,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: BnzColors.white, width: 2),
                ),
                child: const Icon(
                  Icons.card_giftcard_rounded,
                  color: BnzColors.white,
                  size: 56,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Point camera at Physical Gift QR',
                style: BnzTypography.caption(color: BnzColors.white),
              ),
            ],
          ),
        ),
        if (_scanError != null) ...[
          const SizedBox(height: 12),
          _errorBanner(_scanError!),
        ],
        const SizedBox(height: 14),
        BnzCtaButton(
          key: const ValueKey('gift_scan_sample_physical_btn'),
          label: 'Scan Sample Gift QR',
          onPressed: () => handleGiftQrPayload(sampleGiftQr),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: TextField(
                key: const ValueKey('gift_physical_qr_input'),
                controller: _giftQrCtrl,
                style: BnzTypography.body().copyWith(fontSize: 12.5),
                decoration: InputDecoration(
                  hintText: 'Simulate Gift QR (e.g. GIFT-2027-001)',
                  hintStyle: BnzTypography.caption(),
                  isDense: true,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(10),
                    borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
                  ),
                ),
                onSubmitted: handleGiftQrPayload,
              ),
            ),
            const SizedBox(width: 8),
            InkWell(
              key: const ValueKey('gift_physical_qr_submit_btn'),
              onTap: () => handleGiftQrPayload(_giftQrCtrl.text),
              borderRadius: BorderRadius.circular(10),
              child: Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: BnzColors.surfaceLavender,
                  borderRadius: BorderRadius.circular(10),
                ),
                alignment: Alignment.center,
                child: Text(
                  'Assign',
                  style: BnzTypography.fieldLabel(
                    color: BnzColors.primaryMagenta,
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildConfirmedStep() {
    final rec = _lastConfirmation;
    if (rec == null) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(top: 18),
      child: BnzCard(
        key: const ValueKey('gift_distribution_confirmed_card'),
        borderColor: BnzColors.successGreen.withValues(alpha: 0.4),
        child: Column(
          children: [
            Container(
              width: 58,
              height: 58,
              decoration: const BoxDecoration(
                color: BnzColors.successSurface,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.check_circle_rounded,
                size: 34,
                color: BnzColors.successGreen,
              ),
            ),
            const SizedBox(height: 12),
            Text(
              'Gift Distributed',
              style: GoogleFonts.dmSans(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: BnzColors.inkPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '${rec.giftId} mapped to ${rec.guestName}',
              textAlign: TextAlign.center,
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
            const SizedBox(height: 6),
            Text(
              '${rec.distributedAtLabel} · By ${rec.distributedByName}',
              textAlign: TextAlign.center,
              style: BnzTypography.caption(),
            ),
            const SizedBox(height: 6),
            Text(
              'Returning to Guest Scanner…',
              style: BnzTypography.caption(color: BnzColors.textSecondary),
            ),
            const SizedBox(height: 16),
            BnzCtaButton(
              key: const ValueKey('gift_confirm_next_btn'),
              label: 'Scan Next Guest',
              onPressed: _returnToGuestScanner,
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailRow(String label, String value, {bool boldValue = false}) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 118,
          child: Text(label, style: BnzTypography.caption()),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: boldValue
                ? BnzTypography.cardTitle()
                : BnzTypography.fieldLabel(color: BnzColors.inkPrimary),
          ),
        ),
      ],
    );
  }

  Widget _errorBanner(String msg) {
    return Container(
      key: const ValueKey('gift_scan_error_banner'),
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: BnzColors.errorSurface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: BnzColors.errorCrimson.withValues(alpha: 0.35),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.error_outline_rounded,
            size: 17,
            color: BnzColors.errorCrimson,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              msg,
              style: BnzTypography.caption(color: BnzColors.errorCrimson)
                  .copyWith(fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }
}
