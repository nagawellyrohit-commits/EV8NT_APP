import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/store/store_provider.dart';

/// Figma 2505:1377 (Vendor Access & Work) + Flow B verbatim Vendor Execution screens:
/// 2505:1622 (Vendor Work) -> 2505:1652 (Vendor Active 5-step stepper)
/// -> 2505:1674 (Vendor Issue) -> 2505:1694 (Vendor Photo) -> 2505:1714 (Vendor Attached).
class AccessVendorFlowScreen extends StatefulWidget {
  const AccessVendorFlowScreen({super.key, this.vendorId});

  final String? vendorId;

  @override
  State<AccessVendorFlowScreen> createState() => _AccessVendorFlowScreenState();
}

class _AccessVendorFlowScreenState extends State<AccessVendorFlowScreen> {
  // overview | work | active | issue | photo | attached
  String _step = 'overview';
  final _issueCtrl = TextEditingController(text: 'Stage access is delayed.');
  final _photoNoteCtrl = TextEditingController(text: 'Stage setup complete.');

  @override
  void dispose() {
    _issueCtrl.dispose();
    _photoNoteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final vendor = store.vendors.firstWhere(
      (v) => v.id == widget.vendorId,
      orElse: () => store.vendors.first,
    );
    final task = store.tasks.first;

    final headerTitle = switch (_step) {
      'work' || 'active' => 'Vendor Workspace',
      'issue' => 'Report Issue',
      'photo' || 'attached' => 'Submit with Photo',
      _ => 'Vendor Access & Work',
    };

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: headerTitle,
              onBack: () {
                if (_step != 'overview') {
                  setState(() => _step = 'overview');
                } else {
                  Navigator.of(context).pop();
                }
              },
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
                child: switch (_step) {
                  'work' => _buildVendorWork(vendor.companyName, task.name),
                  'active' => _buildVendorActive(task.name, task.status),
                  'issue' => _buildVendorIssue(store, task),
                  'photo' => _buildVendorPhoto(false, store, task),
                  'attached' => _buildVendorPhoto(true, store, task),
                  _ => _buildVendorAccessOverview(vendor, task),
                },
              ),
            ),
            const BnzBottomNav(
              activeTab: BnzNavTab.team,
              variant: BnzNavVariant.venueAccess,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVendorAccessOverview(dynamic vendor, dynamic task) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(vendor.companyName as String, style: BnzTypography.screenHeading()),
        Text(
          '${vendor.categoryType} · ${vendor.contactFullName}',
          style: BnzTypography.subtitle(),
        ),
        const SizedBox(height: 16),
        BnzCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Assigned clients & events',
                  style: BnzTypography.cardTitle()),
              const SizedBox(height: 8),
              Text(
                '${vendor.assignedClient} · ${vendor.assignedEvent}',
                style: BnzTypography.body(),
              ),
              const SizedBox(height: 12),
              Text('Vendor task', style: BnzTypography.caption()),
              Text('${task.name} · ${task.status}',
                  style: BnzTypography.fieldLabel()),
              const SizedBox(height: 8),
              Text('Task reviewer', style: BnzTypography.caption()),
              Text(vendor.taskReviewer as String,
                  style: BnzTypography.fieldLabel()),
            ],
          ),
        ),
        const SizedBox(height: 16),
        BnzPlumButton(
          label: 'Open vendor work',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'work'),
        ),
      ],
    );
  }

  Widget _buildVendorWork(String companyName, String taskName) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(taskName, style: BnzTypography.screenHeading()),
        Text('$companyName · International Band Music Concert',
            style: BnzTypography.subtitle()),
        const SizedBox(height: 16),
        BnzCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Task progress', style: BnzTypography.cardTitle()),
              const SizedBox(height: 8),
              Text('Reviewer: Aarav Mehta', style: BnzTypography.body()),
              Text('Status: Assigned', style: BnzTypography.subtitle()),
            ],
          ),
        ),
        const SizedBox(height: 16),
        BnzPlumButton(
          label: 'Start',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'active'),
        ),
        const SizedBox(height: 10),
        BnzOutlineButton(
          label: 'Report issue',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'issue'),
        ),
        const SizedBox(height: 10),
        BnzOutlineButton(
          label: 'Submit with photo',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'photo'),
        ),
      ],
    );
  }

  Widget _buildVendorActive(String taskName, String status) {
    const stages = ['Assigned', 'Started', 'Submitted', 'In review', 'Complete'];
    final currentIdx = switch (status) {
      'Complete' => 4,
      'In review' => 3,
      'Submitted' => 2,
      _ => 1,
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(taskName, style: BnzTypography.screenHeading()),
        Text('Work in progress', style: BnzTypography.subtitle()),
        const SizedBox(height: 16),
        BnzCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Progress', style: BnzTypography.cardTitle()),
              const SizedBox(height: 12),
              for (var i = 0; i < stages.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Icon(
                        i <= currentIdx
                            ? Icons.check_circle
                            : Icons.radio_button_unchecked,
                        size: 18,
                        color: i <= currentIdx
                            ? BnzColors.deepPlum
                            : BnzColors.textMuted,
                      ),
                      const SizedBox(width: 10),
                      Text(
                        stages[i],
                        style: BnzTypography.fieldLabel(
                          color: i <= currentIdx
                              ? BnzColors.inkPrimary
                              : BnzColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        BnzPlumButton(
          label: 'Submit with photo',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'photo'),
        ),
        const SizedBox(height: 10),
        BnzOutlineButton(
          label: 'Report issue',
          fullWidth: true,
          onPressed: () => setState(() => _step = 'issue'),
        ),
      ],
    );
  }

  Widget _buildVendorIssue(dynamic store, dynamic task) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Report issue', style: BnzTypography.screenHeading()),
        Text(task.name as String, style: BnzTypography.subtitle()),
        const SizedBox(height: 16),
        BnzTextField(
          label: 'Issue note',
          controller: _issueCtrl,
          maxLines: 3,
        ),
        const SizedBox(height: 18),
        BnzPlumButton(
          label: 'Send issue',
          fullWidth: true,
          onPressed: () {
            task.notes.add(_issueCtrl.text.trim());
            store.updateTask(
              task,
              updateType: 'Issue reported',
              updateNote: _issueCtrl.text.trim(),
            );
            showBnzToast(context, 'Issue sent to reviewer');
            setState(() => _step = 'work');
          },
        ),
      ],
    );
  }

  Widget _buildVendorPhoto(bool attached, dynamic store, dynamic task) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Submit with photo', style: BnzTypography.screenHeading()),
        Text(task.name as String, style: BnzTypography.subtitle()),
        const SizedBox(height: 16),
        BnzTextField(
          label: 'Submission',
          controller: _photoNoteCtrl,
          maxLines: 2,
        ),
        const SizedBox(height: 14),
        if (!attached)
          BnzOutlineButton(
            label: 'Attach sample photo',
            fullWidth: true,
            onPressed: () => setState(() => _step = 'attached'),
          )
        else ...[
          BnzCard(
            backgroundColor: BnzColors.successSurface,
            child: Text(
              'Attached — Stage Setup.jpg',
              style: BnzTypography.fieldLabel(color: BnzColors.successGreen),
            ),
          ),
          const SizedBox(height: 16),
          BnzPlumButton(
            label: 'Submit for review',
            fullWidth: true,
            onPressed: () {
              task.evidencePhoto = 'Stage Setup.jpg';
              task.status = 'Submitted';
              store.updateTask(
                task,
                updateType: 'Photo submitted',
                updateNote: 'Attached — Stage Setup.jpg',
              );
              showBnzToast(context, 'Submitted for review');
              setState(() => _step = 'active');
            },
          ),
        ],
      ],
    );
  }
}
