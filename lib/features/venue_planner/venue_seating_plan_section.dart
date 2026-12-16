import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';
import 'venue_interactive_canvas.dart';
import 'venue_seating_models.dart';

enum _ManageSeatMode { allocate, swap, block }

/// Reusable borderless Interactive Seating Plan section shared by the
/// **Allocation** and **Allocation Review** screens:
/// - `Seating Plan` header + top-right `Manage` / `Done` button
/// - Single-line status legend (`Available`, `Allocated`, `Reserved`, `Blocked`)
/// - Full-width 3-option bar (`Allocate Seat` | `Swap Seat` | `Block Seat`)
/// - Read-only sofa/seat tap inspection callout when Manage is closed
/// - Interactive zoom/pan canvas with mode-aware green & vacant-preview highlights
/// - Contextual action panels (`Allocate`, `Swap`, `Block`) directly beneath
class VenueSeatingPlanSection extends StatefulWidget {
  const VenueSeatingPlanSection({
    super.key,
    required this.venue,
    required this.registeredGuests,
    this.onMutated,
    this.canvasHeight = 350,
  });

  final VenueSeatingRecord venue;
  final List<GuestModel> registeredGuests;
  final VoidCallback? onMutated;
  final double canvasHeight;

  @override
  State<VenueSeatingPlanSection> createState() =>
      _VenueSeatingPlanSectionState();
}

class _VenueSeatingPlanSectionState extends State<VenueSeatingPlanSection> {
  String? _selectedSeatId;
  String? _selectedElementId;

  // Active Manage mode state (inline right on the Seating Plan)
  bool _manageOpen = false;
  _ManageSeatMode _manageMode = _ManageSeatMode.allocate;

  // Allocate Seat state
  String? _allocateTargetSeatId;
  String _allocateCategory = 'All Categories';
  String? _allocateGuestId;

  // Swap Seat state
  String? _swapSourceSeatId;
  String? _swapTargetSeatId;

  // Block Seat state (multi-select vacant seats only)
  final Set<String> _blockSelectedSeatIds = <String>{};

  void _resetManageSelections() {
    _allocateTargetSeatId = null;
    _allocateCategory = 'All Categories';
    _allocateGuestId = null;
    _swapSourceSeatId = null;
    _swapTargetSeatId = null;
    _blockSelectedSeatIds.clear();
  }

  void _toggleManage() {
    setState(() {
      _manageOpen = !_manageOpen;
      _selectedSeatId = null;
      _selectedElementId = null;
      _resetManageSelections();
    });
  }

  void _selectManageMode(_ManageSeatMode mode) {
    setState(() {
      _manageMode = mode;
      _selectedSeatId = null;
      _selectedElementId = null;
      _resetManageSelections();
    });
  }

  String _seatLabel(VenueSeatingRecord venue, String seatId) {
    final s = venue.seats[seatId];
    if (s == null) return seatId;
    if (s.sofaNumber != null) {
      return '${s.seatNumber} · Seat ${s.chairNumber}';
    }
    return s.seatNumber;
  }

  // ---- On-Canvas Tap Handler for Manage & Inspect Modes ----

