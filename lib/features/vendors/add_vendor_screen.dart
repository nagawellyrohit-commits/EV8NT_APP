import 'package:flutter/material.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_bottom_nav.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';

/// Figma 2173:260 — Add Vendor verbatim.
class AddVendorScreen extends StatefulWidget {
  const AddVendorScreen({super.key});

  @override
  State<AddVendorScreen> createState() => _AddVendorScreenState();
}

class _AddVendorScreenState extends State<AddVendorScreen> {
  String? _logoFile;
  String? _category;
  String? _assignedMember;

  final _companyCtrl = TextEditingController();
  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();

  @override
  void dispose() {
    _companyCtrl.dispose();
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _mobileCtrl.dispose();
    _emailCtrl.dispose();
    super.dispose();
  }

  void _save() {
    if (_companyCtrl.text.trim().isEmpty) {
      showBnzToast(context, 'Enter Company Name.', isError: true);
      return;
    }
    final store = BnzStoreProvider.of(context);
    store.addVendor(
      VendorModel(
        id: 'vn_${DateTime.now().millisecondsSinceEpoch}',
        companyName: _companyCtrl.text.trim(),
        categoryType: _category ?? 'AV & Lighting',
        contactFirstName:
            _firstCtrl.text.trim().isEmpty ? 'Neel' : _firstCtrl.text.trim(),
        contactLastName:
            _lastCtrl.text.trim().isEmpty ? 'Shah' : _lastCtrl.text.trim(),
        mobile: _mobileCtrl.text.trim().isEmpty
            ? '+91 98200 42026'
            : _mobileCtrl.text.trim(),
        email: _emailCtrl.text.trim().isEmpty
            ? 'vendor@example.com'
            : _emailCtrl.text.trim(),
        logoFile: _logoFile ?? '',
        assignedTeamMember: _assignedMember ?? 'Aarav Mehta',
      ),
    );
    showBnzToast(context, 'Vendor added successfully');
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final store = BnzStoreProvider.of(context);
    final members = [
      'Unassigned',
      ...store.teamMembers.map((m) => m.fullName),
    ];

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Vendor'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Company Details', style: BnzTypography.cardTitle()),
                    const SizedBox(height: 12),
                    BnzFileUploadBox(
                      label: '+ Upload Vendor Logo',
                      helperText: 'PNG Less Than 5 MB',
                      attachedFileName: _logoFile,
                      onTap: () => setState(
                        () => _logoFile = 'Studio North Events.png',
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Company Name*',
                      controller: _companyCtrl,
                      hintText: 'Studio North Events',
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Category Type*',
                      placeholder: 'Select Category Type',
                      options: const [
                        'Technical Production',
                        'Stage & Production',
                        'Catering',
                        'AV & Lighting',
                      ],
                      value: _category,
                      onChanged: (v) => setState(() => _category = v),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: BnzTextField(
                            label: 'First Name*',
                            controller: _firstCtrl,
                            hintText: 'Neel',
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: BnzTextField(
                            label: 'Last Name*',
                            controller: _lastCtrl,
                            hintText: 'Shah',
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Mobile Number*',
                      controller: _mobileCtrl,
                      hintText: '+91 98200 42026',
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Email ID*',
                      controller: _emailCtrl,
                      hintText: 'neel@studionorth.example',
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Assign Team Member',
                      placeholder: 'Aarav Mehta',
                      options: members,
                      value: _assignedMember,
                      onChanged: (v) => setState(() => _assignedMember = v),
                    ),
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: 'Save Vendor',
                      width: double.infinity,
                      onPressed: _save,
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
