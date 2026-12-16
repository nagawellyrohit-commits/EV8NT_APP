import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_buttons.dart';
import '../../data/store/store_provider.dart';
import 'auth_hero_scaffold.dart';

/// Callback fired when OTP is successfully requested from [LoginCardContent].
typedef OtpRequestedCallback = void Function({
  required String mobile,
  required String maskedNumber,
  required bool isClientLogin,
});

/// Figma 2554:555 (BNZ Login), 2674:405 (Client Login), and 2674:161 (Number Not Registered).
class LoginScreen extends StatelessWidget {
  const LoginScreen({
    super.key,
    required this.isClientLogin,
  });

  final bool isClientLogin;

  @override
  Widget build(BuildContext context) {
    return BnzAuthHeroScaffold(
      bottomPadding: EdgeInsets.zero,
      bottomPanel: LoginCardContent(
        isClientLogin: isClientLogin,
        onBack: () => Navigator.of(context).maybePop(),
        onOtpRequested: ({
          required String mobile,
          required String maskedNumber,
          required bool isClientLogin,
        }) {
          Navigator.of(context).pushNamed(
            AppRoutes.otpVerification,
            arguments: {
              'mobile': mobile,
              'maskedNumber': maskedNumber,
              'isClientLogin': isClientLogin,
            },
          );
        },
      ),
    );
  }
}

/// Inner white card content for BNZ Login & Client Login (swaps inside the fixed 240px card).
class LoginCardContent extends StatefulWidget {
  const LoginCardContent({
    super.key,
    required this.isClientLogin,
    required this.onBack,
    required this.onOtpRequested,
    this.initialMobile = '',
  });

  final bool isClientLogin;
  final VoidCallback onBack;
  final OtpRequestedCallback onOtpRequested;
  final String initialMobile;

  @override
  State<LoginCardContent> createState() => _LoginCardContentState();
}

class _LoginCardContentState extends State<LoginCardContent> {
  late final TextEditingController _mobileCtrl =
      TextEditingController(text: widget.initialMobile);
  final FocusNode _mobileFocus = FocusNode();
  bool _numberNotRegistered = false;
  bool _showLengthError = false;
  bool _submitting = false;
  String? _serverError;

  @override
  void initState() {
    super.initState();
    _mobileFocus.addListener(() {
      if (!_mobileFocus.hasFocus && mounted) {
        final len = _digits.length;
        if (len > 0 && len < 10) {
          setState(() => _showLengthError = true);
        }
      }
    });
  }

  @override
  void dispose() {
    _mobileFocus.dispose();
    _mobileCtrl.dispose();
    super.dispose();
  }

  String get _digits => _mobileCtrl.text.replaceAll(RegExp(r'\D'), '');