  void _handleCanvasSeatTap(
    VenueSeatingRecord venue,
    String tappedSeatId,
  ) {
    final store = BnzStoreProvider.of(context);
    final seat = venue.seats[tappedSeatId];
    if (seat == null) return;

    // Normal read-only inspection mode (Manage closed)
    if (!_manageOpen) {
      setState(() {
        _selectedSeatId = tappedSeatId;
        _selectedElementId = seat.elementId;
      });
      return;
    }

    // 1. ALLOCATE SEAT MODE: only vacant (green) seats can be selected
    if (_manageMode == _ManageSeatMode.allocate) {
      SeatPositionModel? vacantPick;
      if (seat.status == SeatStatus.available) {
        vacantPick = seat;
      } else {
        // On a 2/3-seater sofa, if the tapped cushion is occupied, pick the
        // first vacant seat on that same sofa if one exists.
        final el = venue.elements
            .where((e) => e.id == seat.elementId)
            .firstOrNull;
        if (el != null && el.isSofa) {
          for (final sid in el.seatIds) {
            final cand = venue.seats[sid];
            if (cand != null && cand.status == SeatStatus.available) {
              vacantPick = cand;
              break;
            }
          }
        }
      }
      if (vacantPick == null) {
        showBnzToast(
          context,
          'Select a green vacant seat to allocate a guest.',
          isError: true,
        );
        return;
      }
      setState(() {
        _allocateTargetSeatId = vacantPick!.seatId;
        _selectedSeatId = vacantPick.seatId;
        _selectedElementId = vacantPick.elementId;
      });
      return;
    }

    // 2. SWAP SEAT MODE: pick Seat 1 (shown as vacant) -> pick Seat 2 (guest or vacant) -> tap Swap
    if (_manageMode == _ManageSeatMode.swap) {
      if (seat.status == SeatStatus.blocked) {
        showBnzToast(
          context,
          'Blocked seats cannot be swapped.',
          isError: true,
        );
        return;
      }
      setState(() {
        if (_swapSourceSeatId == null) {
          _swapSourceSeatId = seat.seatId;
          _swapTargetSeatId = null;
          _selectedSeatId = seat.seatId;
          _selectedElementId = seat.elementId;
        } else if (_swapSourceSeatId == seat.seatId) {
          _swapSourceSeatId = null;
          _swapTargetSeatId = null;
          _selectedSeatId = null;
          _selectedElementId = null;
        } else {
          _swapTargetSeatId = seat.seatId;
          _selectedSeatId = seat.seatId;
          _selectedElementId = seat.elementId;
        }
      });
      return;
    }

    // 3. BLOCK SEAT MODE: multi-select ONLY vacant seats (or tap blocked to unblock)
    if (_manageMode == _ManageSeatMode.block) {
      if (seat.isAllocated) {
        showBnzToast(
          context,
          'Only vacant seats can be blocked. Swap or remove the guest first.',
          isError: true,
        );
        return;
      }
      if (seat.status == SeatStatus.blocked) {
        venue.releaseSeat(seat.seatId);
        store.saveVenueRecord(venue);
        setState(() {});
        widget.onMutated?.call();
        showBnzToast(
          context,
          'Unblocked ${_seatLabel(venue, seat.seatId)} (now vacant).',
        );
        return;
      }
      setState(() {
        if (_blockSelectedSeatIds.contains(seat.seatId)) {
          _blockSelectedSeatIds.remove(seat.seatId);
        } else {
          _blockSelectedSeatIds.add(seat.seatId);
        }
      });
    }
  }

  // ---- Visual Highlight Sets for Active Manage Mode ----

  Set<String> _greenHighlightSeats(VenueSeatingRecord venue) {
    if (!_manageOpen) return const {};
    switch (_manageMode) {
      case _ManageSeatMode.allocate:
        return {
          for (final s in venue.seats.values)
            if (s.status == SeatStatus.available) s.seatId,
        };
      case _ManageSeatMode.swap:
        if (_swapSourceSeatId == null) return const {};
        return {
          for (final s in venue.seats.values)
            if (s.seatId != _swapSourceSeatId &&
                s.status != SeatStatus.blocked)
              s.seatId,
        };
      case _ManageSeatMode.block:
        return {
          for (final s in venue.seats.values)
            if (s.status == SeatStatus.available &&
                !_blockSelectedSeatIds.contains(s.seatId))
              s.seatId,
        };
    }
  }

  Set<String> _vacantPreviewSeats() {
    if (_manageOpen &&
        _manageMode == _ManageSeatMode.swap &&
        _swapSourceSeatId != null) {
      return {_swapSourceSeatId!};
    }
    return const {};
  }

