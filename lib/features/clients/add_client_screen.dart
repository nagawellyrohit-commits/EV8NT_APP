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

/// Figma 2050:35 (Add Client) + 2050:131 (Proprietor) + 2050:210 (Partnership)
/// + 2050:354 (Pvt. Ltd.) + 2050:525 (LLP).
class AddClientScreen extends StatefulWidget {
  const AddClientScreen({super.key});

  @override
  State<AddClientScreen> createState() => _AddClientScreenState();
}

class _AddClientScreenState extends State<AddClientScreen> {
  String? _companyType;
  String? _brandLogoFile;
  bool _showAdditionalMobile = false;
  bool _showAdditionalEmail = false;

  final _companyNameCtrl = TextEditingController(text: 'Sample Events Studio');
  final _addr1Ctrl = TextEditingController(text: '12 Park Road, Suite 4');
  final _addr2Ctrl = TextEditingController(text: 'Near City Mall');
  final _countryCtrl = TextEditingController(text: 'India');
  final _stateCtrl = TextEditingController(text: 'Maharashtra');
  final _cityCtrl = TextEditingController(text: 'Mumbai');
  final _pincodeCtrl = TextEditingController(text: '400001');
  final _locationCtrl = TextEditingController(text: 'Fort, Mumbai');
  final _mobileCtrl = TextEditingController(text: '+91 98765 43210');
  final _addMobileCtrl = TextEditingController();
  final _emailCtrl = TextEditingController(text: 'contact@sampleevents.in');
  final _addEmailCtrl = TextEditingController();

  // Company KYC
  final _firmPanCtrl = TextEditingController(text: 'ABCDE1234F');
  String? _firmPanDoc;
  final _gstCtrl = TextEditingController(text: '27ABCDE1234F1Z5');
  String? _gstDoc;
  final _gumastaCtrl = TextEditingController(text: 'MH/SHOP/123456');
  String? _gumastaDoc;
  final _cinCtrl = TextEditingController(text: 'U00000MH2026PTC000000');
  String? _incorpDoc;
  String? _aoaMoaDoc;

  // Dynamic Proprietor / Partners / Directors
  final List<_PersonDraft> _people = [
    _PersonDraft(firstName: 'Aarav', lastName: 'Mehta'),
  ];

  @override
  void dispose() {
    _companyNameCtrl.dispose();
    _addr1Ctrl.dispose();
    _addr2Ctrl.dispose();
    _countryCtrl.dispose();
    _stateCtrl.dispose();
    _cityCtrl.dispose();
    _pincodeCtrl.dispose();
    _locationCtrl.dispose();
    _mobileCtrl.dispose();
    _addMobileCtrl.dispose();
    _emailCtrl.dispose();
    _addEmailCtrl.dispose();
    _firmPanCtrl.dispose();
    _gstCtrl.dispose();
    _gumastaCtrl.dispose();
    _cinCtrl.dispose();
    for (final p in _people) {
      p.dispose();
    }
    super.dispose();
  }

