import 'dart:async';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../core/widgets/bnz_form_controls.dart';
import '../../data/models/bnz_models.dart';
import '../../data/store/store_provider.dart';
import '../venue_planner/venue_file_io.dart';
import 'qr_onboarding_models.dart';

/// Screen 03 – New User Registration (QR Invitation Onboarding).
///
/// Displays locked Invitation Info (Invited By, Assigned Workspace, Reporting
/// Manager) and compact personal fields reusing existing BNZ ONE form controls
/// and the approved compact [BnzInlineDatePicker].
class QrRegistrationScreen extends StatefulWidget {
  const QrRegistrationScreen({
    super.key,
    required this.invitation,
    this.initialDraft,
  });

  final QrInvitationRecord invitation;
  final PendingQrRegistration? initialDraft;

  @override
  State<QrRegistrationScreen> createState() => _QrRegistrationScreenState();
}

class _QrRegistrationScreenState extends State<QrRegistrationScreen> {
  static const int _maxOtpAttempts = 5;

  late final TextEditingController _firstCtrl;
  late final TextEditingController _lastCtrl;
  late final TextEditingController _mobileCtrl;
  late final TextEditingController _emailCtrl;

  // Inline Mobile OTP verification state
  final List<TextEditingController> _otpDigits =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> _otpNodes = List.generate(6, (_) => FocusNode());
  bool _otpPanelOpen = false;
  String? _verifiedMobileDigits;
  String? _otpError;
  int _otpFailedAttempts = 0;
  int _otpSecondsLeft = 0;
  Timer? _otpTimer;
  TeamMemberModel? _verifyingExistingMember;

  String? _maritalStatus;
  String? _dob;
  String? _anniversary;
  Uint8List? _photoBytes;
  String? _photoFileName;
  String? _validationError;
  TeamMemberModel? _duplicateSameWorkspaceAccount;

  @override
  void initState() {
    super.initState();
    final d = widget.initialDraft;
    _firstCtrl = TextEditingController(text: d?.firstName ?? '');
    _lastCtrl = TextEditingController(text: d?.lastName ?? '');
    _mobileCtrl = TextEditingController(text: d?.mobileDigits ?? '');
    _emailCtrl = TextEditingController(text: d?.email ?? '');
    _maritalStatus =
        (d?.maritalStatus.isNotEmpty ?? false) ? d!.maritalStatus : null;
    _dob = (d?.dateOfBirth.isNotEmpty ?? false) ? d!.dateOfBirth : null;
    _anniversary = (d?.dateOfAnniversary.isNotEmpty ?? false)
        ? d!.dateOfAnniversary
        : null;
    _photoBytes = d?.photoBytes;
  }

  Future<void> _pickProfilePhoto() async {
    final picked = await pickUploadFile(accept: 'image/*');
    if (picked == null || !mounted) return;
    setState(() {
      _photoBytes = picked.bytes;
      _photoFileName = picked.fileName;
    });
  }

  @override
  void dispose() {
    _otpTimer?.cancel();
    for (final c in _otpDigits) {
      c.dispose();
    }
    for (final n in _otpNodes) {
      n.dispose();
    }
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _mobileCtrl.dispose();
    _emailCtrl.dispose();
    super.dispose();
  }

  String get _currentMobileDigits =>
      _mobileCtrl.text.replaceAll(RegExp(r'\D'), '');

  bool get _isMobileVerified =>
      _currentMobileDigits.length == 10 &&
      _verifiedMobileDigits == _currentMobileDigits;

  String get _otpValue => _otpDigits.map((c) => c.text).join();

  bool get _otpLocked => _otpFailedAttempts >= _maxOtpAttempts;

  String get _maskedMobile {
    final d = _currentMobileDigits;
    if (d.length <= 4) return '+91 $d';
    return '+91 ••••• ${d.substring(d.length - 5)}';
  }

