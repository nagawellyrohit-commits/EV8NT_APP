import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2733:93 — Edit Task verbatim.
class EditTaskScreen extends StatefulWidget {
  const EditTaskScreen({super.key, this.taskId});

  final String? taskId;

  @override
  State<EditTaskScreen> createState() => _EditTaskScreenState();
}

class _EditTaskScreenState extends State<EditTaskScreen> {
  bool _init = false;
  late TaskModel _task;
  late TextEditingController _nameCtrl;
  String? _event;
  String? _phaseCategory;
  String? _start;
  String? _deadline;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    _task = store.tasks.firstWhere(
      (t) => t.id == widget.taskId,
      orElse: () => store.tasks.first,
    );
    _nameCtrl = TextEditingController(text: _task.name);
    _event = _task.eventName;
    _phaseCategory = '${_task.phase} · ${_task.category}';
    _start = _task.startDateTime;
    _deadline = _task.deadlineDateTime;
    _init = true;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Edit Task'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzTextField(label: 'Task Name', controller: _nameCtrl),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Event',
                      placeholder: 'Select Event',
                      options: store.events.map((e) => e.name).toList(),
                      value: _event,
                      onChanged: (v) => setState(() => _event = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Phase & Category',
                      placeholder: 'Live · Stage',
                      options: const [
                        'Pre · Stage',
                        'Live · Stage',
                        'Live · Lighting',
                        'Post · Stage',
                      ],
                      value: _phaseCategory,
                      onChanged: (v) => setState(() => _phaseCategory = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'Start',
                      value: _start,
                      placeholder: 'Select Start Date and Time',
                      onSelected: (v) => setState(() => _start = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'Deadline',
                      value: _deadline,
                      placeholder: 'Select Deadline Date and Time',
                      firstDate: BnzInlineDatePicker.parseDate(_start),
                      onSelected: (v) => setState(() => _deadline = v),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Done',
                      width: double.infinity,
                      onPressed: () {
                        final startDt = BnzInlineTimePicker.parseDateTime(
                          _start,
                          BnzInlineDatePicker.parseDate(_start),
                        );
                        final deadlineDt = BnzInlineTimePicker.parseDateTime(
                          _deadline,
                          BnzInlineDatePicker.parseDate(_deadline),
                        );
                        if (startDt != null &&
                            deadlineDt != null &&
                            deadlineDt.isBefore(startDt)) {
                          showBnzToast(
                            context,
                            'Deadline must be on or after the start date and time.',
                            isError: true,
                          );
                          return;
                        }
                        _task.name = _nameCtrl.text.trim();
                        _task.eventName = _event ?? _task.eventName;
                        if (_phaseCategory != null &&
                            _phaseCategory!.contains(' · ')) {
                          final parts = _phaseCategory!.split(' · ');
                          _task.phase = parts[0];
                          _task.category = parts[1];
                        }
                        _task.startDateTime = _start ?? _task.startDateTime;
                        _task.deadlineDateTime =
                            _deadline ?? _task.deadlineDateTime;
                        store.updateTask(_task);
                        showBnzToast(context, 'Task updated');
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
