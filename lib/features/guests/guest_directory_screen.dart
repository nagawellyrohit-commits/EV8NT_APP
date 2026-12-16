import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Figma 2733:651 — Guest Directory · Category Selection with bulk Move & Delete modals.
class GuestDirectoryScreen extends StatefulWidget {
  const GuestDirectoryScreen({super.key, this.initialCategory});

  final String? initialCategory;

  @override
  State<GuestDirectoryScreen> createState() => _GuestDirectoryScreenState();
}

class _GuestDirectoryScreenState extends State<GuestDirectoryScreen> {
  final _searchCtrl = TextEditingController();
  late String _selectedCategory;
  bool _manageMode = false;
  final Set<String> _selectedIds = {};

  @override
  void initState() {
    super.initState();
    _selectedCategory = widget.initialCategory ?? 'All guests';
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _moveSelectedModal() async {
    if (_selectedIds.isEmpty) return;
    final store = BnzStoreProvider.of(context);
    final dest = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title:
            Text('Move to another category', style: BnzTypography.cardTitle()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: store.guestCategories
              .map(
                (cat) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(cat, style: BnzTypography.body()),
                  onTap: () => Navigator.of(ctx).pop(cat),
                ),
              )
              .toList(),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
        ],
      ),
    );
    if (dest != null && mounted) {
      store.moveGuestsToCategory(_selectedIds, dest);
      setState(() {
        _selectedIds.clear();
        _manageMode = false;
      });
      showBnzToast(context, 'Guests moved to $dest');
    }
  }

  Future<void> _deleteSelectedModal() async {
    if (_selectedIds.isEmpty) return;
    final store = BnzStoreProvider.of(context);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title:
            Text('Delete selected guests?', style: BnzTypography.cardTitle()),
        content: Text(
          'Guests will be removed from this event.',
          style: BnzTypography.body(),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(
              'Delete guests',
              style: BnzTypography.fieldLabel(color: BnzColors.errorCrimson),
            ),
          ),
        ],
      ),
    );
    if (ok == true && mounted) {
      store.deleteGuests(_selectedIds);
      setState(() {
        _selectedIds.clear();
        _manageMode = false;
      });
      showBnzToast(context, 'Selected guests deleted');
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final categories = ['All guests', ...store.guestCategories];
    final q = _searchCtrl.text.trim().toLowerCase();
    final filtered = store.scopedGuests.where((g) {
      if (_selectedCategory != 'All guests' &&
          g.category != _selectedCategory) {
        return false;
      }
      if (q.isNotEmpty && !g.fullName.toLowerCase().contains(q)) {
        return false;
      }
      return true;
    }).toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Guest Directory'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            _manageMode ? 'Select Guests to Move' : 'Guest List',
                            style: BnzTypography.sectionTitle(),
                          ),
                        ),
                        if (!_manageMode) ...[
                          BnzDownwardDropdown<String>(
                            value: categories.contains(_selectedCategory)
                                ? _selectedCategory
                                : 'All guests',
                            height: 36,
                            borderRadius: 10,
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            iconColor: BnzColors.primaryMagenta,
                            iconSize: 18,
                            expandTrigger: false,
                            minMenuWidth: 130,
                            textStyle: BnzTypography.subtitle(
                              color: BnzColors.inkPrimary,
                            ),
                            options: [
                              for (final c in categories)
                                BnzDropdownOption<String>(value: c, label: c),
                            ],
                            onChanged: (v) =>
                                setState(() => _selectedCategory = v),
                          ),
                          if (store.canPerform(
                                  BnzActionPermission.moveGuestCategory) ||
                              store.canPerform(
                                  BnzActionPermission.deleteGuest)) ...[
                            const SizedBox(width: 8),
                            PopupMenuButton<String>(
                              position: PopupMenuPosition.under,
                              offset: const Offset(0, 4),
                              onSelected: (v) {
                                if (v == 'Manage') {
                                  setState(() => _manageMode = true);
                                }
                              },
                              itemBuilder: (_) => const [
                                PopupMenuItem(
                                  value: 'Manage',
                                  child: Text('Manage'),
                                ),
                              ],
                              child: Container(
                                width: 36,
                                height: 36,
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                      color: BnzColors.borderDefault),
                                ),
                                child: const Icon(
                                  Icons.more_horiz,
                                  color: BnzColors.primaryMagenta,
                                  size: 20,
                                ),
                              ),
                            ),
                          ],
                        ] else
                          TextButton(
                            onPressed: () => setState(() {
                              _manageMode = false;
                              _selectedIds.clear();
                            }),
                            child: const Text('Cancel'),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    BnzSearchField(
                      controller: _searchCtrl,
                      hintText: 'Search By Guest Name',
                      showIcon: false,
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 16),
                    Expanded(
                      child: ListView.separated(
                        itemCount: filtered.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 16),
                        itemBuilder: (context, i) {
                          final guest = filtered[i];
                          final checked = _selectedIds.contains(guest.id);
                          return Row(
                            children: [
                              if (_manageMode) ...[
                                Checkbox(
                                  value: checked,
                                  activeColor: BnzColors.primaryMagenta,
                                  onChanged: (v) => setState(() {
                                    if (v == true) {
                                      _selectedIds.add(guest.id);
                                    } else {
                                      _selectedIds.remove(guest.id);
                                    }
                                  }),
                                ),
                              ],
                              BnzAvatar(initials: guest.initials),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      guest.fullName,
                                      style: BnzTypography.cardTitle(
                                        color: BnzColors.inkPrimary,
                                      ).copyWith(fontSize: 15),
                                    ),
                                    Text(guest.category,
                                        style: BnzTypography.subtitle()),
                                    Builder(
                                      builder: (_) {
                                        final pub = store
                                            .publishedSeatingForGuest(
                                          guest.id,
                                          eventName: guest.eventName,
                                        );
                                        if (pub == null) {
                                          return const SizedBox.shrink();
                                        }
                                        return Padding(
                                          padding:
                                              const EdgeInsets.only(top: 2),
                                          child: Text(
                                            'Seat: ${pub.guestFacingLabel} · ${pub.venue.name}',
                                            style: BnzTypography.caption(
                                              color: BnzColors.successGreen,
                                            ).copyWith(
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        );
                                      },
                                    ),
                                  ],
                                ),
                              ),
                              if (!_manageMode &&
                                  store.canPerformOnEvent(
                                    BnzActionPermission.editGuest,
                                    guest.eventName,
                                  ))
                                IconButton(
                                  key: ValueKey('guest_edit_${guest.id}'),
                                  onPressed: () =>
                                      Navigator.of(context).pushNamed(
                                    AppRoutes.editGuest,
                                    arguments: guest.id,
                                  ),
                                  icon: const Icon(
                                    Icons.edit_outlined,
                                    color: BnzColors.primaryMagenta,
                                    size: 19,
                                  ),
                                ),
                            ],
                          );
                        },
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      child: _manageMode
                          ? Row(
                              children: [
                                if (store.canPerform(
                                    BnzActionPermission.moveGuestCategory))
                                  Expanded(
                                    child: BnzOutlineButton(
                                      label: 'Move selected',
                                      onPressed: _moveSelectedModal,
                                    ),
                                  ),
                                if (store.canPerform(BnzActionPermission
                                        .moveGuestCategory) &&
                                    store.canPerform(
                                        BnzActionPermission.deleteGuest))
                                  const SizedBox(width: 10),
                                if (store.canPerform(
                                    BnzActionPermission.deleteGuest))
                                  Expanded(
                                    child: BnzOutlineButton(
                                      label: 'Delete',
                                      borderColor: BnzColors.errorCrimson,
                                      textColor: BnzColors.errorCrimson,
                                      onPressed: _deleteSelectedModal,
                                    ),
                                  ),
                              ],
                            )
                          : store.canPerform(BnzActionPermission.addGuest)
                              ? Center(
                                  child: BnzCtaButton(
                                    key: const ValueKey(
                                        'guest_dir_add_guest_btn'),
                                    label: 'Add Guest',
                                    width: 200,
                                    onPressed: () => Navigator.of(context)
                                        .pushNamed(AppRoutes.addGuest),
                                  ),
                                )
                              : const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.events),
          ],
        ),
      ),
    );
  }
}