  void _startOtpCountdown() {
    _otpTimer?.cancel();
    setState(() => _otpSecondsLeft = 30);
    _otpTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_otpSecondsLeft <= 1) {
        t.cancel();
        setState(() => _otpSecondsLeft = 0);
      } else {
        setState(() => _otpSecondsLeft--);
      }
    });
  }

  void _clearOtpInputs() {
    for (final c in _otpDigits) {
      c.clear();
    }
    _otpError = null;
  }

  void _fillOtp(String code) {
    for (var i = 0; i < 6 && i < code.length; i++) {
      _otpDigits[i].text = code[i];
    }
    setState(() => _otpError = null);
  }

  void _startInlineOtpVerification({TeamMemberModel? existingAccount}) {
    final digits = _currentMobileDigits;
    if (digits.length != 10) {
      setState(() {
        _validationError = 'Enter a valid 10-digit mobile number to verify.';
      });
      return;
    }

    if (existingAccount == null) {
      final store = BnzStoreProvider.of(context);
      final probe = PendingQrRegistration(
        invitation: widget.invitation,
        firstName: 'Verify',
        lastName: 'User',
        countryCode: '+91',
        mobileDigits: digits,
        email: 'verify@bnz.in',
      );
      final dupCheck = store.validateQrRegistrationDraft(probe);
      if (!dupCheck.ok && dupCheck.existingAccount != null) {
        setState(() {
          _validationError = dupCheck.error;
          _duplicateSameWorkspaceAccount =
              !dupCheck.crossWorkspace ? dupCheck.existingAccount : null;
          _otpPanelOpen = false;
        });
        return;
      }
    }

    _clearOtpInputs();
    setState(() {
      _validationError = null;
      _duplicateSameWorkspaceAccount = null;
      _verifyingExistingMember = existingAccount;
      _otpFailedAttempts = 0;
      _otpPanelOpen = true;
    });
    _startOtpCountdown();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _otpNodes.first.requestFocus();
    });
  }

  Future<void> _confirmInlineOtp() async {
    if (_otpLocked) return;
    final store = BnzStoreProvider.of(context);
    final digits = _currentMobileDigits;
    final valid = await store.api.verifyOtp(
      mobileNumber: digits,
      otp: _otpValue,
    );
    if (!mounted) return;
    if (!valid) {
      setState(() {
        _otpFailedAttempts++;
        final left = _maxOtpAttempts - _otpFailedAttempts;
        _otpError = left > 0
            ? 'Incorrect OTP. $left attempt(s) remaining.'
            : 'Too many incorrect attempts. Please resend a new OTP.';
      });
      return;
    }

    _otpTimer?.cancel();

    // If verifying an existing same-workspace account, activate & enter directly
    if (_verifyingExistingMember != null) {
      final existing = _verifyingExistingMember!;
      final draft = PendingQrRegistration(
        invitation: widget.invitation,
        firstName: existing.firstName,
        lastName: existing.lastName,
        countryCode: '+91',
        mobileDigits: digits,
        email: existing.email,
        existingUserId: existing.id,
      );
      final completion = store.completeQrRegistrationAfterOtp(draft);
      if (completion.error != null || completion.member == null) {
        setState(() => _otpError = completion.error ?? 'Verification failed.');
        return;
      }
      Navigator.of(context).pushNamedAndRemoveUntil(
        AppRoutes.qrWelcomeConfirmation,
        (_) => false,
        arguments: completion.member!.id,
      );
      return;
    }

    setState(() {
      _verifiedMobileDigits = digits;
      _otpPanelOpen = false;
      _otpError = null;
      _validationError = null;
    });
    showBnzToast(context, 'Mobile number verified.');
  }

  void _onMaritalStatusChanged(String value) {
    setState(() {
      _maritalStatus = value;
      // Mandatory rule: switching Married -> Single clears Date of Anniversary
      if (value != 'Married') {
        _anniversary = null;
      }
    });
  }

  void _submit() {
    if (!_isMobileVerified) {
      setState(() {
        _validationError =
            'Please verify your mobile number via OTP before creating your account.';
      });
      return;
    }

    final store = BnzStoreProvider.of(context);
    final digits = _currentMobileDigits;
    final draft = PendingQrRegistration(
      invitation: widget.invitation,
      firstName: _firstCtrl.text.trim(),
      lastName: _lastCtrl.text.trim(),
      countryCode: '+91',
      mobileDigits: digits,
      email: _emailCtrl.text.trim(),
      maritalStatus: _maritalStatus ?? '',
      dateOfBirth: _dob ?? '',
      dateOfAnniversary: _maritalStatus == 'Married' ? (_anniversary ?? '') : '',
      photoBytes: _photoBytes,
    );

    final check = store.validateQrRegistrationDraft(draft);
    if (!check.ok) {
      setState(() {
        _validationError = check.error;
        _duplicateSameWorkspaceAccount =
            (check.existingAccount != null && !check.crossWorkspace)
                ? check.existingAccount
                : null;
      });
      return;
    }

    final completion = store.completeQrRegistrationAfterOtp(draft);
    if (completion.error != null || completion.member == null) {
      setState(() {
        _validationError = completion.error ?? 'Registration failed.';
      });
      return;
    }

    setState(() {
      _validationError = null;
      _duplicateSameWorkspaceAccount = null;
    });

    Navigator.of(context).pushNamedAndRemoveUntil(
      AppRoutes.qrWelcomeConfirmation,
      (_) => false,
      arguments: completion.member!.id,
    );
  }

  void _verifyExistingAccount(TeamMemberModel existing) {
    final digits = existing.mobile.replaceAll(RegExp(r'\D'), '');
    final last10 =
        digits.length >= 10 ? digits.substring(digits.length - 10) : digits;
    _mobileCtrl.text = last10;
    _startInlineOtpVerification(existingAccount: existing);
  }

  @override
  Widget build(BuildContext context) {
    final isMarried = _maritalStatus == 'Married';

    return BnzMobileFrame(
      backgroundColor: const Color(0xFFFCFBFD),
      child: Scaffold(
        backgroundColor: const Color(0xFFFCFBFD),
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'New User Registration',
              onBack: () => Navigator.of(context).pushReplacementNamed(
                AppRoutes.qrInviteScanner,
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(22, 18, 22, 28),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Centered profile photo upload at top
                    Center(
                      child: Column(
                        children: [
                          GestureDetector(
                            key: const ValueKey('qr_reg_profile_photo_btn'),
                            onTap: _pickProfilePhoto,
                            child: Stack(
                              clipBehavior: Clip.none,
                              children: [
                                Container(
                                  width: 78,
                                  height: 78,
                                  decoration: BoxDecoration(
                                    color: BnzColors.surfaceBlush,
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: const Color(0xFFDFCEDB),
                                      width: 1.2,
                                    ),
                                  ),
                                  clipBehavior: Clip.antiAlias,
                                  alignment: Alignment.center,
                                  child: _photoBytes != null &&
                                          _photoBytes!.isNotEmpty
                                      ? Image.memory(
                                          _photoBytes!,
                                          width: 78,
                                          height: 78,
                                          fit: BoxFit.cover,
                                        )
                                      : const Icon(
                                          Icons.person_outline_rounded,
                                          size: 36,
                                          color: BnzColors.primaryMagenta,
                                        ),
                                ),
                                Positioned(
                                  right: -2,
                                  bottom: -2,
                                  child: Container(
                                    width: 26,
                                    height: 26,
                                    decoration: BoxDecoration(
                                      gradient:
                                          BnzColors.buttonHorizontalGradient,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: BnzColors.white,
                                        width: 2,
                                      ),
                                    ),
                                    alignment: Alignment.center,
                                    child: Icon(
                                      _photoBytes != null
                                          ? Icons.edit_outlined
                                          : Icons.camera_alt_outlined,
                                      size: 13,
                                      color: BnzColors.white,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              GestureDetector(
                                onTap: _pickProfilePhoto,
                                child: Text(
                                  _photoBytes != null
                                      ? (_photoFileName != null &&
                                              _photoFileName!.length <= 22
                                          ? _photoFileName!
                                          : 'Change Profile Photo')
                                      : 'Add Profile Photo',
                                  style: BnzTypography.caption(
                                    color: BnzColors.primaryMagenta,
                                  ).copyWith(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              if (_photoBytes != null) ...[
                                const SizedBox(width: 10),
                                GestureDetector(
                                  onTap: () => setState(() {
                                    _photoBytes = null;
                                    _photoFileName = null;
                                  }),
                                  child: Text(
                                    'Remove',
                                    style: BnzTypography.caption(
                                      color: BnzColors.textSecondary,
                                    ).copyWith(
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    // First Name & Last Name side by side
                    Row(
                      children: [
                        Expanded(
                          child: _compactInput(
                            key: const ValueKey('qr_reg_first_name'),
                            label: 'First Name*',
                            controller: _firstCtrl,
                            hintText: 'Aarav',
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: _compactInput(
                            key: const ValueKey('qr_reg_last_name'),
                            label: 'Last Name*',
                            controller: _lastCtrl,
                            hintText: 'Sharma',
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),

                    // Mobile Number with +91 country code & inline Verify button
                    Text('Mobile Number*', style: BnzTypography.fieldLabel()),
                    const SizedBox(height: 8),
                    Container(
                      height: 46,
                      padding: const EdgeInsets.only(left: 14, right: 6),
                      decoration: BoxDecoration(
                        color: BnzColors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _isMobileVerified
                              ? BnzColors.successGreen.withValues(alpha: 0.55)
                              : const Color(0xFFE6DFE4),
                        ),
                      ),
                      child: Row(
                        children: [
                          Text(
                            '+91',
                            style: BnzTypography.body(
                              color: BnzColors.textSecondary,
                            ).copyWith(fontWeight: FontWeight.w600),
                          ),
                          Container(
                            width: 1,
                            height: 20,
                            margin: const EdgeInsets.symmetric(horizontal: 12),
                            color: const Color(0xFFE8E2E6),
                          ),
                          Expanded(
                            child: TextField(
                              key: const ValueKey('qr_reg_mobile'),
                              controller: _mobileCtrl,
                              keyboardType: TextInputType.number,
                              inputFormatters: [
                                FilteringTextInputFormatter.digitsOnly,
                                LengthLimitingTextInputFormatter(10),
                              ],
                              onChanged: (val) => setState(() {
                                _validationError = null;
                                _duplicateSameWorkspaceAccount = null;
                                if (_verifiedMobileDigits != val) {
                                  _verifiedMobileDigits = null;
                                }
                                if (_otpPanelOpen && val.length < 10) {
                                  _otpPanelOpen = false;
                                }
                              }),
                              style: BnzTypography.body(
                                color: BnzColors.inkPrimary,
                              ),
                              decoration: InputDecoration(
                                hintText: '9876543210',
                                hintStyle: BnzTypography.body(
                                  color: BnzColors.textPlaceholder,
                                ),
                                border: InputBorder.none,
                                isDense: true,
                                contentPadding: EdgeInsets.zero,
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          if (_isMobileVerified)
                            Padding(
                              key: const ValueKey('qr_reg_mobile_verified_badge'),
                              padding: const EdgeInsets.only(right: 8),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.check_circle_rounded,
                                    size: 14,
                                    color: BnzColors.successGreen,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Verified',
                                    style: BnzTypography.caption(
                                      color: BnzColors.successGreen,
                                    ).copyWith(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            )
                          else
                            InkWell(
                              key: const ValueKey('qr_reg_mobile_verify_btn'),
                              onTap: _currentMobileDigits.length == 10
                                  ? () => _startInlineOtpVerification()
                                  : null,
                              borderRadius: BorderRadius.circular(6),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 6,
                                ),
                                child: Text(
                                  'Verify',
                                  style: BnzTypography.caption(
                                    color: _currentMobileDigits.length == 10
                                        ? BnzColors.deepPlum
                                        : BnzColors.textMuted,
                                  ).copyWith(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    if (_otpPanelOpen) ...[
                      const SizedBox(height: 10),
                      _buildInlineOtpPanel(),
                    ],
                    const SizedBox(height: 18),

                    // Email ID
                    _compactInput(
                      key: const ValueKey('qr_reg_email'),
                      label: 'Email ID*',
                      controller: _emailCtrl,
                      hintText: 'name@company.com',
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 18),

                    // Marital Status compact dropdown
                    BnzInlineDropdown(
                      label: 'Marital Status',
                      placeholder: 'Select Marital Status',
                      options: const ['Single', 'Married'],
                      value: _maritalStatus,
                      outlined: true,
                      onChanged: _onMaritalStatusChanged,
                    ),
                    const SizedBox(height: 18),

                    // Date of Birth & Date of Anniversary side-by-side calendar pickers
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: _CalendarDateField(
                            key: const ValueKey('qr_reg_dob'),
                            label: 'Date of Birth',
                            value: _dob,
                            enabled: true,
                            onChanged: (v) => setState(() => _dob = v),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: _CalendarDateField(
                            key: const ValueKey('qr_reg_anniversary'),
                            label: 'Date of Anniversary',
                            value: isMarried ? _anniversary : null,
                            enabled: isMarried,
                            onChanged: (v) => setState(() => _anniversary = v),
                          ),
                        ),
                      ],
                    ),

                    if (_validationError != null) ...[
                      const SizedBox(height: 16),
                      Container(
                        key: const ValueKey('qr_reg_error_banner'),
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: BnzColors.errorSurface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: BnzColors.errorCrimson),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _validationError!,
                              style: BnzTypography.body(
                                color: BnzColors.errorCrimson,
                              ).copyWith(fontSize: 12.5),
                            ),
                            if (_duplicateSameWorkspaceAccount != null) ...[
                              const SizedBox(height: 10),
                              BnzPlumButton(
                                label: 'Verify Existing Account via OTP',
                                onPressed: () => _verifyExistingAccount(
                                  _duplicateSameWorkspaceAccount!,
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],

                    const SizedBox(height: 28),
                    BnzCtaButton(
                      key: const ValueKey('qr_reg_create_account_btn'),
                      label: 'Create Account',
                      enabled: _isMobileVerified,
                      onPressed: _isMobileVerified ? _submit : null,
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInlineOtpPanel() {
    final canConfirm = _otpValue.length == 6 && !_otpLocked;
    return Container(
      key: const ValueKey('qr_reg_inline_otp_panel'),
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFFDF5FA),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFEBD7E5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Enter 6-digit OTP sent to $_maskedMobile',
                  style: BnzTypography.caption(color: BnzColors.inkPrimary)
                      .copyWith(fontSize: 12, fontWeight: FontWeight.w600),
                ),
              ),
              InkWell(
                onTap: () {
                  _otpTimer?.cancel();
                  setState(() => _otpPanelOpen = false);
                },
                borderRadius: BorderRadius.circular(10),
                child: const Padding(
                  padding: EdgeInsets.all(2),
                  child: Icon(
                    Icons.close_rounded,
                    size: 16,
                    color: BnzColors.textSecondary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: List.generate(6, (i) {
              return SizedBox(
                width: 40,
                height: 42,
                child: TextField(
                  key: ValueKey('qr_otp_digit_$i'),
                  controller: _otpDigits[i],
                  focusNode: _otpNodes[i],
                  maxLength: 1,
                  textAlign: TextAlign.center,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  style: BnzTypography.sectionTitle(color: BnzColors.inkPrimary)
                      .copyWith(fontSize: 16),
                  decoration: InputDecoration(
                    counterText: '',
                    filled: true,
                    fillColor: BnzColors.white,
                    contentPadding: EdgeInsets.zero,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(color: Color(0xFFE2D4DE)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(color: Color(0xFFE2D4DE)),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(
                        color: BnzColors.deepPlum,
                        width: 1.4,
                      ),
                    ),
                  ),
                  onChanged: (v) {
                    setState(() => _otpError = null);
                    if (v.isNotEmpty && i < 5) {
                      _otpNodes[i + 1].requestFocus();
                    } else if (v.isEmpty && i > 0) {
                      _otpNodes[i - 1].requestFocus();
                    }
                  },
                ),
              );
            }),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              GestureDetector(
                onTap: () => _fillOtp('482913'),
                child: Text(
                  'Auto-fill OTP: 482913',
                  style: BnzTypography.caption(color: BnzColors.deepPlum)
                      .copyWith(fontSize: 11.5, fontWeight: FontWeight.w700),
                ),
              ),
              const Spacer(),
              if (_otpSecondsLeft > 0)
                Text(
                  'Resend in ${_otpSecondsLeft}s',
                  style: BnzTypography.caption(color: BnzColors.textSecondary)
                      .copyWith(fontSize: 11),
                )
              else
                GestureDetector(
                  onTap: () {
                    _clearOtpInputs();
                    setState(() => _otpFailedAttempts = 0);
                    _startOtpCountdown();
                    showBnzToast(context, 'New OTP sent to $_maskedMobile');
                  },
                  child: Text(
                    'Resend OTP',
                    style: BnzTypography.caption(color: BnzColors.primaryMagenta)
                        .copyWith(fontSize: 11.5, fontWeight: FontWeight.w700),
                  ),
                ),
            ],
          ),
          if (_otpError != null) ...[
            const SizedBox(height: 8),
            Text(
              _otpError!,
              style: BnzTypography.caption(color: BnzColors.errorCrimson)
                  .copyWith(fontSize: 11.5, fontWeight: FontWeight.w600),
            ),
          ],
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 40,
            child: ElevatedButton(
              key: const ValueKey('qr_reg_otp_confirm_btn'),
              onPressed: canConfirm ? _confirmInlineOtp : null,
              style: ElevatedButton.styleFrom(
                backgroundColor: BnzColors.deepPlum,
                disabledBackgroundColor: const Color(0xFFD5BCD0),
                foregroundColor: BnzColors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(11),
                ),
              ),
              child: Text(
                'Verify OTP',
                style: BnzTypography.caption(color: BnzColors.white)
                    .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _compactInput({
    required Key key,
    required String label,
    required TextEditingController controller,
    required String hintText,
    TextInputType? keyboardType,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: BnzTypography.fieldLabel()),
        const SizedBox(height: 8),
        SizedBox(
          height: 46,
          child: TextField(
            key: key,
            controller: controller,
            keyboardType: keyboardType,
            onChanged: (_) => setState(() {
              _validationError = null;
              _duplicateSameWorkspaceAccount = null;
            }),
            style: BnzTypography.body(color: BnzColors.inkPrimary),
            decoration: InputDecoration(
              hintText: hintText,
              hintStyle: BnzTypography.body(color: BnzColors.textPlaceholder),
              filled: true,
              fillColor: BnzColors.white,
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 14,
                vertical: 13,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE6DFE4)),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: Color(0xFFE6DFE4)),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: const BorderSide(color: BnzColors.primaryMagenta),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _CalendarDateField extends StatelessWidget {
  const _CalendarDateField({
    super.key,
    required this.label,
    required this.value,
    required this.enabled,
    required this.onChanged,
  });

  final String label;
  final String? value;
  final bool enabled;
  final ValueChanged<String> onChanged;

  Future<void> _openCalendar(BuildContext context) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final parsed = BnzInlineDatePicker.parseDate(value);
    final initial = (parsed != null && !parsed.isAfter(today))
        ? parsed
        : DateTime(now.year - 25, now.month, now.day);

    final picked = await showDialog<DateTime>(
      context: context,
      barrierColor: Colors.black38,
      builder: (_) => _CompactCalendarDialog(
        initialDate: initial,
        firstDate: DateTime(1940, 1, 1),
        lastDate: today,
      ),
    );
    if (picked != null) {
      onChanged(BnzInlineDatePicker.formatDdMmYyyy(picked));
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasValue = value != null && value!.trim().isNotEmpty;
    return Opacity(
      opacity: enabled ? 1.0 : 0.45,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: BnzTypography.fieldLabel(),
          ),
          const SizedBox(height: 8),
          InkWell(
            onTap: enabled ? () => _openCalendar(context) : null,
            borderRadius: BorderRadius.circular(12),
            child: Container(
              height: 46,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: BnzColors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFE6DFE4)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      hasValue ? value! : 'DD/MM/YYYY',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: BnzTypography.body(
                        color: hasValue
                            ? BnzColors.inkPrimary
                            : BnzColors.textPlaceholder,
                      ).copyWith(fontSize: 13),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Icon(
                    Icons.calendar_today_outlined,
                    size: 16,
                    color: enabled
                        ? BnzColors.primaryMagenta
                        : BnzColors.textMuted,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Compact mobile-sized calendar dialog (~292px wide) matching the BNZ ONE
/// plum/white design without Material 3's oversized default DatePicker chrome.
class _CompactCalendarDialog extends StatefulWidget {
  const _CompactCalendarDialog({
    required this.initialDate,
    required this.firstDate,
    required this.lastDate,
  });

  final DateTime initialDate;
  final DateTime firstDate;
  final DateTime lastDate;

  @override
  State<_CompactCalendarDialog> createState() => _CompactCalendarDialogState();
}

class _CompactCalendarDialogState extends State<_CompactCalendarDialog> {
  static const _months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  static const _weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  late DateTime _selected;
  late int _viewYear;
  late int _viewMonth;
  bool _pickingYear = false;

  @override
  void initState() {
    super.initState();
    _selected = widget.initialDate;
    _viewYear = widget.initialDate.year;
    _viewMonth = widget.initialDate.month;
  }

  bool _canPrevMonth() {
    final prev = DateTime(_viewYear, _viewMonth - 1, 1);
    return !prev.isBefore(
      DateTime(widget.firstDate.year, widget.firstDate.month, 1),
    );
  }

  bool _canNextMonth() {
    final next = DateTime(_viewYear, _viewMonth + 1, 1);
    return !next.isAfter(
      DateTime(widget.lastDate.year, widget.lastDate.month, 1),
    );
  }

  void _stepMonth(int delta) {
    final dt = DateTime(_viewYear, _viewMonth + delta, 1);
    setState(() {
      _viewYear = dt.year;
      _viewMonth = dt.month;
    });
  }

  @override
  Widget build(BuildContext context) {
    final firstOfMonth = DateTime(_viewYear, _viewMonth, 1);
    final startOffset = firstOfMonth.weekday % 7; // Sunday = 0
    final daysInMonth = DateTime(_viewYear, _viewMonth + 1, 0).day;
    final totalCells = ((startOffset + daysInMonth) / 7).ceil() * 7;

    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 28, vertical: 24),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 292),
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 10),
          decoration: BoxDecoration(
            color: BnzColors.white,
            borderRadius: BorderRadius.circular(18),
            boxShadow: const [
              BoxShadow(
                color: Color(0x22200A1B),
                blurRadius: 20,
                offset: Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Compact Month / Year header with navigation arrows
              Row(
                children: [
                  InkWell(
                    onTap: () => setState(() => _pickingYear = !_pickingYear),
                    borderRadius: BorderRadius.circular(8),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 4,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '${_months[_viewMonth - 1]} $_viewYear',
                            style: BnzTypography.fieldLabel(
                              color: BnzColors.inkPrimary,
                            ).copyWith(fontSize: 13.5),
                          ),
                          const SizedBox(width: 2),
                          Icon(
                            _pickingYear
                                ? Icons.arrow_drop_up_rounded
                                : Icons.arrow_drop_down_rounded,
                            size: 18,
                            color: BnzColors.deepPlum,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const Spacer(),
                  if (!_pickingYear) ...[
                    _navIcon(
                      Icons.chevron_left_rounded,
                      enabled: _canPrevMonth(),
                      onTap: () => _stepMonth(-1),
                    ),
                    const SizedBox(width: 2),
                    _navIcon(
                      Icons.chevron_right_rounded,
                      enabled: _canNextMonth(),
                      onTap: () => _stepMonth(1),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 8),

              if (_pickingYear)
                SizedBox(
                  height: 210,
                  child: _buildYearGrid(),
                )
              else ...[
                // Weekday strip
                Row(
                  children: [
                    for (final d in _weekdays)
                      Expanded(
                        child: Center(
                          child: Text(
                            d,
                            style: BnzTypography.caption(
                              color: BnzColors.textMuted,
                            ).copyWith(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 6),

                // Compact calendar day grid
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 7,
                    mainAxisExtent: 34,
                  ),
                  itemCount: totalCells,
                  itemBuilder: (_, index) {
                    final day = index - startOffset + 1;
                    if (day < 1 || day > daysInMonth) {
                      return const SizedBox.shrink();
                    }
                    final cellDate = DateTime(_viewYear, _viewMonth, day);
                    final disabled = cellDate.isBefore(widget.firstDate) ||
                        cellDate.isAfter(widget.lastDate);
                    final isSelected = cellDate.year == _selected.year &&
                        cellDate.month == _selected.month &&
                        cellDate.day == _selected.day;

                    return Center(
                      child: InkWell(
                        onTap: disabled
                            ? null
                            : () => setState(() => _selected = cellDate),
                        customBorder: const CircleBorder(),
                        child: Container(
                          width: 30,
                          height: 30,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: isSelected
                                ? BnzColors.deepPlum
                                : Colors.transparent,
                            shape: BoxShape.circle,
                          ),
                          child: Text(
                            '$day',
                            style: BnzTypography.body(
                              color: disabled
                                  ? const Color(0xFFCBC4CA)
                                  : (isSelected
                                      ? BnzColors.white
                                      : BnzColors.inkPrimary),
                            ).copyWith(
                              fontSize: 12,
                              fontWeight: isSelected
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ],

              const SizedBox(height: 6),
              // Compact Cancel / OK footer
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  TextButton(
                    onPressed: () => Navigator.of(context).pop(),
                    style: TextButton.styleFrom(
                      minimumSize: const Size(52, 32),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: Text(
                      'Cancel',
                      style: BnzTypography.caption(color: BnzColors.deepPlum)
                          .copyWith(fontSize: 12.5, fontWeight: FontWeight.w600),
                    ),
                  ),
                  const SizedBox(width: 4),
                  TextButton(
                    onPressed: () => Navigator.of(context).pop(_selected),
                    style: TextButton.styleFrom(
                      minimumSize: const Size(44, 32),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: Text(
                      'OK',
                      style: BnzTypography.caption(color: BnzColors.deepPlum)
                          .copyWith(fontSize: 12.5, fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _navIcon(
    IconData icon, {
    required bool enabled,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(14),
      child: Padding(
        padding: const EdgeInsets.all(4),
        child: Icon(
          icon,
          size: 19,
          color: enabled ? BnzColors.inkPrimary : const Color(0xFFD0C9CF),
        ),
      ),
    );
  }

  Widget _buildYearGrid() {
    final years = [
      for (var y = widget.lastDate.year; y >= widget.firstDate.year; y--) y,
    ];
    return GridView.builder(
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        mainAxisExtent: 34,
        crossAxisSpacing: 6,
        mainAxisSpacing: 6,
      ),
      itemCount: years.length,
      itemBuilder: (_, idx) {
        final y = years[idx];
        final isSel = y == _viewYear;
        return InkWell(
          onTap: () => setState(() {
            _viewYear = y;
            final maxDay = DateTime(y, _viewMonth + 1, 0).day;
            final clampedDay =
                _selected.day > maxDay ? maxDay : _selected.day;
            var cand = DateTime(y, _viewMonth, clampedDay);
            if (cand.isAfter(widget.lastDate)) cand = widget.lastDate;
            if (cand.isBefore(widget.firstDate)) cand = widget.firstDate;
            _selected = cand;
            _viewMonth = cand.month;
            _pickingYear = false;
          }),
          borderRadius: BorderRadius.circular(14),
          child: Container(
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: isSel ? BnzColors.deepPlum : const Color(0xFFF6F2F6),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Text(
              '$y',
              style: BnzTypography.caption(
                color: isSel ? BnzColors.white : BnzColors.inkPrimary,
              ).copyWith(fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
        );
      },
    );
  }
}
