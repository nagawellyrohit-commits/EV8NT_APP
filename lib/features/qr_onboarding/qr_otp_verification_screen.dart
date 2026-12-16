import 'dart:async';
import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_banner_header.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';
import 'qr_onboarding_models.dart';

/// Screen 04 – Mobile Number Verification (OTP) for QR Registration.
///
/// Reuses existing OTP verification service, enforces max attempt lockouts,
/// supports resend countdown & mobile number correction, and activates the
/// account ONLY after successful verification.
class QrOtpVerificationScreen extends StatefulWidget {
  const QrOtpVerificationScreen({
    super.key,
    required this.draft,
  });

  final PendingQrRegistration draft;

  @override
  State<QrOtpVerificationScreen> createState() =>
      _QrOtpVerificationScreenState();
}

class _QrOtpVerificationScreenState extends State<QrOtpVerificationScreen> {
  static const int _maxAttempts = 5;

  final List<TextEditingController> _digits =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> _nodes = List.generate(6, (_) => FocusNode());

  int _failedAttempts = 0;
  int _secondsLeft = 30;
  String? _errorText;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startCountdown();
  }

  void _startCountdown() {
    _timer?.cancel();
    setState(() => _secondsLeft = 30);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_secondsLeft <= 1) {
        t.cancel();
        setState(() => _secondsLeft = 0);
      } else {
        setState(() => _secondsLeft--);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    for (final c in _digits) {
      c.dispose();
    }
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  String get _otpValue => _digits.map((c) => c.text).join();
  bool get _locked => _failedAttempts >= _maxAttempts;

  void _fillOtp(String code) {
    for (var i = 0; i < 6 && i < code.length; i++) {
      _digits[i].text = code[i];
    }
    setState(() => _errorText = null);
  }

  void _changeMobileNumber() {
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.qrRegistration,
      arguments: {
        'invitation': widget.draft.invitation,
        'draft': widget.draft,
      },
    );
  }

  Future<void> _verify() async {
    if (_locked) return;
    final store = BnzStoreProvider.of(context);
    final valid = await store.api.verifyOtp(
      mobileNumber: widget.draft.mobileDigits,
      otp: _otpValue,
    );
    if (!mounted) return;
    if (!valid) {
      setState(() {
        _failedAttempts++;
        final left = _maxAttempts - _failedAttempts;
        _errorText = left > 0
            ? 'Incorrect OTP. $left attempt(s) remaining.'
            : 'Too many incorrect attempts. Please resend a new OTP.';
      });
      return;
    }

    final completion = store.completeQrRegistrationAfterOtp(widget.draft);
    if (completion.error != null || completion.member == null) {
      setState(() => _errorText = completion.error ?? 'Verification failed.');
      return;
    }

    Navigator.of(context).pushNamedAndRemoveUntil(
      AppRoutes.qrWelcomeConfirmation,
      (_) => false,
      arguments: completion.member!.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final complete = _otpValue.length == 6 && !_locked;

    return BnzMobileFrame(
      backgroundColor: BnzColors.warmCanvas,
      child: Scaffold(
        backgroundColor: BnzColors.warmCanvas,
        body: Column(
          children: [
            BnzBannerHeader(
              title: 'Verify Mobile Number',
              onBack: _changeMobileNumber,
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    BnzCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Mobile OTP Verification',
                            style: BnzTypography.cardTitle(),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Enter the 6-digit OTP sent to ${widget.draft.maskedMobile} to activate your ${widget.draft.invitation.workspaceName} account.',
                            style: BnzTypography.subtitle(),
                          ),
                          const SizedBox(height: 6),
                          GestureDetector(
                            onTap: _changeMobileNumber,
                            child: Text(
                              'Change Mobile Number',
                              style: BnzTypography.badge(),
                            ),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: List.generate(6, (i) {
                              return SizedBox(
                                width: 44,
                                height: 44,
                                child: TextField(
                                  key: ValueKey('qr_otp_digit_$i'),
                                  controller: _digits[i],
                                  focusNode: _nodes[i],
                                  enabled: !_locked,
                                  maxLength: 1,
                                  textAlign: TextAlign.center,
                                  keyboardType: TextInputType.number,
                                  style: BnzTypography.cardTitle(),
                                  onChanged: (v) {
                                    setState(() => _errorText = null);
                                    if (v.isNotEmpty && i < 5) {
                                      _nodes[i + 1].requestFocus();
                                    } else if (v.isEmpty && i > 0) {
                                      _nodes[i - 1].requestFocus();
                                    }
                                  },
                                  decoration: InputDecoration(
                                    counterText: '',
                                    contentPadding: EdgeInsets.zero,
                                    filled: true,
                                    fillColor: BnzColors.surfaceInput,
                                    border: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(10),
                                      borderSide: BorderSide(
                                        color: _errorText != null
                                            ? BnzColors.errorCrimson
                                            : BnzColors.borderDefault,
                                      ),
                                    ),
                                    enabledBorder: OutlineInputBorder(
                                      borderRadius: BorderRadius.circular(10),
                                      borderSide: BorderSide(
                                        color: _errorText != null
                                            ? BnzColors.errorCrimson
                                            : BnzColors.borderDefault,
                                      ),
                                    ),
                                  ),
                                ),
                              );
                            }),
                          ),
                          if (_errorText != null) ...[
                            const SizedBox(height: 10),
                            Text(
                              _errorText!,
                              key: const ValueKey('qr_otp_error'),
                              style: BnzTypography.subtitle(
                                color: BnzColors.errorCrimson,
                              ),
                            ),
                          ],
                          const SizedBox(height: 12),
                          // Auto-detect / demo fill helpers matching existing OTP screen
                          Wrap(
                            spacing: 14,
                            runSpacing: 6,
                            children: [
                              GestureDetector(
                                onTap: () => _fillOtp('482913'),
                                child: Text(
                                  'Auto-fill valid OTP: 482913',
                                  style: BnzTypography.caption(
                                    color: BnzColors.primaryMagenta,
                                  ),
                                ),
                              ),
                              GestureDetector(
                                onTap: () => _fillOtp('482910'),
                                child: Text(
                                  'Test invalid: 482910',
                                  style: BnzTypography.caption(
                                    color: BnzColors.textMuted,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          Center(
                            child: GestureDetector(
                              onTap: (_secondsLeft == 0 || _locked)
                                  ? () {
                                      setState(() {
                                        _failedAttempts = 0;
                                        _errorText = null;
                                      });
                                      _startCountdown();
                                      showBnzToast(
                                        context,
                                        'A fresh verification OTP has been sent.',
                                      );
                                    }
                                  : null,
                              child: Text(
                                _secondsLeft > 0 && !_locked
                                    ? 'Resend OTP in $_secondsLeft Secs'
                                    : 'Resend OTP',
                                style: BnzTypography.subtitle(
                                  color: (_secondsLeft > 0 && !_locked)
                                      ? BnzColors.textMuted
                                      : BnzColors.primaryMagenta,
                                ).copyWith(fontWeight: FontWeight.w600),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    BnzCtaButton(
                      label: 'Verify & Activate Account',
                      width: double.infinity,
                      enabled: complete,
                      onPressed: _verify,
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
}