  Set<String> _multiSelectedSeats() {
    if (!_manageOpen) return const {};
    switch (_manageMode) {
      case _ManageSeatMode.allocate:
        return _allocateTargetSeatId != null
            ? {_allocateTargetSeatId!}
            : const {};
      case _ManageSeatMode.swap:
        return {
          if (_swapSourceSeatId != null) _swapSourceSeatId!,
          if (_swapTargetSeatId != null) _swapTargetSeatId!,
        };
      case _ManageSeatMode.block:
        return Set<String>.from(_blockSelectedSeatIds);
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final venue = widget.venue;
    final registeredGuests = widget.registeredGuests;
    final canAllocate = store.canPerformOnEvent(
      BnzActionPermission.allocateSeating,
      venue.eventName,
    );
    final effectiveManageOpen = canAllocate && _manageOpen;
    final callout =
        !effectiveManageOpen ? _buildSeatInspectionCallout(venue) : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Header: Seating Plan (left) + Interactive Manage Button (top-right, gated)
        Row(
          children: [
            Expanded(
              child: Text(
                'Seating Plan',
                style: BnzTypography.cardTitle().copyWith(fontSize: 15),
              ),
            ),
            if (canAllocate)
              Material(
                color: effectiveManageOpen
                    ? BnzColors.deepPlum
                    : const Color(0xFFF7EBF2),
                borderRadius: BorderRadius.circular(10),
                child: InkWell(
                  key: const ValueKey('allocation_manage_btn'),
                  onTap: _toggleManage,
                  borderRadius: BorderRadius.circular(10),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: effectiveManageOpen
                            ? BnzColors.deepPlum
                            : const Color(0xFFE3C9DA),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          effectiveManageOpen
                              ? Icons.check_rounded
                              : Icons.tune_rounded,
                          size: 14,
                          color: effectiveManageOpen
                              ? BnzColors.white
                              : BnzColors.deepPlum,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          effectiveManageOpen ? 'Done' : 'Manage',
                          style: BnzTypography.caption(
                            color: effectiveManageOpen
                                ? BnzColors.white
                                : BnzColors.deepPlum,
                          ).copyWith(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 16),

        // Single-line Status Legend
        _legendRow(venue),

        // Full-Width 3-Option Manage Mode Bar directly above the layout
        if (effectiveManageOpen) ...[
          const SizedBox(height: 18),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: const Color(0xFFF6EEF4),
              borderRadius: BorderRadius.circular(13),
              border: Border.all(color: const Color(0xFFE9DCE6)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _manageModePill(
                    key: const ValueKey('manage_mode_allocate'),
                    label: 'Allocate Seat',
                    icon: Icons.person_add_alt_1_outlined,
                    selected: _manageMode == _ManageSeatMode.allocate,
                    onTap: () => _selectManageMode(_ManageSeatMode.allocate),
                  ),
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: _manageModePill(
                    key: const ValueKey('manage_mode_swap'),
                    label: 'Swap Seat',
                    icon: Icons.swap_horiz_rounded,
                    selected: _manageMode == _ManageSeatMode.swap,
                    onTap: () => _selectManageMode(_ManageSeatMode.swap),
                  ),
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: _manageModePill(
                    key: const ValueKey('manage_mode_block'),
                    label: 'Block Seat',
                    icon: Icons.block_rounded,
                    selected: _manageMode == _ManageSeatMode.block,
                    onTap: () => _selectManageMode(_ManageSeatMode.block),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            _manageModeHint(),
            style: BnzTypography.caption(color: const Color(0xFF7B5773))
                .copyWith(fontSize: 11.5, fontWeight: FontWeight.w500),
          ),
        ],
        const SizedBox(height: 18),

        // Read-only Seat / Sofa Inspection Callout (only when Manage is closed)
        if (callout != null) ...[
          callout,
          const SizedBox(height: 16),
        ],

        // Interactive Seating Layout Canvas with Mode-Aware Highlights
        VenueInteractiveCanvas(
          venue: venue,
          mode: VenueCanvasMode.seatAllocation,
          height: widget.canvasHeight,
          showCardBorder: false,
          selectedSeatId: _selectedSeatId,
          selectedElementId: _selectedElementId,
          greenHighlightSeatIds: _greenHighlightSeats(venue),
          vacantPreviewSeatIds: _vacantPreviewSeats(),
          multiSelectedSeatIds: _multiSelectedSeats(),
          onTapSeat: (sid) => _handleCanvasSeatTap(venue, sid),
          onSelectElement: (elId) {
            if (!_manageOpen && elId == null) {
              setState(() {
                _selectedSeatId = null;
                _selectedElementId = null;
              });
            }
          },
        ),

        // Action Panels Directly Beneath Layout for Active Manage Mode
        if (_manageOpen && _manageMode == _ManageSeatMode.allocate)
          _buildAllocateActionPanel(context, venue, registeredGuests),
        if (_manageOpen && _manageMode == _ManageSeatMode.swap)
          _buildSwapActionPanel(context, venue),
        if (_manageOpen && _manageMode == _ManageSeatMode.block)
          _buildBlockActionPanel(context, venue),
      ],
    );
  }

  Widget _manageModePill({
    required Key key,
    required String label,
    required IconData icon,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        height: 34,
        padding: const EdgeInsets.symmetric(horizontal: 6),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? BnzColors.deepPlum : BnzColors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: selected ? BnzColors.deepPlum : Colors.transparent,
          ),
          boxShadow: selected
              ? const [
                  BoxShadow(
                    color: Color(0x1F560C48),
                    blurRadius: 6,
                    offset: Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 13.5,
                color: selected ? BnzColors.white : BnzColors.deepPlum,
              ),
              const SizedBox(width: 4),
              Text(
                label,
                maxLines: 1,
                style: BnzTypography.caption(
                  color: selected ? BnzColors.white : BnzColors.inkPrimary,
                ).copyWith(fontSize: 11, fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _manageModeHint() {
    switch (_manageMode) {
      case _ManageSeatMode.allocate:
        return _allocateTargetSeatId == null
            ? 'Tap any green vacant seat on the layout to allocate a guest.'
            : 'Choose guest category & guest below, then tap Add Guest.';
      case _ManageSeatMode.swap:
        if (_swapSourceSeatId == null) {
          return 'Tap a seat on the layout to start swapping.';
        }
        if (_swapTargetSeatId == null) {
          return 'Selected seat shown vacant — tap any green seat (guest or vacant) to swap with.';
        }
        return 'Ready to swap — tap Swap below to confirm.';
      case _ManageSeatMode.block:
        return 'Tap multiple green vacant seats to block them (allocated seats cannot be blocked).';
    }
  }

  // ---- Mode 1 Panel: Allocate Seat (Category Dropdown -> Guest Dropdown -> Add Guest) ----

  Widget _buildAllocateActionPanel(
    BuildContext context,
    VenueSeatingRecord venue,
    List<GuestModel> registeredGuests,
  ) {
    final store = BnzStoreProvider.of(context);
    final targetSeat = _allocateTargetSeatId != null
        ? venue.seats[_allocateTargetSeatId!]
        : null;

    if (targetSeat == null) {
      return const SizedBox.shrink();
    }

    final categorySet = <String>{
      ...store.guestCategories,
      for (final g in registeredGuests)
        if (g.category.trim().isNotEmpty) g.category.trim(),
    };
    final categories = ['All Categories', ...categorySet];
    if (!categories.contains(_allocateCategory)) {
      _allocateCategory = 'All Categories';
    }

    final filteredGuests = registeredGuests.where((g) {
      if (venue.seatForGuest(g.id) != null) return false;
      if (_allocateCategory != 'All Categories' &&
          g.category.trim() != _allocateCategory) {
        return false;
      }
      return true;
    }).toList();

    final effectiveGuestId =
        filteredGuests.any((g) => g.id == _allocateGuestId)
            ? _allocateGuestId
            : (filteredGuests.isNotEmpty ? filteredGuests.first.id : null);

    return Container(
      margin: const EdgeInsets.only(top: 18),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF3F8),
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: const Color(0xFFEBD7E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.event_seat_outlined,
                size: 15,
                color: BnzColors.deepPlum,
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  'Selected Seat: ${_seatLabel(venue, targetSeat.seatId)}',
                  style: BnzTypography.fieldLabel(color: BnzColors.deepPlum)
                      .copyWith(fontSize: 12.5),
                ),
              ),
              InkWell(
                onTap: () => setState(() {
                  _allocateTargetSeatId = null;
                  _selectedSeatId = null;
                  _selectedElementId = null;
                }),
                child: const Icon(
                  Icons.close_rounded,
                  size: 16,
                  color: BnzColors.textSecondary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Guest Category',
            style: BnzTypography.caption(color: BnzColors.inkPrimary)
                .copyWith(fontSize: 11, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 4),
          BnzDownwardDropdown<String>(
            value: _allocateCategory,
            height: 38,
            borderRadius: 10,
            borderColor: const Color(0xFFE4D6E0),
            options: [
              for (final c in categories)
                BnzDropdownOption<String>(value: c, label: c),
            ],
            onChanged: (cat) => setState(() {
              _allocateCategory = cat;
              _allocateGuestId = null;
            }),
          ),
          const SizedBox(height: 10),
          Text(
            'Select Guest',
            style: BnzTypography.caption(color: BnzColors.inkPrimary)
                .copyWith(fontSize: 11, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 4),
          if (filteredGuests.isEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
              decoration: BoxDecoration(
                color: BnzColors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: const Color(0xFFE4D6E0)),
              ),
              child: Text(
                'No unallocated registered guests in "$_allocateCategory".',
                style: BnzTypography.caption(color: BnzColors.textMuted),
              ),
            )
          else
            BnzDownwardDropdown<String>(
              value: effectiveGuestId!,
              height: 38,
              borderRadius: 10,
              borderColor: const Color(0xFFE4D6E0),
              options: [
                for (final g in filteredGuests)
                  BnzDropdownOption<String>(
                    value: g.id,
                    label: '${g.fullName} (${g.id})',
                  ),
              ],
              onChanged: (gid) => setState(() => _allocateGuestId = gid),
            ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            height: 40,
            child: ElevatedButton.icon(
              key: const ValueKey('allocate_add_guest_btn'),
              onPressed: effectiveGuestId == null
                  ? null
                  : () {
                      final guest = filteredGuests
                          .firstWhere((g) => g.id == effectiveGuestId);
                      final err = venue.allocateSeat(
                        seatId: targetSeat.seatId,
                        guestId: guest.id,
                        guestName: guest.fullName,
                      );
                      if (err != null) {
                        showBnzToast(context, err, isError: true);
                        return;
                      }
                      store.saveVenueRecord(venue);
                      final label = _seatLabel(venue, targetSeat.seatId);
                      setState(() {
                        _allocateTargetSeatId = null;
                        _allocateGuestId = null;
                        _selectedSeatId = null;
                        _selectedElementId = null;
                      });
                      widget.onMutated?.call();
                      showBnzToast(
                        context,
                        '${guest.fullName} allocated to $label.',
                      );
                    },
              icon: const Icon(Icons.person_add_alt_1_rounded, size: 16),
              label: Text(
                'Add Guest',
                style: BnzTypography.caption(color: BnzColors.white)
                    .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: BnzColors.deepPlum,
                disabledBackgroundColor: const Color(0xFFD8D0D8),
                foregroundColor: BnzColors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ---- Mode 2 Panel: Swap Seat (Seat 1 <-> Seat 2 + Swap Button) ----

  Widget _buildSwapActionPanel(
    BuildContext context,
    VenueSeatingRecord venue,
  ) {
    final store = BnzStoreProvider.of(context);
    final src =
        _swapSourceSeatId != null ? venue.seats[_swapSourceSeatId!] : null;
    final dst =
        _swapTargetSeatId != null ? venue.seats[_swapTargetSeatId!] : null;

    if (src == null) return const SizedBox.shrink();

    Widget slotBox(String title, SeatPositionModel? s) {
      final isOccupied = s != null && s.isAllocated;
      return Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: s != null
                  ? BnzColors.deepPlum.withValues(alpha: 0.45)
                  : const Color(0xFFE5DCE4),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: BnzTypography.caption(color: BnzColors.textMuted)
                    .copyWith(fontSize: 10),
              ),
              const SizedBox(height: 2),
              Text(
                s != null ? _seatLabel(venue, s.seatId) : 'Tap green seat',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: BnzTypography.body(color: BnzColors.deepPlum)
                    .copyWith(fontSize: 12, fontWeight: FontWeight.w700),
              ),
              Text(
                s == null
                    ? '—'
                    : (isOccupied
                        ? (s.allocatedGuestName ?? 'Guest')
                        : 'Vacant'),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: BnzTypography.caption(
                  color: isOccupied
                      ? BnzColors.inkPrimary
                      : BnzColors.successGreen,
                ).copyWith(fontSize: 10.5, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      );
    }

    return Container(
      margin: const EdgeInsets.only(top: 18),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF3F8),
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: const Color(0xFFEBD7E5)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              slotBox('Selected Seat', src),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 8),
                child: Icon(
                  Icons.swap_horiz_rounded,
                  color: BnzColors.deepPlum,
                  size: 20,
                ),
              ),
              slotBox('Swap With', dst),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                flex: 2,
                child: OutlinedButton(
                  onPressed: () => setState(() {
                    _swapSourceSeatId = null;
                    _swapTargetSeatId = null;
                    _selectedSeatId = null;
                    _selectedElementId = null;
                  }),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    side: const BorderSide(color: Color(0xFFD5B7CC)),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  child: Text(
                    'Clear',
                    style: BnzTypography.caption(color: BnzColors.deepPlum)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 3,
                child: ElevatedButton.icon(
                  key: const ValueKey('swap_confirm_btn'),
                  onPressed: dst == null
                      ? null
                      : () {
                          final srcLabel = _seatLabel(venue, src.seatId);
                          final dstLabel = _seatLabel(venue, dst.seatId);
                          final err = venue.swapSeats(src.seatId, dst.seatId);
                          if (err != null) {
                            showBnzToast(context, err, isError: true);
                            return;
                          }
                          store.saveVenueRecord(venue);
                          setState(() {
                            _swapSourceSeatId = null;
                            _swapTargetSeatId = null;
                            _selectedSeatId = null;
                            _selectedElementId = null;
                          });
                          widget.onMutated?.call();
                          showBnzToast(
                            context,
                            'Swapped $srcLabel ↔ $dstLabel.',
                          );
                        },
                  icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                  label: Text(
                    'Swap',
                    style: BnzTypography.caption(color: BnzColors.white)
                        .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
                  ),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    backgroundColor: BnzColors.deepPlum,
                    disabledBackgroundColor: const Color(0xFFD8D0D8),
                    foregroundColor: BnzColors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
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

  // ---- Mode 3 Panel: Block Seat (Multi-Select Vacant Seats Only) ----

  Widget _buildBlockActionPanel(
    BuildContext context,
    VenueSeatingRecord venue,
  ) {
    final store = BnzStoreProvider.of(context);
    final selectedList = _blockSelectedSeatIds
        .where((id) => venue.seats[id]?.status == SeatStatus.available)
        .toList();

    if (selectedList.isEmpty) {
      return const SizedBox.shrink();
    }

    return Container(
      margin: const EdgeInsets.only(top: 18),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF3F8),
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: const Color(0xFFEBD7E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${selectedList.length} Vacant Seat(s) Selected to Block',
            style: BnzTypography.fieldLabel(color: BnzColors.deepPlum)
                .copyWith(fontSize: 12.5),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final sid in selectedList)
                InputChip(
                  label: Text(
                    _seatLabel(venue, sid),
                    style: BnzTypography.caption(color: BnzColors.inkPrimary)
                        .copyWith(fontSize: 11, fontWeight: FontWeight.w600),
                  ),
                  backgroundColor: BnzColors.white,
                  deleteIconColor: BnzColors.textSecondary,
                  visualDensity: VisualDensity.compact,
                  onDeleted: () =>
                      setState(() => _blockSelectedSeatIds.remove(sid)),
                ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                flex: 2,
                child: OutlinedButton(
                  onPressed: () =>
                      setState(() => _blockSelectedSeatIds.clear()),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    side: const BorderSide(color: Color(0xFFD5B7CC)),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  child: Text(
                    'Clear',
                    style: BnzTypography.caption(color: BnzColors.deepPlum)
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 3,
                child: ElevatedButton.icon(
                  key: const ValueKey('block_confirm_btn'),
                  onPressed: () {
                    var blockedCount = 0;
                    for (final sid in selectedList) {
                      final err = venue.blockSeat(sid);
                      if (err == null) blockedCount++;
                    }
                    store.saveVenueRecord(venue);
                    setState(() => _blockSelectedSeatIds.clear());
                    widget.onMutated?.call();
                    showBnzToast(
                      context,
                      'Blocked $blockedCount vacant seat(s).',
                    );
                  },
                  icon: const Icon(Icons.block_rounded, size: 15),
                  label: Text(
                    'Block Seats (${selectedList.length})',
                    style: BnzTypography.caption(color: BnzColors.white)
                        .copyWith(fontSize: 12, fontWeight: FontWeight.w700),
                  ),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    backgroundColor: BnzColors.errorCrimson,
                    foregroundColor: BnzColors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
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

  /// Read-only inspection callout when Manage mode is closed (no Edit icon next
  /// to names). Shows all 2 names on a 2-seater sofa and all 3 names on a
  /// 3-seater sofa.
  Widget? _buildSeatInspectionCallout(VenueSeatingRecord venue) {
    if (_selectedSeatId == null) return null;
    final tappedSeat = venue.seats[_selectedSeatId!];
    if (tappedSeat == null) return null;

    final el = venue.elements
        .where((e) => e.id == tappedSeat.elementId)
        .firstOrNull;
    final isSofa = el != null && el.isSofa;

    final List<SeatPositionModel> displaySeats = isSofa
        ? [
            for (final sid in el.seatIds)
              if (venue.seats[sid] != null) venue.seats[sid]!,
          ]
        : [tappedSeat];

    final headerCode = tappedSeat.seatNumber;
    final headerType = tappedSeat.seatingType;
    final headerIcon = isSofa
        ? Icons.weekend_outlined
        : (el?.isRoundTable ?? false)
            ? Icons.table_restaurant_outlined
            : Icons.event_seat_outlined;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF5FA),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: BnzColors.deepPlum.withValues(alpha: 0.35),
          width: 1.1,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x144E0E3B),
            blurRadius: 10,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(headerIcon, size: 16, color: BnzColors.deepPlum),
              const SizedBox(width: 7),
              Expanded(
                child: Text(
                  '$headerCode  |  $headerType',
                  style: BnzTypography.fieldLabel(color: BnzColors.deepPlum)
                      .copyWith(fontSize: 12.5),
                ),
              ),
              InkWell(
                onTap: () => setState(() {
                  _selectedSeatId = null;
                  _selectedElementId = null;
                }),
                borderRadius: BorderRadius.circular(12),
                child: const Padding(
                  padding: EdgeInsets.all(2),
                  child: Icon(
                    Icons.close_rounded,
                    size: 16,
                    color: BnzColors.textSecondary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          for (var i = 0; i < displaySeats.length; i++) ...[
            if (i > 0) const Divider(height: 12, color: Color(0xFFEAD7E3)),
            _calloutSeatRow(
              seat: displaySeats[i],
              slotIndex: isSofa ? i + 1 : null,
            ),
          ],
        ],
      ),
    );
  }

  Widget _calloutSeatRow({
    required SeatPositionModel seat,
    int? slotIndex,
  }) {
    final occupied = seat.isAllocated;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(
              Icons.person_outline_rounded,
              size: 15,
              color: occupied ? BnzColors.deepPlum : BnzColors.textMuted,
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                occupied
                    ? (seat.allocatedGuestName ?? 'Allocated')
                    : (slotIndex != null
                        ? 'Seat $slotIndex — Empty'
                        : 'Empty'),
                style: BnzTypography.body(
                  color:
                      occupied ? BnzColors.inkPrimary : BnzColors.textSecondary,
                ).copyWith(
                  fontSize: 13,
                  fontWeight: occupied ? FontWeight.w700 : FontWeight.w500,
                ),
              ),
            ),
            if (slotIndex != null && occupied)
              Text(
                'Seat $slotIndex',
                style: BnzTypography.caption(color: BnzColors.textMuted)
                    .copyWith(fontSize: 10.5),
              ),
          ],
        ),
        if (occupied && (seat.allocatedGuestId ?? '').isNotEmpty) ...[
          const SizedBox(height: 2),
          Row(
            children: [
              const Icon(
                Icons.badge_outlined,
                size: 14,
                color: BnzColors.textSecondary,
              ),
              const SizedBox(width: 6),
              Text(
                'Guest ID: ${seat.allocatedGuestId}',
                style: BnzTypography.caption(color: BnzColors.textSecondary)
                    .copyWith(fontSize: 11.5),
              ),
            ],
          ),
        ],
      ],
    );
  }

  Widget _legendRow(VenueSeatingRecord venue) {
    Widget dot(Color c, String label) => Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 7,
              height: 7,
              decoration: BoxDecoration(color: c, shape: BoxShape.circle),
            ),
            const SizedBox(width: 4),
            Text(
              label,
              maxLines: 1,
              style: BnzTypography.caption(color: BnzColors.textSecondary)
                  .copyWith(fontSize: 10.5),
            ),
          ],
        );

    return SizedBox(
      width: double.infinity,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            dot(const Color(0xFFB5AEB6), 'Available (${venue.availableCount})'),
            const SizedBox(width: 10),
            dot(BnzColors.successGreen, 'Allocated (${venue.allocatedCount})'),
            const SizedBox(width: 10),
            dot(BnzColors.primaryMagenta, 'Reserved (${venue.reservedCount})'),
            const SizedBox(width: 10),
            dot(BnzColors.errorCrimson, 'Blocked (${venue.blockedCount})'),
          ],
        ),
      ),
    );
  }
}
