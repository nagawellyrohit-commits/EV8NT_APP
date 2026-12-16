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

/// Figma 2173:678 — Vendor Workspace Task Details (Flow A verbatim:
/// inline Post Note, Report Issue, Capture Photo, Preview Evidence, Submit for Review).
class VendorTaskDetailsScreen extends StatefulWidget {
  const VendorTaskDetailsScreen({super.key, this.taskId});

  final String? taskId;

  @override
  State<VendorTaskDetailsScreen> createState() =>
      _VendorTaskDetailsScreenState();
}

class _VendorTaskDetailsScreenState extends State<VendorTaskDetailsScreen> {
  String _panel = 'none'; // none | note | issue | capture | preview
  final _noteCtrl = TextEditingController();
  bool _photoCaptured = false;

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final task = store.tasks.firstWhere(
      (t) => t.id == widget.taskId,
      orElse: () => store.tasks.first,
    );

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Vendor Workspace'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(task.name,
                              style: BnzTypography.screenHeading()
                                  .copyWith(fontSize: 20)),
                        ),
                        BnzStatusPill(label: task.status),
                      ],
                    ),
                    const SizedBox(height: 12),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Event and task schedule',
                              style: BnzTypography.cardTitle()),
                          const SizedBox(height: 6),
                          Text(task.eventName, style: BnzTypography.body()),
                          Text('${task.phase} · ${task.category}',
                              style: BnzTypography.subtitle()),
                          Text('Start · ${task.startDateTime}',
                              style: BnzTypography.caption()),
                          Text('End · ${task.deadlineDateTime}',
                              style: BnzTypography.caption()),
                          const SizedBox(height: 10),
                          Text('Monitored by', style: BnzTypography.caption()),
                          Text(
                            '${task.supervisorName ?? 'Aarav Mehta'} · ${task.reviewerTeam}',
                            style: BnzTypography.fieldLabel(),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Task notes', style: BnzTypography.fieldLabel()),
                          const SizedBox(height: 4),
                          Text(
                            task.notes.isEmpty
                                ? 'No notes yet'
                                : task.notes.join('\n'),
                            style: BnzTypography.subtitle(),
                          ),
                          const SizedBox(height: 10),
                          Text('Submitted evidence',
                              style: BnzTypography.fieldLabel()),
                          const SizedBox(height: 4),
                          Text(
                            task.evidencePhoto != null
                                ? 'Attached — ${task.evidencePhoto}'
                                : 'No evidence submitted',
                            style: BnzTypography.subtitle(
                              color: task.evidencePhoto != null
                                  ? BnzColors.successGreen
                                  : BnzColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    // Inline action buttons: Post Note | Report Issue | Capture Photo
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        BnzOutlineButton(
                          label: 'Post Note',
                          onPressed: () => setState(() => _panel = 'note'),
                        ),
                        BnzOutlineButton(
                          label: 'Report Issue',
                          borderColor: BnzColors.errorCrimson,
                          textColor: BnzColors.errorCrimson,
                          onPressed: () => setState(() => _panel = 'issue'),
                        ),
                        BnzCtaButton(
                          label: 'Capture Photo',
                          compact: true,
                          onPressed: () => setState(() => _panel = 'capture'),
                        ),
                      ],
                    ),
                    if (_panel == 'note' || _panel == 'issue') ...[
                      const SizedBox(height: 14),
                      BnzCard(
                        backgroundColor: BnzColors.surfaceBlush,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            BnzTextField(
                              label: _panel == 'issue'
                                  ? 'Report Issue'
                                  : 'Post Note',
                              controller: _noteCtrl,
                              hintText: _panel == 'issue'
                                  ? 'Stage access is delayed.'
                                  : 'Enter a note',
                              maxLines: 2,
                            ),
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                TextButton(
                                  onPressed: () =>
                                      setState(() => _panel = 'none'),
                                  child: const Text('Cancel'),
                                ),
                                BnzCtaButton(
                                  label: 'Send to Reviewer',
                                  compact: true,
                                  onPressed: () {
                                    final text = _noteCtrl.text.trim().isEmpty
                                        ? (_panel == 'issue'
                                            ? 'Stage access is delayed.'
                                            : 'Setup checked and ready.')
                                        : _noteCtrl.text.trim();
                                    task.notes.add(text);
                                    store.updateTask(
                                      task,
                                      updateType: _panel == 'issue'
                                          ? 'Issue reported'
                                          : 'Reviewer update',
                                      updateNote: text,
                                    );
                                    setState(() {
                                      _noteCtrl.clear();
                                      _panel = 'none';
                                    });
                                    showBnzToast(context, 'Sent to Reviewer');
                                  },
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (_panel == 'capture' || _panel == 'preview') ...[
                      const SizedBox(height: 14),
                      BnzCard(
                        backgroundColor: BnzColors.surfaceBlush,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _panel == 'capture'
                                  ? 'Capture evidence'
                                  : 'Preview evidence',
                              style: BnzTypography.cardTitle(),
                            ),
                            const SizedBox(height: 10),
                            Container(
                              height: 130,
                              width: double.infinity,
                              decoration: BoxDecoration(
                                color: BnzColors.headerBackdrop,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              alignment: Alignment.center,
                              child: _photoCaptured
                                  ? Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      children: [
                                        const Icon(Icons.photo,
                                            color: BnzColors.white, size: 36),
                                        const SizedBox(height: 6),
                                        Text(
                                          'Attached — Stage Setup.jpg',
                                          style: BnzTypography.subtitle(
                                            color: BnzColors.white,
                                          ),
                                        ),
                                      ],
                                    )
                                  : const Icon(Icons.camera_alt_outlined,
                                      color: BnzColors.white, size: 36),
                            ),
                            const SizedBox(height: 12),
                            if (_panel == 'capture')
                              Row(
                                mainAxisAlignment: MainAxisAlignment.end,
                                children: [
                                  TextButton(
                                    onPressed: () =>
                                        setState(() => _panel = 'none'),
                                    child: const Text('Cancel'),
                                  ),
                                  BnzCtaButton(
                                    label: 'Capture',
                                    compact: true,
                                    onPressed: () => setState(() {
                                      _photoCaptured = true;
                                      _panel = 'preview';
                                    }),
                                  ),
                                ],
                              )
                            else
                              Row(
                                mainAxisAlignment: MainAxisAlignment.end,
                                children: [
                                  TextButton(
                                    onPressed: () => setState(() {
                                      _photoCaptured = false;
                                      _panel = 'capture';
                                    }),
                                    child: const Text('Retake'),
                                  ),
                                  BnzCtaButton(
                                    label: 'Submit for Review',
                                    compact: true,
                                    onPressed: () {
                                      task.evidencePhoto = 'Stage Setup.jpg';
                                      task.status = 'Submitted';
                                      store.updateTask(
                                        task,
                                        updateType: 'Photo submitted',
                                        updateNote:
                                            'Attached — Stage Setup.jpg',
                                      );
                                      setState(() => _panel = 'none');
                                      showBnzToast(
                                          context, 'Photo attached · Submitted');
                                    },
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: BnzOutlineButton(
                            label: 'Reviewer Updates',
                            onPressed: () => Navigator.of(context)
                                .pushNamed(AppRoutes.updates),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: BnzOutlineButton(
                            label: 'Back to My Tasks',
                            onPressed: () => Navigator.of(context).pop(),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            BnzVendorBottomNav(
              activeIndex: 0,
              onSelect: (idx) => Navigator.of(context).pop(),
            ),
          ],
        ),
      ),
    );
  }
}
