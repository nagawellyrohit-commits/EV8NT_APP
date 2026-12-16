import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_buttons.dart';
import 'auth_hero_scaffold.dart';
import 'login_screen.dart';
import 'otp_verification_screen.dart';

enum _AuthStep { welcome, login, otp }

/// Figma 2554:543 — Single persistent auth screen where the hero backdrop and
/// fixed 240px white card never move; only the content inside the card changes
/// across Get Started -> BNZ/Client Login -> Verification OTP.
class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({super.key});

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  _AuthStep _step = _AuthStep.welcome;
  bool _isClientLogin = false;
  String _mobile = '';
  String _maskedNumber = '+91 ••••• 43210';

  void _openLogin({required bool isClient}) {
    setState(() {
      _isClientLogin = isClient;
      _step = _AuthStep.login;
    });
  }

  void _openOtp({
    required String mobile,
    required String maskedNumber,
    required bool isClientLogin,
  }) {
    setState(() {
      _mobile = mobile;
      _maskedNumber = maskedNumber;
      _isClientLogin = isClientLogin;
      _step = _AuthStep.otp;
    });
  }

  @override
  Widget build(BuildContext context) {
    final Widget cardBody = switch (_step) {
      _AuthStep.welcome => Padding(
          key: const ValueKey('auth_welcome'),
          padding: const EdgeInsets.fromLTRB(24, 22, 24, 22),
          child: Column(
            children: [
              SizedBox(
                width: double.infinity,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Text(
                      'Get Started',
                      style: BnzTypography.sectionTitle(),
                      textAlign: TextAlign.center,
                    ),
                    Positioned(
                      right: 0,
                      child: Tooltip(
                        message: 'Scan Invitation QR',
                        child: Material(
                          color: Colors.transparent,
                          child: InkWell(
                            key: const ValueKey('welcome_qr_scanner_btn'),
                            onTap: () => Navigator.of(context)
                                .pushNamed(AppRoutes.qrInviteScanner),
                            borderRadius: BorderRadius.circular(10),
                            child: Container(
                              width: 34,
                              height: 34,
                              decoration: BoxDecoration(
                                color: BnzColors.surfaceBlush,
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: BnzColors.borderLight,
                                  width: 1,
                                ),
                              ),
                              alignment: Alignment.center,
                              child: const Icon(
                                Icons.qr_code_scanner_rounded,
                                size: 19,
                                color: BnzColors.primaryMagenta,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Select a workspace to continue.',
                style: BnzTypography.dmBody(),
                textAlign: TextAlign.center,
              ),
              const Spacer(),
              BnzPrimaryPillButton(
                label: 'Partner Login',
                onPressed: () => _openLogin(isClient: false),
              ),
              const SizedBox(height: 13),
              BnzSecondaryPillButton(
                label: 'Client Login',
                onPressed: () => _openLogin(isClient: true),
              ),
            ],
          ),
        ),
      _AuthStep.login => LoginCardContent(
          key: ValueKey('auth_login_$_isClientLogin'),
          isClientLogin: _isClientLogin,
          initialMobile: _mobile,
          onBack: () => setState(() => _step = _AuthStep.welcome),
          onOtpRequested: _openOtp,
        ),
      _AuthStep.otp => OtpCardContent(
          key: ValueKey('auth_otp_$_mobile'),
          mobile: _mobile,
          maskedNumber: _maskedNumber,
          isClientLogin: _isClientLogin,
          onBack: () => setState(() => _step = _AuthStep.login),
        ),
    };

    return BnzAuthHeroScaffold(
      bottomPadding: EdgeInsets.zero,
      bottomPanel: cardBody,
    );
  }
}
