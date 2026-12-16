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

/// Figma 2015:2 (Choose Team) + 2025:2 (BNZ Team) + 2025:77/152/227/302 (Client Team)
/// + 2037:15 (System Access Role Picker).
class AddTeamMemberScreen extends StatefulWidget {
  const AddTeamMemberScreen({super.key});

  @override
  State<AddTeamMemberScreen> createState() => _AddTeamMemberScreenState();
}

class _AddTeamMemberScreenState extends State<AddTeamMemberScreen> {
  String? _teamScope; // BNZ Team | Client Team
  String? _selectedClient;
  String? _reportingManager;
  String? _accessRole;
  String? _photoFile;

  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _codeCtrl = TextEditingController();
  final _desigCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();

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

  Future<void> _pickSystemAccessRole() async {
    final customCtrl = TextEditingController();
    final picked = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        title: Text('System Access Role*', style: BnzTypography.cardTitle()),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final role in [
              'Administrator',
              'Event Coordinator',
              'Team Member',
            ])
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(role, style: BnzTypography.body()),
                onTap: () => Navigator.of(ctx).pop(role),
              ),
            const Divider(),
            TextField(
              controller: customCtrl,
              decoration: const InputDecoration(
                hintText: 'Or enter custom role',
                isDense: true,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () {
              final v = customCtrl.text.trim();
              Navigator.of(ctx).pop(v.isEmpty ? null : v);
            },
            child: Text(
              'Save role',
              style: BnzTypography.fieldLabel(color: BnzColors.primaryMagenta),
            ),
          ),
        ],
      ),
    );
    customCtrl.dispose();
    if (picked != null && mounted) {
      setState(() => _accessRole = picked);
    }
  }

  void _submit() {
    if (_teamScope == null ||
        (_teamScope == 'Client Team' && _selectedClient == null) ||
        _accessRole == null) {
      showBnzToast(
        context,
        'Please select Team, Client (if applicable), and System Access Role.',
        isError: true,
      );
      return;
    }
    final store = BnzStoreProvider.of(context);
    final isClientTeam = _teamScope == 'Client Team';
    final matchedClient = isClientTeam && _selectedClient != null
        ? store.clients.where((c) => c.companyName == _selectedClient).firstOrNull
        : null;
    final eligibleManagers = store.eligibleManagersFor(
      teamScope: _teamScope!,
      clientName: _selectedClient,
    );
    final selectedManager = eligibleManagers
        .where((m) => m.fullName == _reportingManager)
        .firstOrNull;
    final member = TeamMemberModel(
      id: 'tm_${DateTime.now().millisecondsSinceEpoch}',
      firstName:
          _firstCtrl.text.trim().isEmpty ? 'Aarav' : _firstCtrl.text.trim(),
      lastName: _lastCtrl.text.trim().isEmpty ? 'Mehta' : _lastCtrl.text.trim(),
      employeeCode: _codeCtrl.text.trim(),
      designation: _desigCtrl.text.trim().isEmpty
          ? 'Event Manager'
          : _desigCtrl.text.trim(),
      email: _emailCtrl.text.trim().isEmpty
          ? 'member@example.com'
          : _emailCtrl.text.trim(),
      mobile: _mobileCtrl.text.trim().isEmpty
          ? '+91 98200 41021'
          : _mobileCtrl.text.trim(),
      teamScope: _teamScope!,
      clientName: _selectedClient,
      clientId: matchedClient?.id,
      workspaceId: isClientTeam
          ? 'ws_${matchedClient?.id ?? "cl_abc"}'
          : 'ws_bnz',
      workspaceName:
          isClientTeam ? (_selectedClient ?? 'Client Workspace') : 'BNZ Luxury World',
      reportingManager: selectedManager?.fullName ??
          (_reportingManager == null || _reportingManager == 'Skip for now'
              ? 'Unassigned'
              : _reportingManager!),
      reportingManagerId: selectedManager?.id,
      systemAccessRole: _accessRole!,
      assignedClients:
          _selectedClient != null ? [_selectedClient!] : ['ABC Enterprises'],
    );
    store.addTeamMember(member);
    showBnzToast(context, 'Team member added');
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.memberProfile,
      arguments: member.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final clientNames = store.clients.map((c) => c.companyName).toList();
    final canPickManager = _teamScope == 'BNZ Team' ||
        (_teamScope == 'Client Team' && _selectedClient != null);
    final managerOptions = canPickManager
        ? <String>[
            ...store
                .eligibleManagersFor(
                  teamScope: _teamScope!,
                  clientName: _selectedClient,
                )
                .map((m) => m.fullName),
            'Unassigned',
          ]
        : const <String>['Unassigned'];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Team Member'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Which team are you adding to?',
                      style: BnzTypography.cardTitle(),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: ['BNZ Team', 'Client Team'].map((scope) {
                        final active = _teamScope == scope;
                        return Expanded(
                          child: Padding(
                            padding: EdgeInsets.only(
                              right: scope == 'BNZ Team' ? 10 : 0,
                            ),
                            child: GestureDetector(
                              onTap: () => setState(() {
                                _teamScope = scope;
                                _reportingManager = null;
                                if (scope == 'BNZ Team') {
                                  _selectedClient = null;
                                }
                              }),
                              child: Container(
                                height: 44,
                                decoration: BoxDecoration(
                                  color: active
                                      ? BnzColors.surfaceLavender
                                      : BnzColors.white,
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                    color: active
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.borderDefault,
                                  ),
                                ),
                                alignment: Alignment.center,
                                child: Text(
                                  scope,
                                  style: BnzTypography.fieldLabel(
                                    color: active
                                        ? BnzColors.primaryMagenta
                                        : BnzColors.inkPrimary,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    if (_teamScope == 'Client Team') ...[
                      const SizedBox(height: 14),
                      BnzInlineDropdown(
                        label: 'Client*',
                        placeholder: 'Select Client',
                        options: clientNames,
                        value: _selectedClient,
                        onChanged: (v) => setState(() {
                          _selectedClient = v;
                          _reportingManager = null;
                        }),
                      ),
                    ],
                    const SizedBox(height: 16),
                    BnzFileUploadBox(
                      label: '+  Add Profile Photo',
                      helperText: '',
                      attachedFileName: _photoFile,
                      onTap: () =>
                          setState(() => _photoFile = 'profile_photo.png'),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: BnzTextField(
                            label: 'First Name*',
                            controller: _firstCtrl,
                            hintText: 'Aarav',
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: BnzTextField(
                            label: 'Last Name*',
                            controller: _lastCtrl,
                            hintText: 'Mehta',
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Employee Code (Optional)',
                      controller: _codeCtrl,
                      hintText: _teamScope == 'Client Team'
                          ? 'ABC-102'
                          : 'BNZ-104',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Designation*',
                      controller: _desigCtrl,
                      hintText: 'Event Manager',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Email ID*',
                      controller: _emailCtrl,
                      hintText: 'aarav.mehta@example.com',
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Mobile No.*',
                      controller: _mobileCtrl,
                      hintText: '+91 98200 41021',
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Reporting Manager (Optional)',
                      placeholder: _teamScope == null
                          ? 'Select Team First'
                          : (_teamScope == 'Client Team' &&
                                  _selectedClient == null
                              ? 'Select Client First'
                              : 'Unassigned'),
                      enabled: canPickManager,
                      options: managerOptions,
                      value: managerOptions.contains(_reportingManager)
                          ? _reportingManager
                          : null,
                      onChanged: (v) => setState(() => _reportingManager = v),
                    ),
                    const SizedBox(height: 14),
                    Text('System Access Role*',
                        style: BnzTypography.fieldLabel()),
                    const SizedBox(height: 8),
                    InkWell(
                      onTap: _pickSystemAccessRole,
                      borderRadius: BorderRadius.circular(10),
                      child: Container(
                        height: 48,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        decoration: BoxDecoration(
                          color: BnzColors.surfaceInput,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                _accessRole ?? 'Select System Access Role',
                                style: BnzTypography.body(
                                  color: _accessRole != null
                                      ? BnzColors.inkPrimary
                                      : BnzColors.textPlaceholder,
                                ),
                              ),
                            ),
                            const Icon(
                              Icons.keyboard_arrow_down,
                              color: BnzColors.primaryMagenta,
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Add Team Member',
                      width: double.infinity,
                      onPressed: _submit,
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
