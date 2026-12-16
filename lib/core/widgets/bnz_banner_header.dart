import 'package:flutter/material.dart';
import '../theme/bnz_colors.dart';
import '../theme/bnz_typography.dart';

/// Standard 104px photographic concert header used across inner BNZ ONE screens.
class BnzBannerHeader extends StatelessWidget {
  const BnzBannerHeader({
    super.key,
    required this.title,
    this.showBack = true,
    this.onBack,
    this.trailing,
  });

  final String title;
  final bool showBack;
  final VoidCallback? onBack;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final topPad = MediaQuery.of(context).padding.top;
    return SizedBox(
      height: 104 + (topPad > 24 ? topPad - 24 : 0),
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Container(color: BnzColors.headerBackdrop),
          Image.asset(
            'assets/images/header_crowd_banner.png',
            fit: BoxFit.cover,
            alignment: Alignment.topCenter,
          ),
          Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0x55291432),
                  Color(0x70210F1F),
                ],
              ),
            ),
          ),
          SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  if (showBack)
                    InkWell(
                      onTap: onBack ?? () => Navigator.of(context).maybePop(),
                      borderRadius: BorderRadius.circular(20),
                      child: const SizedBox(
                        width: 32,
                        height: 40,
                        child: Icon(
                          Icons.chevron_left,
                          color: BnzColors.white,
                          size: 24,
                        ),
                      ),
                    )
                  else
                    const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      title,
                      style: BnzTypography.headerTitle(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (trailing != null) ...[
                    trailing!,
                    const SizedBox(width: 8),
                  ],
                  Image.asset(
                    'assets/images/ev8nt_logo_white.png',
                    width: 92,
                    height: 42,
                    fit: BoxFit.contain,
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
