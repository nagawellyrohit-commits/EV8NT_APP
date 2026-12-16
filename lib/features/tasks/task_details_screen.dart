import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';
import '../venue_planner/venue_file_io.dart';

class _StagedMedia {
  _StagedMedia({
    required this.id,
    required this.type,
    required this.fileName,
    this.bytes,
  }) : descCtrl = TextEditingController();

  final String id;
  final String type; // 'photo' | 'video'
  final String fileName;
  final Uint8List? bytes;
  final TextEditingController descCtrl;

  void dispose() => descCtrl.dispose();
}

/// Task Details — Execution Progress (0–10), Multi-Photo/Video Upload with
/// Individual Descriptions, Chronological Update History, Mark as Completed
/// (with immutable completion timestamp & manager notifications), and
/// Post-Completion Updates.
class TaskDetailsScreen extends StatefulWidget {
  const TaskDetailsScreen({super.key, this.taskId});

  final String? taskId;

  @override
  State<TaskDetailsScreen> createState() => _TaskDetailsScreenState();
}

class _TaskDetailsScreenState extends State<TaskDetailsScreen> {
  bool _syncedTask = false;
  int _draftProgress = 0;
  bool _postCompletionComposerOpen = false;
  final TextEditingController _updateDescCtrl = TextEditingController();
  final List<_StagedMedia> _stagedMedia = [];

  @override
  void dispose() {
    _updateDescCtrl.dispose();
    for (final m in _stagedMedia) {
      m.dispose();
    }
    super.dispose();
  }

  /// Helper exposed for widget tests and media buttons to attach a photo or video.
  void stageMediaAttachment({
    required String type,
    required String fileName,
    Uint8List? bytes,
  }) {
    setState(() {
      _stagedMedia.add(
        _StagedMedia(
          id: 'tmed_${DateTime.now().millisecondsSinceEpoch}_${_stagedMedia.length + 1}',
          type: type,
          fileName: fileName,
          bytes: bytes,
        ),
      );
    });
  }

  Future<void> _pickMedia(String type) async {
    final picked = await pickUploadFile(
      accept: type == 'video' ? 'video/*' : 'image/*',
    );
    if (!mounted) return;
    if (picked != null) {
      stageMediaAttachment(
        type: type,
        fileName: picked.fileName,
        bytes: picked.bytes,
      );
      return;
    }
    // Non-web / cancelled fallback: only stage a demo file if user explicitly cancels?
    // No — respect cancel on web; only show toast when nothing picked.
  }

  void _removeStagedMedia(int index) {
    setState(() {
      final removed = _stagedMedia.removeAt(index);
      removed.dispose();
    });
  }

  void _saveUpdate(TaskModel task) {
    final store = BnzStoreProvider.of(context);
    final desc = _updateDescCtrl.text.trim();
    final hasProgressChange =
        !task.isCompleted && _draftProgress != task.progressScore;

    if (desc.isEmpty && _stagedMedia.isEmpty && !hasProgressChange) {
      showBnzToast(
        context,
        'Adjust progress, attach media, or enter an update description first.',
        isError: true,
      );
      return;
    }

    final actorName = store.activeUser?.fullName ?? store.activeUserName;
    final nowLabel = store.formatTimestampNow();

    final mediaItems = _stagedMedia
        .map(
          (m) => TaskMediaItem(
            id: m.id,
            type: m.type,
            fileName: m.fileName,
            description: m.descCtrl.text.trim(),
            bytes: m.bytes,
            uploadedByName: actorName,
            uploadedAtLabel: nowLabel,
          ),
        )
        .toList();

    final res = store.addTaskExecutionUpdate(
      taskId: task.id,
      progressScore: _draftProgress,
      description: desc,
      mediaItems: mediaItems,
    );
    if (!res.ok) {
      showBnzToast(context, res.error ?? 'Could not save update.', isError: true);
      return;
    }

    setState(() {
      _updateDescCtrl.clear();
      for (final m in _stagedMedia) {
        m.dispose();
      }
      _stagedMedia.clear();
      if (task.isCompleted) {
        _postCompletionComposerOpen = false;
      }
    });
    showBnzToast(
      context,
      task.isCompleted
          ? 'Post-completion update recorded.'
          : 'Task update saved (${task.progressScore}/10).',
    );
  }

  void _markCompleted(TaskModel task) {
    final store = BnzStoreProvider.of(context);
    final res = store.markTaskCompleted(taskId: task.id);
    if (!res.ok) {
      showBnzToast(
        context,
        res.error ?? 'Could not mark task completed.',
        isError: true,
      );
      return;
    }
    setState(() {
      _draftProgress = 10;
      _postCompletionComposerOpen = false;
    });
    showBnzToast(
      context,
      'Task marked as Completed. Managers have been notified.',
    );
  }

