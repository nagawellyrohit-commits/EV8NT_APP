import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2015:44 — Edit Team Member verbatim.
class EditTeamMemberScreen extends StatefulWidget {
  const EditTeamMemberScreen({super.key, this.memberId});

  final String? memberId;

  @override
  State<EditTeamMemberScreen> createState() => _EditTeamMemberScreenState();
}

class _EditTeamMemberScreenState extends State<EditTeamMemberScreen> {
  bool _init = false;
  late TeamMemberModel _member;
  late TextEditingController _firstCtrl;
  late TextEditingController _lastCtrl;
  late TextEditingController _codeCtrl;
  late TextEditingController _desigCtrl;
  late TextEditingController _emailCtrl;
  late TextEditingController _mobileCtrl;
  String? _status;
  String? _manager;
  String? _role;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_init) return;
    final store = BnzStoreProvider.of(context);
    _member = store.teamMembers.firstWhere(
      (m) => m.id == widget.memberId,
      orElse: () => store.teamMembers.first,
    );
    _firstCtrl = TextEditingController(text: _member.firstName);
    _lastCtrl = TextEditingController(text: _member.lastName);
    _codeCtrl = TextEditingController(text: _member.employeeCode);
    _desigCtrl = TextEditingController(text: _member.designation);
    _emailCtrl = TextEditingController(text: _member.email);
    _mobileCtrl = TextEditingController(text: _member.mobile);
    _status = _member.status;
    _manager = _member.reportingManager;
    _role = _member.systemAccessRole;
    _init = true;
  }

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _codeCtrl.dispose();
    _desigCtrl.dispose();
    _emailCtrl.dispose();
    _mobileCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final eligibleManagers = store.eligibleManagersFor(
      teamScope: _member.teamScope,
      clientName: _member.clientName,
      workspaceId: _member.workspaceId,
      excludeMemberId: _member.id,
    );
    final managerOptions = <String>[
      ...eligibleManagers.map((m) => m.fullName),
      'Unassigned',
    ];
    if (_manager != null &&
        _manager!.isNotEmpty &&
        !managerOptions.contains(_manager)) {
      managerOptions.insert(0, _manager!);
    }

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Edit Team Member'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: BnzAvatar(
                        initials: _member.initials,
                        imageAsset: _member.photoAsset,
                        photoBytes: _member.photoBytes,
                        size: 64,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: BnzTextField(
                            label: 'First Name*',
                            controller: _firstCtrl,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: BnzTextField(
                            label: 'Last Name*',
                            controller: _lastCtrl,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Employee Code (Optional)',
                      controller: _codeCtrl,
                      hintText: 'Enter Employee Code',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Designation*',
                      controller: _desigCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Email ID*',
                      controller: _emailCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Mobile No.*',
                      controller: _mobileCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Status',
                      placeholder: 'Active',
                      options: const ['Active', 'Inactive'],
                      value: _status,
                      onChanged: (v) => setState(() => _status = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Reporting Manager (Optional)',
                      placeholder: 'Unassigned',
                      options: managerOptions,
                      value: _manager,
                      onChanged: (v) => setState(() => _manager = v),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'System Access Role*',
                      placeholder: 'Select Role',
                      options: const [
                        'Administrator',
                        'Event Coordinator',
                        'Team Member',
                      ],
                      value: _role,
                      onChanged: (v) => setState(() => _role = v),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Save Changes',
                      width: double.infinity,
                      onPressed: () {
                        _member.firstName = _firstCtrl.text.trim();
                        _member.lastName = _lastCtrl.text.trim();
                        _member.employeeCode = _codeCtrl.text.trim();
                        _member.designation = _desigCtrl.text.trim();
                        _member.email = _emailCtrl.text.trim();
                        _member.mobile = _mobileCtrl.text.trim();
                        _member.status = _status ?? 'Active';
                        final matchedManager = eligibleManagers
                            .where((m) => m.fullName == _manager)
                            .firstOrNull;
                        if (_manager == 'Unassigned' || _manager == null) {
                          _member.reportingManager = 'Unassigned';
                          _member.reportingManagerId = null;
                        } else if (matchedManager != null) {
                          _member.reportingManager = matchedManager.fullName;
                          _member.reportingManagerId = matchedManager.id;
                        } else {
                          _member.reportingManager = _manager!;
                        }
                        _member.systemAccessRole =
                            _role ?? _member.systemAccessRole;
                        store.updateTeamMember(_member);
                        showBnzToast(context, 'Changes Saved Successfully');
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
