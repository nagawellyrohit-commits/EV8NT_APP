import 'dart:async';
import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';
import 'auth_hero_scaffold.dart';

/// Figma 2554:573 (Verification Code) and 2674:290 (Incorrect OTP).
class OtpVerificationScreen extends StatelessWidget {
  const OtpVerificationScreen({
    super.key,
    required this.mobile,
    required this.maskedNumber,
    required this.isClientLogin,
  });

  final String mobile;
  final String maskedNumber;
  final bool isClientLogin;

  @override
  Widget build(BuildContext context) {
    return BnzAuthHeroScaffold(
      bottomPadding: EdgeInsets.zero,
      bottomPanel: OtpCardContent(
        mobile: mobile,
        maskedNumber: maskedNumber,
        isClientLogin: isClientLogin,
        onBack: () => Navigator.of(context).maybePop(),
      ),
    );
  }
}

/// Inner white card content for Verification OTP (swaps inside the fixed 240px card).
class OtpCardContent extends StatefulWidget {
  const OtpCardContent({
    super.key,
    required this.mobile,
    required this.maskedNumber,
    required this.isClientLogin,
    required this.onBack,
  });

  final String mobile;
  final String maskedNumber;
  final bool isClientLogin;
  final VoidCallback onBack;

  @override
  State<OtpCardContent> createState() => _OtpCardContentState();
}

class _OtpCardContentState extends State<OtpCardContent> {
  final List<TextEditingController> _digits =
      List.generate(6, (_) => TextEditingController());
  final List<FocusNode> _nodes = List.generate(6, (_) => FocusNode());
  bool _incorrectOtp = false;
  int _secondsLeft = 30;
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

  void _fillDemoOtp(String code) {
    for (var i = 0; i < 6 && i < code.length; i++) {
      _digits[i].text = code[i];
    }
    setState(() => _incorrectOtp = false);
  }

  Future<void> _verify() async {
    final store = BnzStoreProvider.of(context);
    final valid = await store.api.verifyOtp(
      mobileNumber: widget.mobile,
      otp: _otpValue,
    );
    if (!mounted) return;
    if (!valid) {
      setState(() => _incorrectOtp = true);
      return;
    }

    final existingMember = store.findMemberByMobile(widget.mobile);

    if (widget.isClientLogin) {
      if (existingMember != null &&
          (existingMember.accountType == 'Client Member' ||
              existingMember.teamScope == 'Client Team')) {
        store.setMemberSession(existingMember);
      } else {
        store.setClientSession(clientName: 'ABC Enterprises');
      }
      // Show inline "Client login successful" dialog, then ALWAYS route into Client Workspace
      // (never BNZ Admin Dashboard).
      await showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(
            'Client login successful',
            style: BnzTypography.cardTitle(),
          ),
          content: Text(
            'Your mobile number has been verified.',
            style: BnzTypography.body(),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: Text(
                'Done',
                style: BnzTypography.fieldLabel(
                  color: BnzColors.primaryMagenta,
                ),
              ),
            ),
          ],
        ),
      );
      if (!mounted) return;
      Navigator.of(context).pushNamedAndRemoveUntil(
        AppRoutes.clientWorkspace,
        (_) => false,
      );
      return;
    }

    if (existingMember != null &&
        existingMember.accountType == 'BNZ Member') {
      store.setMemberSession(existingMember);
    } else {
      store.setBnzAdminSession();
    }
    Navigator.of(context).pushNamedAndRemoveUntil(
      AppRoutes.homeAdmin,
      (_) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final complete = _otpValue.length == 6;

    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Verification OTP',
                style: BnzTypography.sectionTitle(),
              ),
              InkWell(
                onTap: widget.onBack,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: BnzColors.surfaceBlush,
                    shape: BoxShape.circle,
                    border: Border.all(color: BnzColors.borderLight),
                  ),
                  child: const Icon(
                    Icons.chevron_left,
                    color: BnzColors.inkPrimary,
                    size: 20,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          Text(
            'A six-digit OTP was sent to ${widget.maskedNumber}',
            style: BnzTypography.dmBody().copyWith(fontSize: 12.5),
          ),
          SizedBox(height: _incorrectOtp ? 8 : 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: List.generate(6, (i) {
              return SizedBox(
                width: 48,
                height: 42,
                child: TextField(
                  controller: _digits[i],
                  focusNode: _nodes[i],
                  maxLength: 1,
                  textAlign: TextAlign.center,
                  keyboardType: TextInputType.number,
                  style: BnzTypography.cardTitle(),
                  onChanged: (v) {
                    setState(() => _incorrectOtp = false);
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
                        color: _incorrectOtp
                            ? BnzColors.errorCrimson
                            : BnzColors.borderDefault,
                      ),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: BorderSide(
                        color: _incorrectOtp
                            ? BnzColors.errorCrimson
                            : BnzColors.borderDefault,
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
          if (_incorrectOtp) ...[
            const SizedBox(height: 5),
            Text(
              'Incorrect verification OTP. Please try again.',
              style: BnzTypography.subtitle(
                color: BnzColors.errorCrimson,
              ).copyWith(fontSize: 11.5, height: 1.2),
            ),
          ],
          SizedBox(height: _incorrectOtp ? 3 : 8),
          Row(
            children: [
              GestureDetector(
                onTap: () => _fillDemoOtp('482913'),
                child: Text(
                  'Fill valid: 482913',
                  style: BnzTypography.caption(
                    color: BnzColors.primaryMagenta,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              GestureDetector(
                onTap: () => _fillDemoOtp('482910'),
                child: Text(
                  'Fill invalid: 482910',
                  style: BnzTypography.caption(
                    color: BnzColors.textMuted,
                  ),
                ),
              ),
            ],
          ),
          const Spacer(),
          BnzPrimaryPillButton(
            label: _incorrectOtp ? 'Try Again' : 'Verify & Sign in',
            enabled: complete,
            onPressed: _verify,
          ),
          const SizedBox(height: 6),
          Center(
            child: GestureDetector(
              onTap: _secondsLeft == 0
                  ? () {
                      _startCountdown();
                      showBnzToast(
                        context,
                        'A new code has been requested in this demo.',
                      );
                    }
                  : null,
              child: Text(
                _secondsLeft > 0
                    ? 'Resend OTP in $_secondsLeft Secs'
                    : 'Resend OTP',
                style: BnzTypography.subtitle(
                  color: _secondsLeft > 0
                      ? BnzColors.textMuted
                      : BnzColors.primaryMagenta,
                ).copyWith(fontSize: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