  void _onCompanyTypeChanged(String type) {
    setState(() {
      _companyType = type;
      if (type == 'Proprietor') {
        while (_people.length > 1) {
          _people.removeLast().dispose();
        }
      } else if (_people.length < 2) {
        _people.add(_PersonDraft(firstName: 'Sample', lastName: 'Contact'));
      }
    });
  }

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.length >= 2 ? name.substring(0, 2).toUpperCase() : 'SE';
  }

  void _reviewRegistration() {
    if (_companyType == null || _companyNameCtrl.text.trim().isEmpty) {
      showBnzToast(context, 'Please select Company Type and enter Company Name.',
          isError: true);
      return;
    }
    final store = BnzStoreProvider.of(context);
    store.pendingClientDraft = ClientModel(
      id: 'cl_${DateTime.now().millisecondsSinceEpoch}',
      companyName: _companyNameCtrl.text.trim(),
      initials: _initials(_companyNameCtrl.text),
      companyType: _companyType!,
      brandLogoFile: _brandLogoFile ?? 'ABC Events Studio.png',
      addressLine1: _addr1Ctrl.text.trim(),
      addressLine2: _addr2Ctrl.text.trim(),
      country: _countryCtrl.text.trim(),
      state: _stateCtrl.text.trim(),
      city: _cityCtrl.text.trim(),
      pincode: _pincodeCtrl.text.trim(),
      location: _locationCtrl.text.trim(),
      mobile: _mobileCtrl.text.trim(),
      additionalMobile: _showAdditionalMobile ? _addMobileCtrl.text.trim() : '',
      email: _emailCtrl.text.trim(),
      additionalEmail: _showAdditionalEmail ? _addEmailCtrl.text.trim() : '',
      firmPanNumber: _firmPanCtrl.text.trim(),
      firmPanDoc: _firmPanDoc ?? 'Sample document.pdf',
      gstNumber: _gstCtrl.text.trim(),
      gstDoc: _gstDoc ?? 'Firm GST.jpg',
      gumastaNumber: _gumastaCtrl.text.trim(),
      gumastaDoc: _gumastaDoc ?? 'Gumastha Licence.jpg',
      cinNumber: _cinCtrl.text.trim(),
      incorporationDoc: _incorpDoc ?? 'Sample document.pdf',
      aoaMoaDoc: _aoaMoaDoc ?? 'Sample document.pdf',
      people: _people.map((p) => p.toModel()).toList(),
    );
    Navigator.of(context).pushNamed(AppRoutes.reviewClient);
  }

  @override
  Widget build(BuildContext context) {
    final isPartner = _companyType == 'Partnership';
    final isPvtLtd = _companyType == 'Pvt. Ltd.';
    final isLlp = _companyType == 'LLP';
    final isMultiPerson = isPartner || isPvtLtd || isLlp;
    final personRoleLabel = isPartner ? 'Partner' : 'Director';

    return BnzMobileFrame(
      child: Scaffold(
        backgroundColor: BnzColors.white,
        body: Column(
          children: [
            const BnzBannerHeader(title: 'Add Client'),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Text(
                        'Company Details',
                        style: BnzTypography.cardTitle(
                          color: BnzColors.inkPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    BnzFileUploadBox(
                      label: '+  Upload Brand Logo',
                      helperText: 'PNG Less than 5MB',
                      attachedFileName: _brandLogoFile,
                      onTap: () => setState(
                        () => _brandLogoFile = 'ABC Events Studio.png',
                      ),
                    ),
                    const SizedBox(height: 14),
                    BnzInlineDropdown(
                      label: 'Company Type*',
                      placeholder: 'Select Company Type',
                      options: const [
                        'Proprietor',
                        'Partnership',
                        'Pvt. Ltd.',
                        'LLP',
                      ],
                      value: _companyType,
                      onChanged: _onCompanyTypeChanged,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Company Name*',
                      controller: _companyNameCtrl,
                      hintText: 'ABC Events Studio',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Address Line 1*',
                      controller: _addr1Ctrl,
                      hintText: '12 Park Road, Suite 4',
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Address Line 2',
                      controller: _addr2Ctrl,
                      hintText: 'Near City Mall',
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: BnzTextField(
                            label: 'Country',
                            controller: _countryCtrl,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: BnzTextField(
                            label: 'State',
                            controller: _stateCtrl,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: BnzTextField(
                            label: 'City',
                            controller: _cityCtrl,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: BnzTextField(
                            label: 'Pincode',
                            controller: _pincodeCtrl,
                            keyboardType: TextInputType.number,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Location',
                      controller: _locationCtrl,
                    ),
                    const SizedBox(height: 14),
                    BnzTextField(
                      label: 'Mobile No.',
                      controller: _mobileCtrl,
                      keyboardType: TextInputType.phone,
                    ),
                    if (_showAdditionalMobile) ...[
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Additional Mobile No.',
                        controller: _addMobileCtrl,
                        hintText: '+91 98XXX XXXXX',
                        trailingAction: GestureDetector(
                          onTap: () =>
                              setState(() => _showAdditionalMobile = false),
                          child: Text(
                            'Remove',
                            style: BnzTypography.badge(
                              color: BnzColors.errorCrimson,
                            ),
                          ),
                        ),
                      ),
                    ] else
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () =>
                              setState(() => _showAdditionalMobile = true),
                          child: Text(
                            '+ Add Mobile No.',
                            style: BnzTypography.badge(),
                          ),
                        ),
                      ),
                    BnzTextField(
                      label: 'Email ID',
                      controller: _emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    if (_showAdditionalEmail) ...[
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Additional Email ID',
                        controller: _addEmailCtrl,
                        hintText: 'contact@example.com',
                        trailingAction: GestureDetector(
                          onTap: () =>
                              setState(() => _showAdditionalEmail = false),
                          child: Text(
                            'Remove',
                            style: BnzTypography.badge(
                              color: BnzColors.errorCrimson,
                            ),
                          ),
                        ),
                      ),
                    ] else
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () =>
                              setState(() => _showAdditionalEmail = true),
                          child: Text(
                            '+ Add Email ID',
                            style: BnzTypography.badge(),
                          ),
                        ),
                      ),

                    // ---- Entity-Specific KYC Fields ----
                    if (_companyType != null) ...[
                      const SizedBox(height: 12),
                      const Divider(color: BnzColors.borderDivider),
                      const SizedBox(height: 12),
                      Text(
                        'Company KYC',
                        style: BnzTypography.cardTitle(),
                      ),
                      const SizedBox(height: 12),
                      if (isMultiPerson) ...[
                        BnzTextField(
                          label: 'PAN Card No.',
                          controller: _firmPanCtrl,
                        ),
                        const SizedBox(height: 8),
                        BnzFileUploadBox(
                          label: 'Upload Firm PAN Card',
                          helperText: '',
                          attachedFileName: _firmPanDoc,
                          onTap: () => setState(
                            () => _firmPanDoc = 'Firm PAN.pdf',
                          ),
                        ),
                        const SizedBox(height: 12),
                      ],
                      BnzTextField(
                        label: 'GST No.',
                        controller: _gstCtrl,
                      ),
                      const SizedBox(height: 8),
                      BnzFileUploadBox(
                        label: 'Upload GST Certificate',
                        helperText: '',
                        attachedFileName: _gstDoc,
                        onTap: () => setState(() => _gstDoc = 'Firm GST.jpg'),
                      ),
                      const SizedBox(height: 12),
                      BnzTextField(
                        label: 'Gumasta Licence No.',
                        controller: _gumastaCtrl,
                      ),
                      const SizedBox(height: 8),
                      BnzFileUploadBox(
                        label: 'Upload Gumasta Certificate',
                        helperText: '',
                        attachedFileName: _gumastaDoc,
                        onTap: () => setState(
                          () => _gumastaDoc = 'Gumastha Licence.jpg',
                        ),
                      ),
                      if (isPvtLtd) ...[
                        const SizedBox(height: 12),
                        BnzTextField(
                          label: 'Firm CIN No.',
                          controller: _cinCtrl,
                        ),
                        const SizedBox(height: 8),
                        BnzFileUploadBox(
                          label: 'Upload Incorporation Certificate',
                          helperText: '',
                          attachedFileName: _incorpDoc,
                          onTap: () => setState(
                            () => _incorpDoc = 'Incorporation.pdf',
                          ),
                        ),
                        const SizedBox(height: 8),
                        BnzFileUploadBox(
                          label: 'Upload AOA / MOA',
                          helperText: '',
                          attachedFileName: _aoaMoaDoc,
                          onTap: () => setState(
                            () => _aoaMoaDoc = 'AOA_MOA.pdf',
                          ),
                        ),
                      ],
                      const SizedBox(height: 18),
                      // Person / Partner / Director KYC blocks
                      for (var i = 0; i < _people.length; i++) ...[
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              _companyType == 'Proprietor'
                                  ? 'Proprietor Details'
                                  : '$personRoleLabel ${i + 1}${i < 2 ? '*' : ' (optional)'}',
                              style: BnzTypography.cardTitle(),
                            ),
                            if (isMultiPerson && i >= 2)
                              GestureDetector(
                                onTap: () => setState(() {
                                  _people.removeAt(i).dispose();
                                }),
                                child: Text(
                                  'Remove',
                                  style: BnzTypography.badge(
                                    color: BnzColors.errorCrimson,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              child: BnzTextField(
                                label: 'First Name*',
                                controller: _people[i].firstNameCtrl,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: BnzTextField(
                                label: 'Last Name*',
                                controller: _people[i].lastNameCtrl,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        BnzInlineDropdown(
                          label: 'Gender',
                          placeholder: 'Select Gender',
                          options: const ['Male', 'Female'],
                          value: _people[i].gender,
                          onChanged: (v) =>
                              setState(() => _people[i].gender = v),
                        ),
                        const SizedBox(height: 10),
                        BnzInlineDropdown(
                          label: 'Marital Status',
                          placeholder: 'Select Marital Status',
                          options: const ['Single', 'Married'],
                          value: _people[i].maritalStatus,
                          onChanged: (v) =>
                              setState(() => _people[i].maritalStatus = v),
                        ),
                        const SizedBox(height: 10),
                        BnzDateTimePickerField(
                          label: 'Date of Birth',
                          value: _people[i].dob,
                          placeholder: 'DD / MM / YYYY',
                          includeTime: false,
                          historical: true,
                          onSelected: (v) =>
                              setState(() => _people[i].dob = v),
                        ),
                        const SizedBox(height: 10),
                        BnzDateTimePickerField(
                          label: 'Date of Anniversary',
                          value: _people[i].anniversary,
                          placeholder: 'DD / MM / YYYY',
                          includeTime: false,
                          historical: true,
                          onSelected: (v) =>
                              setState(() => _people[i].anniversary = v),
                        ),
                        const SizedBox(height: 10),
                        BnzTextField(
                          label: 'PAN Card No.',
                          controller: _people[i].panCtrl,
                        ),
                        const SizedBox(height: 8),
                        BnzFileUploadBox(
                          label:
                              'Upload ${_companyType == 'Proprietor' ? 'Proprietor' : personRoleLabel} PAN Card',
                          helperText: '',
                          attachedFileName: _people[i].panDoc,
                          onTap: () => setState(
                            () => _people[i].panDoc = 'PAN_Card_${i + 1}.jpg',
                          ),
                        ),
                        if (isPvtLtd) ...[
                          const SizedBox(height: 10),
                          BnzTextField(
                            label: 'Director Identification Number (DIN)',
                            controller: _people[i].dinCtrl,
                          ),
                        ],
                        const SizedBox(height: 18),
                      ],
                      if (isMultiPerson && _people.length < 4)
                        Align(
                          alignment: Alignment.centerLeft,
                          child: BnzOutlineButton(
                            label: '+ Add $personRoleLabel',
                            onPressed: () => setState(() {
                              _people.add(_PersonDraft(
                                firstName: '',
                                lastName: '',
                              ));
                            }),
                          ),
                        ),
                    ],
                    const SizedBox(height: 22),
                    BnzCtaButton(
                      label: _companyType == null
                          ? 'ADD CLIENT'
                          : 'Review Registration',
                      width: double.infinity,
                      onPressed: _reviewRegistration,
                    ),
                  ],
                ),
              ),
            ),
            const BnzBottomNav(activeTab: BnzNavTab.clients),
          ],
        ),
      ),
    );
  }
}

