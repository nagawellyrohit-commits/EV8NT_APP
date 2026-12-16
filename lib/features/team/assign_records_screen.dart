import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2870:102 (Assign Clients), 2870:126 (Assign Events), 2870:150 (Assign Tasks).
class AssignRecordsScreen extends StatefulWidget {
  const AssignRecordsScreen({
    super.key,
    required this.memberId,
    required this.kind, // clients | events | tasks
  });

  final String memberId;
  final String kind;

  @override
  State<AssignRecordsScreen> createState() => _AssignRecordsScreenState();
}

class _AssignRecordsScreenState extends State<AssignRecordsScreen> {
  bool _init = false;
  late TeamMemberModel _member;
  late Set<String> _selected;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    _member = store.teamMembers.firstWhere(
      (m) => m.id == widget.memberId,
      orElse: () => store.teamMembers.first,
    );
    _selected = Set<String>.from(switch (widget.kind) {
      'events' => _member.assignedEvents,
      'tasks' => _member.assignedTasks,
      _ => _member.assignedClients,
    });
    _init = true;
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final title = switch (widget.kind) {
      'events' => 'Assign Events',
      'tasks' => 'Assign Tasks',
      _ => 'Assign Clients',
    };
    final options = switch (widget.kind) {
      'events' => store.events.map((e) => e.name).toList(),
      'tasks' => store.tasks.map((t) => t.name).toList(),
      _ => store.clients.map((c) => c.companyName).toList(),
    };

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            BnzBannerHeader(title: title),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Select records for this team member',
                      style: BnzTypography.subtitle(),
                    ),
                    const SizedBox(height: 16),
                    Expanded(
                      child: ListView.separated(
                        itemCount: options.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (context, i) {
                          final label = options[i];
                          final checked = _selected.contains(label);
                          return BnzCard(
                            onTap: () => setState(() {
                              if (checked) {
                                _selected.remove(label);
                              } else {
                                _selected.add(label);
                              }
                            }),
                            borderColor: checked
                                ? BnzColors.primaryMagenta
                                : BnzColors.borderCard,
                            backgroundColor: checked
                                ? BnzColors.surfaceBlush
                                : BnzColors.white,
                            child: Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    label,
                                    style: BnzTypography.fieldLabel(),
                                  ),
                                ),
                                Icon(
                                  checked
                                      ? Icons.check_circle
                                      : Icons.radio_button_unchecked,
                                  color: checked
                                      ? BnzColors.primaryMagenta
                                      : BnzColors.textMuted,
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                    BnzCtaButton(
                      label: 'Save',
                      width: double.infinity,
                      onPressed: () {
                        if (widget.kind == 'events') {
                          _member.assignedEvents = _selected.toList();
                        } else if (widget.kind == 'tasks') {
                          _member.assignedTasks = _selected.toList();
                        } else {
                          _member.assignedClients = _selected.toList();
                        }
                        store.updateTeamMember(_member);
                        showBnzToast(context, '$title updated');
                        Navigator.of(context).pop();
                      },
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.team),
          ],
        ),
      ),
    );
  }
}
