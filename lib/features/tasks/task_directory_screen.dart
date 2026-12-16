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
import '../../data/models/bnz_permissions.dart';
import '../../data/store/store_provider.dart';

/// Task Directory — My Tasks (for assigned team members) & All Tasks (manager view).
class TaskDirectoryScreen extends StatefulWidget {
  const TaskDirectoryScreen({super.key});

  @override
  State<TaskDirectoryScreen> createState() => _TaskDirectoryScreenState();
}

class _TaskDirectoryScreenState extends State<TaskDirectoryScreen> {
  bool _tabInitialized = false;
  int _tab = 0; // 0 = My Tasks, 1 = All Tasks
  String? _selectedClient;
  String? _selectedEvent;
  String _phase = 'All';
  String _assignment = 'All';

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_tabInitialized) {
      final store = BnzStoreProvider.of(context);
      // Default to My Tasks for assigned team members; All Tasks for Admin if no self-assigned tasks
      _tab = store.myAssignedTasks.isNotEmpty ? 0 : 1;
      _tabInitialized = true;
    }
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

  bool _matchesPhase(TaskModel t, String phaseFilter) {
    if (phaseFilter == 'All') return true;
    final norm = t.normalizedPhaseLabel.toLowerCase();
    switch (phaseFilter) {
      case 'Pre-Event':
        return norm.startsWith('pre');
      case 'Live':
        return norm == 'live';
      case 'Post-Event':
        return norm.startsWith('post');
      default:
        return true;
    }
  }

  Widget _buildTaskCard(BuildContext context, TaskModel task) {
    return BnzCard(
      onTap: () => Navigator.of(context).pushNamed(
        AppRoutes.taskDetails,
        arguments: task.id,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  '${task.normalizedPhaseLabel.toUpperCase()} / ${task.category.toUpperCase()}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(color: BnzColors.textSecondary)
                      .copyWith(fontSize: 10.5, fontWeight: FontWeight.w600),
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
          const SizedBox(height: 6),
          Text(
            task.name,
            style: BnzTypography.cardTitle(),
          ),
          const SizedBox(height: 4),
          Text(
            task.eventName,
            style: BnzTypography.subtitle(),
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: Text(
                  'Assigned To: ${task.assignedToMemberName ?? task.assigneeVendor ?? 'Unassigned'}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(),
                ),
              ),
              Text(
                '${task.progressScore}/10',
                style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                    .copyWith(fontWeight: FontWeight.w700),
              ),
            ],
          ),
          const SizedBox(height: 6),
          // Compact 10-segment progress bar
          Row(
            children: List.generate(10, (idx) {
              final filled = idx < task.progressScore;
              return Expanded(
                child: Container(
                  height: 4,
                  margin: EdgeInsets.only(right: idx < 9 ? 3 : 0),
                  decoration: BoxDecoration(
                    color: filled
                        ? (task.isCompleted
                            ? BnzColors.successGreen
                            : BnzColors.primaryMagenta)
                        : const Color(0xFFECE6EB),
                    borderRadius: BorderRadius.circular(3),
                  ),
                ),
              );
            }),
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Due · ${task.deadlineDateTime}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: BnzTypography.caption(),
                ),
              ),
              if (task.updateHistory.isNotEmpty)
                Text(
                  '${task.updateHistory.length} update(s)',
                  style: BnzTypography.caption(color: BnzColors.primaryMagenta),
                ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final myTasks = store.myAssignedTasks;
    final clientNames = store.scopedClients.map((c) => c.companyName).toList();
    final eventNames = store.scopedEvents
        .where((e) => _selectedClient == null || e.clientName == _selectedClient)
        .map((e) => e.name)
        .toList();

    final allFiltered = store.scopedTasks.where((t) {
      if (_selectedClient != null && t.clientName != _selectedClient) {
        return false;
      }
      if (_selectedEvent != null && t.eventName != _selectedEvent) return false;
      if (!_matchesPhase(t, _phase)) return false;
      if (_assignment == 'Assigned' && !t.isAssigned) return false;
      if (_assignment == 'Unassigned' && t.isAssigned) return false;
      return true;
    }).toList();

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Tasks'),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Segmented switcher: My Tasks | All Tasks
                    Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        color: BnzColors.surfaceLavender,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: GestureDetector(
                              key: const ValueKey('tasks_tab_my'),
                              onTap: () => setState(() => _tab = 0),
                              child: Container(
                                height: 36,
                                decoration: BoxDecoration(
                                  color: _tab == 0
                                      ? BnzColors.white
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  'My Tasks (${myTasks.length})',
                                  style: BnzTypography.fieldLabel(
                                    color: _tab == 0
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.textSecondary,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            child: GestureDetector(
                              key: const ValueKey('tasks_tab_all'),
                              onTap: () => setState(() => _tab = 1),
                              child: Container(
                                height: 36,
                                decoration: BoxDecoration(
                                  color: _tab == 1
                                      ? BnzColors.white
                                      : Colors.transparent,
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  'All Tasks (${allFiltered.length})',
                                  style: BnzTypography.fieldLabel(
                                    color: _tab == 1
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.textSecondary,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    if (_tab == 0)
                      Expanded(
                        child: myTasks.isEmpty
                            ? Center(
                                child: Text(
                                  'No tasks assigned to you yet.',
                                  style: BnzTypography.subtitle(),
                                ),
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.only(bottom: 10),
                                itemCount: myTasks.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(height: 12),
                                itemBuilder: (context, i) =>
                                    _buildTaskCard(context, myTasks[i]),
                              ),
                      )
                    else ...[
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Client', style: BnzTypography.fieldLabel()),
                                const SizedBox(height: 6),
                                BnzDownwardDropdown<String>(
                                  value: _selectedClient ?? 'All Clients',
                                  height: 44,
                                  borderRadius: 12,
                                  borderColor: const Color(0xFFE6DFE4),
                                  options: [
                                    for (final c in ['All Clients', ...clientNames])
                                      BnzDropdownOption<String>(
                                        value: c,
                                        label: c,
                                      ),
                                  ],
                                  onChanged: (v) => setState(() {
                                    _selectedClient =
                                        v == 'All Clients' ? null : v;
                                    _selectedEvent = null;
                                  }),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Event', style: BnzTypography.fieldLabel()),
                                const SizedBox(height: 6),
                                BnzDownwardDropdown<String>(
                                  value: _selectedEvent ?? 'All Events',
                                  height: 44,
                                  borderRadius: 12,
                                  borderColor: const Color(0xFFE6DFE4),
                                  options: [
                                    for (final e in [
                                      'All Events',
                                      ...(eventNames.isEmpty
                                          ? store.scopedEvents
                                              .map((ev) => ev.name)
                                              .toList()
                                          : eventNames),
                                    ])
                                      BnzDropdownOption<String>(
                                        value: e,
                                        label: e,
                                      ),
                                  ],
                                  onChanged: (v) => setState(() =>
                                      _selectedEvent =
                                          v == 'All Events' ? null : v),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Phase', style: BnzTypography.fieldLabel()),
                                const SizedBox(height: 6),
                                BnzDownwardDropdown<String>(
                                  value: _phase,
                                  height: 44,
                                  borderRadius: 12,
                                  borderColor: const Color(0xFFE6DFE4),
                                  options: const [
                                    BnzDropdownOption<String>(
                                      value: 'All',
                                      label: 'All Phases',
                                    ),
                                    BnzDropdownOption<String>(
                                      value: 'Pre-Event',
                                      label: 'Pre-Event',
                                    ),
                                    BnzDropdownOption<String>(
                                      value: 'Live',
                                      label: 'Live',
                                    ),
                                    BnzDropdownOption<String>(
                                      value: 'Post-Event',
                                      label: 'Post-Event',
                                    ),
                                  ],
                                  onChanged: (v) => setState(() => _phase = v),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Assignment',
                                    style: BnzTypography.fieldLabel()),
                                const SizedBox(height: 6),
                                BnzDownwardDropdown<String>(
                                  value: _assignment,
                                  height: 44,
                                  borderRadius: 12,
                                  borderColor: const Color(0xFFE6DFE4),
                                  options: const [
                                    BnzDropdownOption<String>(
                                      value: 'All',
                                      label: 'All Tasks',
                                    ),
                                    BnzDropdownOption<String>(
                                      value: 'Assigned',
                                      label: 'Assigned',
                                    ),
                                    BnzDropdownOption<String>(
                                      value: 'Unassigned',
                                      label: 'Unassigned',
                                    ),
                                  ],
                                  onChanged: (v) =>
                                      setState(() => _assignment = v),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Expanded(
                        child: allFiltered.isEmpty
                            ? Center(
                                child: Text(
                                  'No tasks matching filters',
                                  style: BnzTypography.subtitle(),
                                ),
                              )
                            : ListView.separated(
                                padding: const EdgeInsets.only(bottom: 10),
                                itemCount: allFiltered.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(height: 12),
                                itemBuilder: (context, i) =>
                                    _buildTaskCard(context, allFiltered[i]),
                              ),
                      ),
                    ],

                    if (store.canPerform(BnzActionPermission.addTask))
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Center(
                          child: BnzCtaButton(
                            key: const ValueKey('task_dir_add_btn'),
                            label: 'Add Task',
                            onPressed: () => Navigator.of(context)
                                .pushNamed(AppRoutes.addTask),
                          ),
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