class _PersonDraft {
  _PersonDraft({required String firstName, required String lastName})
      : firstNameCtrl = TextEditingController(text: firstName),
        lastNameCtrl = TextEditingController(text: lastName),
        panCtrl = TextEditingController(text: 'ABCDE1234F'),
        dinCtrl = TextEditingController(text: '00001234');

  final TextEditingController firstNameCtrl;
  final TextEditingController lastNameCtrl;
  final TextEditingController panCtrl;
  final TextEditingController dinCtrl;
  String? gender;
  String? maritalStatus;
  String? dob = '15/08/1990';
  String? anniversary = '20/11/2016';
  String? panDoc;

  ClientPersonKyc toModel() => ClientPersonKyc(
        firstName: firstNameCtrl.text.trim(),
        lastName: lastNameCtrl.text.trim(),
        gender: gender ?? 'Not selected',
        maritalStatus: maritalStatus ?? 'Not selected',
        dateOfBirth: dob ?? '',
        dateOfAnniversary: anniversary ?? '',
        panNumber: panCtrl.text.trim(),
        panDocument: panDoc ?? 'Sample document.pdf',
        dinNumber: dinCtrl.text.trim(),
      );

  void dispose() {
    firstNameCtrl.dispose();
    lastNameCtrl.dispose();
    panCtrl.dispose();
    dinCtrl.dispose();
  }
}