  ({String date, String time}) _splitDateTime(String raw) {
    final cleaned = raw.trim();
    if (cleaned.isEmpty) return (date: 'Not set', time: '');
    final parts = cleaned.split(',');
    if (parts.length >= 2) {
      return (date: parts.first.trim(), time: parts.sublist(1).join(',').trim());
    }
    final dotParts = cleaned.split('·');
    if (dotParts.length >= 2) {
      return (date: dotParts.first.trim(), time: dotParts.sublist(1).join('·').trim());
    }
    return (date: cleaned, time: '');
  }

  Color _statusBg(TaskModel t) {
    if (t.isCompleted) return BnzColors.successSurface;
    if (t.status == 'In Progress') return BnzColors.surfaceLavender;
    if (t.status == 'Not Started') return const Color(0xFFF9EAE5);
    return BnzColors.surfaceMuted;
  }

  Color _statusFg(TaskModel t) {
    if (t.isCompleted) return BnzColors.successGreen;
    if (t.status == 'In Progress') return BnzColors.primaryMagenta;
    if (t.status == 'Not Started') return const Color(0xFFA04B32);
    return BnzColors.textSecondary;
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final task = store.tasks.firstWhere(
      (t) => t.id == widget.taskId,
      orElse: () => store.tasks.first,
    );
    if (!_syncedTask) {
      _draftProgress = task.progressScore;
      _syncedTask = true;
    }

    final canEditTask =
        store.canPerformOnEvent(BnzActionPermission.editTask, task.eventName);
    final canUpdate = store.canUpdateAssignedTask(task);
    final canComplete = store.canCompleteAssignedTask(task);
    final canDeleteTask =
        store.canPerformOnEvent(BnzActionPermission.deleteTask, task.eventName);

    final startParts = _splitDateTime(task.startDateTime);
    final endParts = _splitDateTime(task.deadlineDateTime);
    final shownProgress = task.isCompleted ? 10 : _draftProgress;

    final showComposer =
        canUpdate && (!task.isCompleted || _postCompletionComposerOpen);

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Task Details',
              trailing: canEditTask
                  ? InkWell(
                      onTap: () => Navigator.of(context).pushNamed(
                        AppRoutes.editTask,
                        arguments: task.id,
                      ),
                      child: const Icon(
                        Icons.edit_outlined,
                        color: BnzColors.white,
                        size: 20,
                      ),
                    )
                  : null,
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 26),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // 1. Phase / Category + Status pill
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${task.normalizedPhaseLabel.toUpperCase()} / ${task.category.toUpperCase()}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.dmSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.4,
                              color: BnzColors.textSecondary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        BnzStatusPill(
                          label: task.status,
                          backgroundColor: _statusBg(task),
                          textColor: _statusFg(task),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      task.name,
                      style: GoogleFonts.dmSans(
                        fontSize: 19,
                        fontWeight: FontWeight.w700,
                        color: BnzColors.inkPrimary,
                        height: 1.25,
                      ),
                    ),
                    if (task.description.trim().isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        task.description,
                        style: BnzTypography.body(
                          color: BnzColors.textSecondary,
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),

                    // Scheduled Start & Scheduled Completion
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Scheduled Start',
                                style: BnzTypography.caption(),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                startParts.date,
                                style: GoogleFonts.dmSans(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w700,
                                  color: BnzColors.inkPrimary,
                                ),
                              ),
                              if (startParts.time.isNotEmpty)
                                Text(
                                  startParts.time,
                                  style: BnzTypography.caption(),
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Scheduled Completion',
                                style: BnzTypography.caption(),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                endParts.date,
                                style: GoogleFonts.dmSans(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w700,
                                  color: BnzColors.inkPrimary,
                                ),
                              ),
                              if (endParts.time.isNotEmpty)
                                Text(
                                  endParts.time,
                                  style: BnzTypography.caption(),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    // Assignment metadata strip
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFAF7F9),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFEDE4EA)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Event: ${task.eventName}',
                            style: BnzTypography.caption(
                              color: BnzColors.inkPrimary,
                            ).copyWith(fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            'Assigned To: ${task.assignedToMemberName ?? task.assigneeVendor ?? 'Unassigned'}  ·  Assigned By: ${task.assignedByMemberName ?? 'BNZ Manager'}',
                            style: BnzTypography.caption(),
                          ),
                        ],
                      ),
                    ),

                    // Immutable Original Completion Stamp
                    if (task.isCompleted) ...[
                      const SizedBox(height: 12),
                      Container(
                        key: const ValueKey('task_completed_timestamp_banner'),
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        decoration: BoxDecoration(
                          color: BnzColors.successSurface,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: BnzColors.successGreen.withValues(alpha: 0.3),
                          ),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.check_circle_rounded,
                              size: 18,
                              color: BnzColors.successGreen,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Completed on ${task.completedAtLabel ?? 'Recorded'}',
                                    style: BnzTypography.caption(
                                      color: BnzColors.successGreen,
                                    ).copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  if ((task.completedByName ?? '').isNotEmpty)
                                    Text(
                                      'Marked completed by ${task.completedByName}',
                                      style: BnzTypography.caption(
                                        color: BnzColors.inkPrimary,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],

                    const SizedBox(height: 18),
                    const Divider(height: 1, color: Color(0xFFECE6EB)),
                    const SizedBox(height: 16),

                    // 2. Task Progress (0 to 10)
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Task Progress',
                            style: GoogleFonts.dmSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: BnzColors.inkPrimary,
                            ),
                          ),
                        ),
                        Text(
                          '$shownProgress/10',
                          key: const ValueKey('task_progress_score_label'),
                          style: GoogleFonts.dmSans(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: task.isCompleted
                                ? BnzColors.successGreen
                                : BnzColors.primaryMagenta,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    // 10 segmented step bars matching reference screenshots
                    Row(
                      children: List.generate(10, (i) {
                        final active = i < shownProgress;
                        return Expanded(
                          child: Container(
                            height: 6,
                            margin: EdgeInsets.only(right: i < 9 ? 4 : 0),
                            decoration: BoxDecoration(
                              color: active
                                  ? (task.isCompleted
                                      ? BnzColors.successGreen
                                      : BnzColors.primaryMagenta)
                                  : const Color(0xFFECE6EB),
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                        );
                      }),
                    ),
                    if (canUpdate && !task.isCompleted)
                      SliderTheme(
                        data: SliderTheme.of(context).copyWith(
                          activeTrackColor: BnzColors.primaryMagenta,
                          inactiveTrackColor: const Color(0xFFECE6EB),
                          thumbColor: BnzColors.primaryMagenta,
                          overlayColor:
                              BnzColors.primaryMagenta.withValues(alpha: 0.14),
                          trackHeight: 6,
                          thumbShape: const RoundSliderThumbShape(
                            enabledThumbRadius: 9,
                          ),
                        ),
                        child: Slider(
                          key: const ValueKey('task_progress_slider'),
                          value: _draftProgress.toDouble(),
                          min: 0,
                          max: 10,
                          divisions: 10,
                          label: '$_draftProgress/10',
                          onChanged: (v) =>
                              setState(() => _draftProgress = v.round()),
                        ),
                      )
                    else
                      const SizedBox(height: 10),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Not Started', style: BnzTypography.caption()),
                        Text(
                          '${shownProgress * 10}%',
                          style: BnzTypography.caption(
                            color: BnzColors.primaryMagenta,
                          ).copyWith(fontWeight: FontWeight.w600),
                        ),
                        Text('Fully Executed', style: BnzTypography.caption()),
                      ],
                    ),

                    // 3. Add Task Update / Post-Completion Update Composer
                    if (showComposer) ...[
                      const SizedBox(height: 18),
                      const Divider(height: 1, color: Color(0xFFECE6EB)),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              task.isCompleted
                                  ? 'Add Post-Completion Update'
                                  : 'Add Task Update',
                              style: GoogleFonts.dmSans(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: BnzColors.inkPrimary,
                              ),
                            ),
                          ),
                          if (task.isCompleted)
                            GestureDetector(
                              onTap: () => setState(
                                () => _postCompletionComposerOpen = false,
                              ),
                              child: const Icon(
                                Icons.close_rounded,
                                size: 19,
                                color: BnzColors.textSecondary,
                              ),
                            ),
                        ],
                      ),
                      if (task.isCompleted) ...[
                        const SizedBox(height: 4),
                        Text(
                          'Original completion date & time will remain unchanged.',
                          style: BnzTypography.caption(
                            color: BnzColors.primaryMagenta,
                          ),
                        ),
                      ],
                      const SizedBox(height: 12),
                      // Side-by-side Add Photos & Add Videos boxes
                      Row(
                        children: [
                          Expanded(
                            child: InkWell(
                              key: const ValueKey('task_add_photos_btn'),
                              onTap: () => _pickMedia('photo'),
                              borderRadius: BorderRadius.circular(12),
                              child: Container(
                                height: 78,
                                decoration: BoxDecoration(
                                  color: BnzColors.white,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: const Color(0xFFE4DCE2),
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(
                                      Icons.photo_camera_outlined,
                                      size: 22,
                                      color: BnzColors.primaryMagenta,
                                    ),
                                    const SizedBox(height: 5),
                                    Text(
                                      'Add Photos',
                                      style: BnzTypography.fieldLabel(
                                        color: BnzColors.inkPrimary,
                                      ).copyWith(fontSize: 12.5),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: InkWell(
                              key: const ValueKey('task_add_videos_btn'),
                              onTap: () => _pickMedia('video'),
                              borderRadius: BorderRadius.circular(12),
                              child: Container(
                                height: 78,
                                decoration: BoxDecoration(
                                  color: BnzColors.white,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: const Color(0xFFE4DCE2),
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(
                                      Icons.videocam_outlined,
                                      size: 23,
                                      color: BnzColors.primaryMagenta,
                                    ),
                                    const SizedBox(height: 5),
                                    Text(
                                      'Add Videos',
                                      style: BnzTypography.fieldLabel(
                                        color: BnzColors.inkPrimary,
                                      ).copyWith(fontSize: 12.5),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),

                      // Staged media attachments with individual text description per photo/video
                      if (_stagedMedia.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        for (var i = 0; i < _stagedMedia.length; i++) ...[
                          _buildStagedMediaCard(i, _stagedMedia[i]),
                          const SizedBox(height: 8),
                        ],
                      ],

                      const SizedBox(height: 12),
                      TextField(
                        key: const ValueKey('task_update_desc_field'),
                        controller: _updateDescCtrl,
                        maxLines: 3,
                        style: BnzTypography.body(),
                        decoration: InputDecoration(
                          hintText: 'Enter description of the update…',
                          hintStyle: BnzTypography.subtitle(),
                          filled: true,
                          fillColor: BnzColors.white,
                          contentPadding: const EdgeInsets.all(12),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide:
                                const BorderSide(color: Color(0xFFE4DCE2)),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide:
                                const BorderSide(color: Color(0xFFE4DCE2)),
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
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          const Icon(
                            Icons.schedule_rounded,
                            size: 14,
                            color: BnzColors.textSecondary,
                          ),
                          const SizedBox(width: 5),
                          Expanded(
                            child: Text(
                              'Date, time & updater name automatically recorded',
                              style: BnzTypography.caption(),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      BnzOutlineButton(
                        key: const ValueKey('task_save_update_btn'),
                        label: 'Save Update',
                        fullWidth: true,
                        onPressed: () => _saveUpdate(task),
                      ),
                    ],

                    const SizedBox(height: 20),
                    const Divider(height: 1, color: Color(0xFFECE6EB)),
                    const SizedBox(height: 16),

                    // 4. Task Update History (Chronological)
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Task Update History',
                            style: GoogleFonts.dmSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: BnzColors.inkPrimary,
                            ),
                          ),
                        ),
                        Text(
                          '${task.updateHistory.length} recorded',
                          style: BnzTypography.caption(
                            color: BnzColors.primaryMagenta,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (task.updateHistory.isEmpty)
                      Text(
                        'No updates recorded yet.',
                        style: BnzTypography.subtitle(),
                      )
                    else
                      for (final log in task.updateHistory) ...[
                        _buildHistoryCard(log),
                        const SizedBox(height: 12),
                      ],

                    const SizedBox(height: 16),

                    // 5. Primary Completion or Post-Completion Action
                    if (!task.isCompleted && canComplete)
                      BnzCtaButton(
                        key: const ValueKey('task_mark_completed_btn'),
                        label: 'Mark as Completed',
                        onPressed: () => _markCompleted(task),
                      )
                    else if (task.isCompleted &&
                        canUpdate &&
                        !_postCompletionComposerOpen)
                      BnzCtaButton(
                        key: const ValueKey('task_post_completion_add_btn'),
                        label: 'Edit / Add Update',
                        onPressed: () => setState(
                          () => _postCompletionComposerOpen = true,
                        ),
                      ),

                    if (canDeleteTask) ...[
                      const SizedBox(height: 12),
                      Center(
                        child: TextButton(
                          onPressed: () {
                            store.deleteTask(task.id);
                            showBnzToast(context, 'Task deleted');
                            Navigator.of(context).pop();
                          },
                          child: Text(
                            'Delete Task',
                            style: BnzTypography.caption(
                              color: BnzColors.errorCrimson,
                            ).copyWith(fontWeight: FontWeight.w600),
                          ),
                        ),
                      ),
                    ],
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

  Widget _buildStagedMediaCard(int index, _StagedMedia media) {
    final isVideo = media.type == 'video';
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFFAF6F9),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: BnzColors.borderSoftPlum),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 36,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: BnzColors.surfaceLavender,
                  borderRadius: BorderRadius.circular(8),
                ),
                alignment: Alignment.center,
                child: !isVideo &&
                        media.bytes != null &&
                        media.bytes!.isNotEmpty
                    ? Image.memory(
                        media.bytes!,
                        width: 44,
                        height: 36,
                        fit: BoxFit.cover,
                      )
                    : Icon(
                        isVideo
                            ? Icons.videocam_rounded
                            : Icons.photo_outlined,
                        size: 20,
                        color: BnzColors.primaryMagenta,
                      ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      media.fileName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BnzTypography.fieldLabel().copyWith(fontSize: 12),
                    ),
                    Text(
                      isVideo ? 'Video attachment' : 'Photo attachment',
                      style: BnzTypography.caption(),
                    ),
                  ],
                ),
              ),
              InkWell(
                onTap: () => _removeStagedMedia(index),
                child: const Padding(
                  padding: EdgeInsets.all(4),
                  child: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: BnzColors.textSecondary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          TextField(
            key: ValueKey('staged_media_desc_$index'),
            controller: media.descCtrl,
            style: BnzTypography.body().copyWith(fontSize: 12),
            decoration: InputDecoration(
              hintText: isVideo
                  ? 'Add description for this video…'
                  : 'Add description for this photo…',
              hintStyle: BnzTypography.caption(),
              isDense: true,
              filled: true,
              fillColor: BnzColors.white,
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
                borderSide: const BorderSide(color: Color(0xFFE4DCE2)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHistoryCard(TaskUpdateLog log) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: log.isCompletionEvent
            ? BnzColors.successSurface
            : BnzColors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: log.isCompletionEvent
              ? BnzColors.successGreen.withValues(alpha: 0.35)
              : (log.isPostCompletion
                  ? BnzColors.borderSoftPlum
                  : const Color(0xFFECE6EB)),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  log.summary,
                  style: GoogleFonts.dmSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: BnzColors.inkPrimary,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              BnzStatusPill(
                label: log.isCompletionEvent
                    ? 'Completed'
                    : (log.isPostCompletion
                        ? 'Post-Completion'
                        : '${log.progressScore}/10'),
                backgroundColor: log.isCompletionEvent
                    ? BnzColors.white
                    : (log.isPostCompletion
                        ? BnzColors.surfaceBlush
                        : BnzColors.surfaceLavender),
                textColor: log.isCompletionEvent
                    ? BnzColors.successGreen
                    : BnzColors.primaryMagenta,
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '${log.timestampLabel}  ·  ${log.updatedByName}',
            style: BnzTypography.caption(),
          ),
          if (log.mediaItems.isNotEmpty) ...[
            const SizedBox(height: 10),
            for (final item in log.mediaItems) ...[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 68,
                    height: 50,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(
                      color: BnzColors.surfaceLavender,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    alignment: Alignment.center,
                    child: !item.isVideo &&
                            item.bytes != null &&
                            item.bytes!.isNotEmpty
                        ? Image.memory(
                            item.bytes!,
                            width: 68,
                            height: 50,
                            fit: BoxFit.cover,
                          )
                        : (!item.isVideo && item.assetPreview != null
                            ? Image.asset(
                                item.assetPreview!,
                                width: 68,
                                height: 50,
                                fit: BoxFit.cover,
                              )
                            : Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    item.isVideo
                                        ? Icons.play_circle_outline_rounded
                                        : Icons.photo_outlined,
                                    size: 20,
                                    color: BnzColors.primaryMagenta,
                                  ),
                                  Text(
                                    item.isVideo ? 'VIDEO' : 'PHOTO',
                                    style: BnzTypography.caption(
                                      color: BnzColors.primaryMagenta,
                                    ).copyWith(
                                      fontSize: 8.5,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              )),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.fileName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: BnzTypography.caption(
                            color: BnzColors.inkPrimary,
                          ).copyWith(fontWeight: FontWeight.w600),
                        ),
                        if (item.description.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            item.description,
                            style: BnzTypography.body(
                              color: BnzColors.textSecondary,
                            ).copyWith(fontSize: 12),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
            ],
          ],
        ],
      ),
    );
  }
}
