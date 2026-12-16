import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';

/// Figma 2505:767 (Stage Task), 2505:831 (Review Submission), 2505:1215 (Signage),
/// plus Assignee & Reviewer selection sheets.
class AccessTaskDetailScreen extends StatefulWidget {
  const AccessTaskDetailScreen({super.key, this.taskId});

  final String? taskId;

  @override
  State<AccessTaskDetailScreen> createState() => _AccessTaskDetailScreenState();
}

class _AccessTaskDetailScreenState extends State<AccessTaskDetailScreen> {
  Future<String?> _pickOption(String title, List<String> options) {
    return showModalBottomSheet<String>(
      context: context,
      backgroundColor: BnzColors.warmCanvas,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: BnzTypography.cardTitle()),
            const SizedBox(height: 12),
            for (final opt in options) ...[
              BnzCard(
                onTap: () => Navigator.of(ctx).pop(opt),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(opt, style: BnzTypography.fieldLabel()),
                    const Icon(Icons.chevron_right, color: BnzColors.deepPlum),
                  ],
                ),
              ),
              const SizedBox(height: 8),
            ],
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final task = store.tasks.firstWhere(
      (t) => t.id == widget.taskId,
      orElse: () => store.tasks.first,
    );

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Task Details'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(task.name, style: BnzTypography.screenHeading()),
                    Text(task.eventName, style: BnzTypography.subtitle()),
                    const SizedBox(height: 16),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Assignment', style: BnzTypography.cardTitle()),
                          const SizedBox(height: 10),
                          Text('Client: ${task.clientName}',
                              style: BnzTypography.body()),
                          const SizedBox(height: 8),
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            title: Text('Assigned to',
                                style: BnzTypography.caption()),
                            subtitle: Text(
                              task.assigneeVendor ?? 'Unassigned',
                              style: BnzTypography.fieldLabel(),
                            ),
                            trailing: const Icon(Icons.chevron_right,
                                color: BnzColors.deepPlum),
                            onTap: () async {
                              final picked = await _pickOption(
                                'Select Assignee',
                                [
                                  ...store.vendors.map((v) => v.companyName),
                                  'Unassigned',
                                ],
                              );
                              if (picked != null) {
                                task.assigneeVendor =
                                    picked == 'Unassigned' ? null : picked;
                                task.status = picked == 'Unassigned'
                                    ? 'Unassigned'
                                    : 'Assigned';
                                store.updateTask(task);
                              }
                            },
                          ),
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            title: Text('Reviewer',
                                style: BnzTypography.caption()),
                            subtitle: Text(
                              task.supervisorName ?? 'Unassigned',
                              style: BnzTypography.fieldLabel(),
                            ),
                            trailing: const Icon(Icons.chevron_right,
                                color: BnzColors.deepPlum),
                            onTap: () async {
                              final picked = await _pickOption(
                                'Select Reviewer',
                                [
                                  ...store.teamMembers.map((m) => m.fullName),
                                  'Unassigned',
                                ],
                              );
                              if (picked != null) {
                                task.supervisorName =
                                    picked == 'Unassigned' ? null : picked;
                                store.updateTask(task);
                              }
                            },
                          ),
                          Text('Deadline · ${task.deadlineDateTime}',
                              style: BnzTypography.caption()),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    // Review Submission card (2505:831)
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Review Submission',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 6),
                          Text(
                            'Latest update: ${task.evidencePhoto != null ? 'Attached — ${task.evidencePhoto}' : 'Task assigned'}',
                            style: BnzTypography.subtitle(),
                          ),
                          const SizedBox(height: 10),
                          BnzStatusPill(label: task.status),
                          const SizedBox(height: 12),
                          BnzPlumButton(
                            label: 'Mark Done',
                            fullWidth: true,
                            onPressed: () {
                              task.status = 'Complete';
                              store.updateTask(
                                task,
                                updateType: 'Reviewer update',
                                updateNote: 'Marked Done via Access Control',
                              );
                              showBnzToast(context, 'Marked Done');
                            },
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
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
}