  Future<void> _sendOtp() async {
    final digits = _digits;
    if (digits.length < 10) {
      setState(() {
        _showLengthError = true;
        _numberNotRegistered = false;
      });
      return;
    }
    setState(() {
      _submitting = true;
      _showLengthError = false;
      _numberNotRegistered = false;
      _serverError = null;
    });

    final store = BnzStoreProvider.of(context);
    final res = await store.requestWorkspaceLoginOtp(
      mobileNumber: digits,
      isClientLogin: widget.isClientLogin,
    );

    if (!mounted) return;
    setState(() => _submitting = false);

    if (!res.otp.registered) {
      setState(() {
        _numberNotRegistered = true;
        _serverError = res.error;
      });
      return;
    }

    widget.onOtpRequested(
      mobile: digits,
      maskedNumber: res.otp.maskedNumber,
      isClientLogin: widget.isClientLogin,
    );
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.isClientLogin ? 'Client Login' : 'Partner Login';
    final digits = _digits;
    final isValidLength = digits.length == 10;
    final isTooShortError = _showLengthError && digits.length < 10;
    final hasError = _numberNotRegistered || isTooShortError;
    final isValidGreen = isValidLength && !_numberNotRegistered;
    final canSubmit = digits.isNotEmpty;

    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 18, 24, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(title, style: BnzTypography.sectionTitle()),
              InkWell(
                onTap: widget.onBack,
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: BnzColors.surfaceBlush,
                    shape: BoxShape.circle,
                    border: Border.all(color: BnzColors.borderLight),
                    boxShadow: BnzColors.subtleShadow,
                  ),
                  child: const Icon(
                    Icons.chevron_left,
                    color: BnzColors.inkPrimary,
                    size: 22,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: hasError ? 10 : 14),
          Container(
            height: 48,
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(
              color: hasError
                  ? BnzColors.errorSurface
                  : isValidGreen
                      ? BnzColors.successSurface
                      : BnzColors.surfaceInput,
              borderRadius: BorderRadius.circular(10),
              border: hasError
                  ? Border.all(
                      color: BnzColors.errorCrimson,
                      width: 1.5,
                    )
                  : isValidGreen
                      ? Border.all(
                          color: BnzColors.successGreen,
                          width: 1.5,
                        )
                      : null,
            ),
            child: Row(
              children: [
                Text(
                  '+91',
                  style: BnzTypography.body(
                    color: isValidGreen
                        ? BnzColors.successGreen
                        : hasError
                            ? BnzColors.errorCrimson
                            : BnzColors.textSecondary,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextField(
                    controller: _mobileCtrl,
                    focusNode: _mobileFocus,
                    keyboardType: TextInputType.number,
                    textInputAction: TextInputAction.done,
                    onSubmitted: (_) => _sendOtp(),
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(10),
                    ],
                    onChanged: (_) => setState(() {
                      _numberNotRegistered = false;
                      _showLengthError = false;
                    }),
                    style: BnzTypography.body(
                      color: BnzColors.inkPrimary,
                    ),
                    decoration: InputDecoration(
                      hintText: 'Mobile Number',
                      hintStyle: BnzTypography.body(
                        color: BnzColors.textPlaceholder,
                      ),
                      border: InputBorder.none,
                      isDense: true,
                    ),
                  ),
                ),
                if (isValidGreen)
                  const Icon(
                    Icons.check_circle,
                    color: BnzColors.successGreen,
                    size: 20,
                  )
                else if (hasError)
                  const Icon(
                    Icons.error_outline,
                    color: BnzColors.errorCrimson,
                    size: 20,
                  ),
              ],
            ),
          ),
          if (_numberNotRegistered) ...[
            const SizedBox(height: 6),
            // Verbatim Figma copy from 2674:161 (Number Not Registered) or workspace guard
            Text(
              _serverError ?? 'Invalid Number. Enter your register mobile number.',
              style: BnzTypography.subtitle(
                color: BnzColors.errorCrimson,
              ).copyWith(fontSize: 12, height: 1.2),
            ),
          ] else if (isTooShortError) ...[
            const SizedBox(height: 6),
            Text(
              'Please enter a valid 10-digit mobile number.',
              style: BnzTypography.subtitle(
                color: BnzColors.errorCrimson,
              ).copyWith(fontSize: 12, height: 1.2),
            ),
          ],
          SizedBox(height: hasError ? 4 : 10),
          // Quick demo numbers matching Figma prototype layers
          Wrap(
            spacing: 8,
            children: [
              GestureDetector(
                onTap: () => setState(() {
                  _mobileCtrl.text =
                      widget.isClientLogin ? '9820041022' : '9876543210';
                  _numberNotRegistered = false;
                  _showLengthError = false;
                  _serverError = null;
                }),
                child: Text(
                  widget.isClientLogin
                      ? 'Client Demo: 98200 41022'
                      : 'Demo: 98765 43210',
                  style: BnzTypography.caption(
                    color: BnzColors.primaryMagenta,
                  ),
                ),
              ),
              GestureDetector(
                onTap: () => setState(() {
                  _mobileCtrl.text = '9876543211';
                  _numberNotRegistered = false;
                  _showLengthError = false;
                }),
                child: Text(
                  'Unregistered: 98765 43211',
                  style: BnzTypography.caption(
                    color: BnzColors.textMuted,
                  ),
                ),
              ),
            ],
          ),
          const Spacer(),
          BnzPrimaryPillButton(
            label: _submitting ? 'Sending...' : 'Send Verification OTP',
            enabled: canSubmit && !_submitting,
            onPressed: _sendOtp,
          ),
        ],
      ),
    );
  }
}
