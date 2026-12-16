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

/// Figma 2247:13 — Guest Management · Select Client, Event And Category.
class GuestManagementScreen extends StatefulWidget {
  const GuestManagementScreen({super.key});

  @override
  State<GuestManagementScreen> createState() => _GuestManagementScreenState();
}

class _GuestManagementScreenState extends State<GuestManagementScreen> {
  String? _client;
  String? _event;
  String? _category;

  Future<void> _openCreateCategoryModal() async {
    final ctrl = TextEditingController();
    final created = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('Create Category', style: BnzTypography.cardTitle()),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(
            labelText: 'Category Name',
            hintText: 'Enter Category Name',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(ctrl.text.trim()),
            child: Text(
              'Create',
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
          ),
        ],
      ),
    );
    ctrl.dispose();
    if (created != null && created.isNotEmpty && mounted) {
      BnzStoreProvider.of(context).addGuestCategory(created);
      setState(() => _category = created);
      showBnzToast(context, 'Category "$created" created');
    }
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final categories = ['All guests', ...store.guestCategories];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Guest Management'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzInlineDropdown(
                      label: 'Client',
                      placeholder: 'Select Client',
                      outlined: true,
                      options:
                          store.scopedClients.map((c) => c.companyName).toList(),
                      value: _client,
                      onChanged: (v) => setState(() => _client = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Event',
                      placeholder: 'Select Event',
                      outlined: true,
                      options: store.scopedEvents.map((e) => e.name).toList(),
                      value: _event,
                      onChanged: (v) => setState(() => _event = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Category',
                      placeholder: 'Select Category',
                      outlined: true,
                      options: categories,
                      value: _category,
                      trailingLabelAction: store.canPerform(
                                  BnzActionPermission.moveGuestCategory) ||
                              store.canPerform(BnzActionPermission.editGuest)
                          ? GestureDetector(
                              onTap: _openCreateCategoryModal,
                              child: Text('+ Create New',
                                  style: BnzTypography.badge()),
                            )
                          : null,
                      onChanged: (v) {
                        setState(() => _category = v);
                        Navigator.of(context).pushNamed(
                          AppRoutes.guestDirectory,
                          arguments: {
                            'category': v,
                            'client': _client,
                            'event': _event,
                          },
                        );
                      },
                    ),
                    const Spacer(),
                    BnzCtaButton(
                      label: 'View Guest Directory',
                      width: double.infinity,
                      onPressed: () => Navigator.of(context).pushNamed(
                        AppRoutes.guestDirectory,
                        arguments: {
                          'category': _category ?? 'All guests',
                          'client': _client,
                          'event': _event,
                        },
                      ),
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
