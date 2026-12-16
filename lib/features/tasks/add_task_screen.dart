import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Task Creation & Assignment under Event, Phase, Category, Assigned To & Assigned By.
class AddTaskScreen extends StatefulWidget {
  const AddTaskScreen({super.key});

  @override
  State<AddTaskScreen> createState() => _AddTaskScreenState();
}

class _AddTaskScreenState extends State<AddTaskScreen> {
  String? _client;
  String? _event;
  String _phase = 'Pre-Event';
  String? _category;
  String? _assignedToName;
  String? _start;
  String? _deadline;
  bool _creatingCategory = false;

  final _newCatCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _descCtrl = TextEditingController();

  @override
  void dispose() {
    _newCatCtrl.dispose();
    _nameCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  void _createTask() {
    if (_client == null || _event == null || _nameCtrl.text.trim().isEmpty) {
      showBnzToast(
        context,
        'Complete Client, Event, and Task Name before creating.',
        isError: true,
      );
      return;
    }
    final startDt = BnzInlineTimePicker.parseDateTime(
      _start,
      BnzInlineDatePicker.parseDate(_start),
    );
    final deadlineDt = BnzInlineTimePicker.parseDateTime(
      _deadline,
      BnzInlineDatePicker.parseDate(_deadline),
    );
    if (startDt != null && deadlineDt != null && deadlineDt.isBefore(startDt)) {
      showBnzToast(
        context,
        'End date and time must be on or after the start date and time.',
        isError: true,
      );
      return;
    }

    final store = BnzStoreProvider.of(context);
    final assignedMember = _assignedToName == null
        ? null
        : store.teamMembers
            .where((m) => m.fullName == _assignedToName)
            .firstOrNull;
    final assignedByUser = store.activeUser;
    final assignedByName = assignedByUser?.fullName ?? store.activeUserName;

    store.addTask(
      TaskModel(
        id: 'tk_${DateTime.now().millisecondsSinceEpoch}',
        name: _nameCtrl.text.trim(),
        clientName: _client!,
        eventName: _event!,
        phase: _phase,
        category: _category ?? 'Production',
        startDateTime: _start ?? '10/12/2026, 09:00',
        deadlineDateTime: _deadline ?? '10/12/2026, 18:00',
        description: _descCtrl.text.trim(),
        status: assignedMember != null ? 'Not Started' : 'Unassigned',
        assignedToMemberId: assignedMember?.id,
        assignedToMemberName: assignedMember?.fullName,
        assignedByMemberId: assignedByUser?.id ?? store.activeUserId,
        assignedByMemberName: assignedByName,
        supervisorName: assignedMember?.fullName,
        progressScore: 0,
      ),
    );
    showBnzToast(
      context,
      assignedMember != null
          ? 'Task created & assigned to ${assignedMember.fullName}'
          : 'Task Created Successfully',
    );
    Navigator.of(context).pushReplacementNamed(AppRoutes.taskDirectory);
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final clientNames = store.scopedClients.map((c) => c.companyName).toList();
    final eventNames = store.scopedEvents
        .where((e) => _client == null || e.clientName == _client)
        .map((e) => e.name)
        .toList();
    final teamNames = store.teamMembers
        .where((m) => m.teamScope == 'BNZ Team' && m.status == 'Active')
        .map((m) => m.fullName)
        .toList();
    final managerName = store.activeUser?.fullName ?? store.activeUserName;

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Task'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzInlineDropdown(
                      label: 'Client*',
                      placeholder: 'Select Client',
                      options: clientNames,
                      value: _client,
                      onChanged: (v) => setState(() {
                        _client = v;
                        _event = null;
                      }),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Event*',
                      placeholder: 'Select Event',
                      options: eventNames.isEmpty
                          ? store.scopedEvents.map((e) => e.name).toList()
                          : eventNames,
                      value: _event,
                      onChanged: (v) => setState(() => _event = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Phase*',
                      placeholder: 'Pre-Event',
                      options: const ['Pre-Event', 'Live', 'Post-Event'],
                      value: _phase,
                      onChanged: (v) => setState(() => _phase = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Category*',
                      placeholder: 'Select Category',
                      options: store.taskCategories,
                      value: _category,
                      onChanged: (v) => setState(() => _category = v),
                      trailingLabelAction: GestureDetector(
                        onTap: () => setState(
                            () => _creatingCategory = !_creatingCategory),
                        child: Text('+ Create New', style: BnzTypography.badge()),
                      ),
                    ),
                    if (_creatingCategory) ...[
                      const SizedBox(height: 10),
                      BnzCard(
                        backgroundColor: BnzColors.surfaceBlush,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            BnzTextField(
                              label: 'Category Name*',
                              controller: _newCatCtrl,
                              hintText: 'Enter Category Name',
                            ),
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                TextButton(
                                  onPressed: () => setState(
                                      () => _creatingCategory = false),
                                  child: const Text('Cancel'),
                                ),
                                const SizedBox(width: 8),
                                BnzCtaButton(
                                  label: 'Add Category',
                                  compact: true,
                                  onPressed: () {
                                    final name = _newCatCtrl.text.trim();
                                    if (name.isNotEmpty) {
                                      store.addTaskCategory(name);
                                      setState(() {
                                        _category = name;
                                        _newCatCtrl.clear();
                                        _creatingCategory = false;
                                      });
                                    }
                                  },
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Task Name*',
                      controller: _nameCtrl,
                      hintText: 'Photo Op – Outdoor Area, West Wing',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Task Description',
                      controller: _descCtrl,
                      hintText: 'Detailed scope of work…',
                      maxLines: 3,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Assigned To',
                      placeholder: 'Select Team Member',
                      options: teamNames,
                      value: _assignedToName,
                      onChanged: (v) => setState(() => _assignedToName = v),
                    ),
                    const SizedBox(height: 14),
                    Text('Assigned By', style: BnzTypography.fieldLabel()),
                    const SizedBox(height: 6),
                    Container(
                      width: double.infinity,
                      height: 44,
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF5F3F5),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: BnzColors.borderDefault),
                      ),
                      alignment: Alignment.centerLeft,
                      child: Text(
                        managerName,
                        style: BnzTypography.body(color: BnzColors.textSecondary),
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'Start Date & Time*',
                      value: _start,
                      placeholder: 'DD / MM / YYYY · HH : MM',
                      onSelected: (v) => setState(() => _start = v),
                    ),
                    const SizedBox(height: 14),
                    BnzDateTimePickerField(
                      label: 'End Date & Time*',
                      value: _deadline,
                      placeholder: 'DD / MM / YYYY · HH : MM',
                      firstDate: BnzInlineDatePicker.parseDate(_start),
                      onSelected: (v) => setState(() => _deadline = v),
                    ),
                    const SizedBox(height: 24),
                    BnzCtaButton(
                      key: const ValueKey('add_task_create_btn'),
                      label: 'Create Task',
                      onPressed: _createTask,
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
