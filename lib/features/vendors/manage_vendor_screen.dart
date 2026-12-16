import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2726:93 (Manage Vendor · Apex) & 2726:256 (Manage Vendor · Studio).
class ManageVendorScreen extends StatefulWidget {
  const ManageVendorScreen({super.key, this.vendorId});

  final String? vendorId;

  @override
  State<ManageVendorScreen> createState() => _ManageVendorScreenState();
}

class _ManageVendorScreenState extends State<ManageVendorScreen> {
  bool _init = false;
  late VendorModel _vendor;
  String? _teamMember;
  String? _assignedTask;
  String? _taskReviewer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    _vendor = store.vendors.firstWhere(
      (v) => v.id == widget.vendorId,
      orElse: () => store.vendors.first,
    );
    _teamMember = _vendor.assignedTeamMember;
    _assignedTask = _vendor.assignedTask;
    _taskReviewer = _vendor.taskReviewer;
    _init = true;
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final memberOpts = [
      ...store.teamMembers.map((m) => m.fullName),
      'Karan Patel',
      'Unassigned',
    ];
    final taskOpts = [
      ...store.tasks.map((t) => t.name),
      'Test Audio Equipment',
      'Confirm Vendor Setup',
      'Unassigned',
    ];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Manage Vendor'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(_vendor.companyName,
                        style: BnzTypography.screenHeading()
                            .copyWith(fontSize: 20)),
                    const SizedBox(height: 4),
                    Text(_vendor.assignedEvent,
                        style: BnzTypography.subtitle()),
                    const SizedBox(height: 18),
                    BnzInlineDropdown(
                      label: 'Assigned Team Member',
                      placeholder: 'Select Team Member',
                      options: memberOpts,
                      value: _teamMember,
                      onChanged: (v) => setState(() => _teamMember = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Assigned Task',
                      placeholder: 'Select Task',
                      options: taskOpts,
                      value: _assignedTask,
                      onChanged: (v) => setState(() => _assignedTask = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Task Reviewer',
                      placeholder: 'Select Reviewer',
                      options: memberOpts,
                      value: _taskReviewer,
                      onChanged: (v) => setState(() => _taskReviewer = v),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Confirm',
                      width: double.infinity,
                      onPressed: () {
                        _vendor.assignedTeamMember =
                            _teamMember ?? 'Unassigned';
                        _vendor.assignedTask = _assignedTask ?? 'Unassigned';
                        _vendor.taskReviewer = _taskReviewer ?? 'Unassigned';
                        store.updateVendor(_vendor);
                        showBnzToast(context, 'Vendor assignment updated');
                        Navigator.of(context).pop();
                      },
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
