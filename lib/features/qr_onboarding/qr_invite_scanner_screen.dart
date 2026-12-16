import 'dart:convert';
import 'package:flutter/material.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/bnz_colors.dart';
import '../../core/theme/bnz_typography.dart';
import '../../core/widgets/bnz_feedback.dart';
import '../../data/store/store_provider.dart';
import '../venue_planner/venue_file_io.dart';

/// Screen 02 – Clean Invitation QR Scanner.
///
/// Full-bleed dark camera scanner containing ONLY:
/// - Back / Close action
/// - Camera scanning area with QR scanning frame
/// - Bottom icon bar: Upload QR from Gallery/Files + Torch toggle
/// - Camera permission handling & inline invalid/revoked QR rejection
class QrInviteScannerScreen extends StatefulWidget {
  const QrInviteScannerScreen({
    super.key,
    this.onPickQrImageOverride,
  });

  /// Optional test hook to supply a picked image file without OS file dialog.
  final Future<({String fileName, List<int> bytes})?> Function()?
      onPickQrImageOverride;

  @override
  State<QrInviteScannerScreen> createState() => _QrInviteScannerScreenState();
}

class _QrInviteScannerScreenState extends State<QrInviteScannerScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _scanAnim;

  bool _cameraPermissionGranted = true;
  bool _torchOn = false;
  String? _rejectionError;

  @override
  void initState() {
    super.initState();
    _scanAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _scanAnim.dispose();
    super.dispose();
  }

  /// Auto-detect handler invoked immediately when a QR code is scanned or
  /// decoded from an uploaded gallery/file image.
  void handleDetectedPayload(String rawPayload) {
    final store = BnzStoreProvider.of(context);
    final result = store.verifyInvitationQr(rawPayload);
    if (!result.valid || result.invitation == null) {
      setState(() {
        _rejectionError =
            result.error ?? 'Invalid, expired, or revoked invitation QR code.';
      });
      return;
    }

    setState(() => _rejectionError = null);
    Navigator.of(context).pushReplacementNamed(
      AppRoutes.qrRegistration,
      arguments: result.invitation,
    );
  }

  String? _extractTokenFromImageFile(String fileName, List<int> bytes) {
    // 1. Check embedded BNZ ONE QR payload inside image bytes (SVG/PNG metadata)
    final ascii = latin1.decode(bytes, allowInvalid: true);
    final payloadMatch =
        RegExp(r'bnzone://invite/[A-Za-z0-9_-]+', caseSensitive: false)
            .firstMatch(ascii);
    if (payloadMatch != null) return payloadMatch.group(0);

    final tokenInBytes =
        RegExp(r'BNZINV-[A-Za-z0-9_-]+', caseSensitive: false).firstMatch(ascii);
    if (tokenInBytes != null) return tokenInBytes.group(0);

    // 2. Fallback: check token encoded in saved QR image filename
    final tokenInName = RegExp(r'BNZINV-[A-Za-z0-9_-]+', caseSensitive: false)
        .firstMatch(fileName);
    if (tokenInName != null) return tokenInName.group(0);

    return null;
  }

  Future<void> _uploadFromGallery() async {
    ({String fileName, List<int> bytes})? picked;
    if (widget.onPickQrImageOverride != null) {
      picked = await widget.onPickQrImageOverride!();
    } else {
      final file = await pickUploadFile(
        accept: 'image/*,.png,.jpg,.jpeg,.webp,.svg',
      );
      if (file != null) {
        picked = (fileName: file.fileName, bytes: file.bytes);
      }
    }
    if (!mounted || picked == null) return;

    final token = _extractTokenFromImageFile(picked.fileName, picked.bytes);
    if (token == null) {
      setState(() {
        _rejectionError =
            'No valid BNZ ONE invitation QR code found in the selected image.';
      });
      return;
    }
    handleDetectedPayload(token);
  }

  @override
  Widget build(BuildContext context) {
    return BnzMobileFrame(
      backgroundColor: const Color(0xFF140915),
      child: Scaffold(
        backgroundColor: const Color(0xFF140915),
        body: Stack(
          fit: StackFit.expand,
          children: [
            // Camera background surface (subtle ambient glow when torch is ON)
            AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              decoration: BoxDecoration(
                gradient: RadialGradient(
                  center: Alignment.center,
                  radius: 0.85,
                  colors: _torchOn
                      ? [
                          const Color(0xFF3A1E3D),
                          const Color(0xFF140915),
                        ]
                      : [
                          const Color(0xFF210F1F),
                          const Color(0xFF120813),
                        ],
                ),
              ),
            ),

            SafeArea(
              child: Column(
                children: [
                  // Minimal Top Bar: Back / Close
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 16, 8),
                    child: Row(
                      children: [
                        Material(
                          color: Colors.transparent,
                          child: InkWell(
                            key: const ValueKey('qr_scanner_back'),
                            onTap: () => Navigator.of(context).maybePop(),
                            borderRadius: BorderRadius.circular(20),
                            child: Container(
                              width: 38,
                              height: 38,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.12),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.chevron_left_rounded,
                                color: BnzColors.white,
                                size: 24,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Scan QR Code',
                            style: BnzTypography.headerTitle(),
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Center Camera Scanning Frame (or Permission Denied Prompt)
                  Expanded(
                    child: Center(
                      child: _cameraPermissionGranted
                          ? _buildScanningFrame()
                          : _buildPermissionDenied(),
                    ),
                  ),

                  // Inline Rejection Banner (only shown on invalid/revoked QR)
                  if (_rejectionError != null)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
                      child: Container(
                        key: const ValueKey('qr_rejection_banner'),
                        width: double.infinity,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        decoration: BoxDecoration(
                          color: BnzColors.errorSurface,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: BnzColors.errorCrimson),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.error_outline_rounded,
                              color: BnzColors.errorCrimson,
                              size: 18,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _rejectionError!,
                                style: BnzTypography.caption(
                                  color: BnzColors.errorCrimson,
                                ).copyWith(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Bottom Scanner Controls: ONLY Upload from Gallery/Files + Torch
                  Padding(
                    padding: const EdgeInsets.fromLTRB(24, 6, 24, 34),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        _scannerActionIcon(
                          key: const ValueKey('qr_gallery_upload_btn'),
                          icon: Icons.photo_library_outlined,
                          label: 'Gallery',
                          active: false,
                          onTap: _uploadFromGallery,
                        ),
                        const SizedBox(width: 44),
                        _scannerActionIcon(
                          key: const ValueKey('qr_torch_toggle_btn'),
                          icon: _torchOn
                              ? Icons.flashlight_on_rounded
                              : Icons.flashlight_off_rounded,
                          label: 'Torch',
                          active: _torchOn,
                          onTap: _cameraPermissionGranted
                              ? () => setState(() => _torchOn = !_torchOn)
                              : null,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  static const String _sampleDilipPayload = 'bnzone://invite/BNZINV-DILIP-001';

  Widget _buildScanningFrame() {
    const double frameSize = 232;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        GestureDetector(
          key: const ValueKey('qr_sample_scan_frame'),
          onTap: () => handleDetectedPayload(_sampleDilipPayload),
          behavior: HitTestBehavior.opaque,
          child: SizedBox(
            width: frameSize,
            height: frameSize,
            child: Stack(
              children: [
                // Subtle sample QR visual inside frame (tap to scan Dilip's QR)
                Center(
                  child: Icon(
                    Icons.qr_code_2_rounded,
                    size: 148,
                    color: Colors.white.withValues(alpha: 0.16),
                  ),
                ),
                // Corner bracket frame
                CustomPaint(
                  size: const Size(frameSize, frameSize),
                  painter: _ScannerCornerPainter(
                    color: _rejectionError != null
                        ? BnzColors.errorCrimson
                        : BnzColors.brightMagenta,
                  ),
                ),
                // Subtle animated laser line
                AnimatedBuilder(
                  animation: _scanAnim,
                  builder: (_, __) => Positioned(
                    left: 16,
                    right: 16,
                    top: 18 + (_scanAnim.value * (frameSize - 38)),
                    child: Container(
                      height: 2.5,
                      decoration: BoxDecoration(
                        color: BnzColors.brightMagenta,
                        borderRadius: BorderRadius.circular(2),
                        boxShadow: [
                          BoxShadow(
                            color:
                                BnzColors.brightMagenta.withValues(alpha: 0.75),
                            blurRadius: 10,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'Align QR code inside the frame',
          style: BnzTypography.subtitle(
            color: BnzColors.white.withValues(alpha: 0.78),
          ),
        ),
        const SizedBox(height: 16),
        Material(
          color: Colors.transparent,
          child: InkWell(
            key: const ValueKey('qr_sample_dilip_btn'),
            onTap: () => handleDetectedPayload(_sampleDilipPayload),
            borderRadius: BorderRadius.circular(22),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
              decoration: BoxDecoration(
                color: BnzColors.primaryMagenta.withValues(alpha: 0.28),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: BnzColors.brightMagenta.withValues(alpha: 0.75),
                  width: 1.2,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.qr_code_scanner_rounded,
                    size: 16,
                    color: BnzColors.white,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    'Scan Sample QR · Dilip',
                    style: BnzTypography.caption(color: BnzColors.white)
                        .copyWith(fontSize: 12.5, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildPermissionDenied() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 28),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.videocam_off_outlined,
            size: 42,
            color: BnzColors.white,
          ),
          const SizedBox(height: 12),
          Text(
            'Camera Permission Required',
            style: BnzTypography.cardTitle(color: BnzColors.white),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 6),
          Text(
            'Enable camera access to scan a QR code, or upload a QR image from your gallery below.',
            style: BnzTypography.subtitle(
              color: BnzColors.white.withValues(alpha: 0.72),
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 14),
          TextButton(
            onPressed: () => setState(() => _cameraPermissionGranted = true),
            child: Text(
              'Allow Camera Access',
              style: BnzTypography.fieldLabel(color: BnzColors.brightMagenta),
            ),
          ),
        ],
      ),
    );
  }

  Widget _scannerActionIcon({
    required Key key,
    required IconData icon,
    required String label,
    required bool active,
    required VoidCallback? onTap,
  }) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Material(
          color: Colors.transparent,
          child: InkWell(
            key: key,
            onTap: onTap,
            borderRadius: BorderRadius.circular(28),
            child: Container(
              width: 54,
              height: 54,
              decoration: BoxDecoration(
                color: active
                    ? BnzColors.primaryMagenta
                    : Colors.white.withValues(alpha: 0.14),
                shape: BoxShape.circle,
                border: Border.all(
                  color: active
                      ? BnzColors.brightMagenta
                      : Colors.white.withValues(alpha: 0.28),
                  width: 1.2,
                ),
              ),
              child: Icon(
                icon,
                color: BnzColors.white,
                size: 24,
              ),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: BnzTypography.caption(
            color: active
                ? BnzColors.white
                : BnzColors.white.withValues(alpha: 0.78),
          ),
        ),
      ],
    );
  }
}

class _ScannerCornerPainter extends CustomPainter {
  const _ScannerCornerPainter({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final border = Paint()
      ..color = Colors.white.withValues(alpha: 0.22)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Offset.zero & size,
        const Radius.circular(18),
      ),
      border,
    );

    final corner = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;

    const double len = 28;
    const double r = 16;

    // Top-left
    canvas.drawPath(
      Path()
        ..moveTo(0, len)
        ..lineTo(0, r)
        ..quadraticBezierTo(0, 0, r, 0)
        ..lineTo(len, 0),
      corner,
    );
    // Top-right
    canvas.drawPath(
      Path()
        ..moveTo(size.width - len, 0)
        ..lineTo(size.width - r, 0)
        ..quadraticBezierTo(size.width, 0, size.width, r)
        ..lineTo(size.width, len),
      corner,
    );
    // Bottom-left
    canvas.drawPath(
      Path()
        ..moveTo(0, size.height - len)
        ..lineTo(0, size.height - r)
        ..quadraticBezierTo(0, size.height, r, size.height)
        ..lineTo(len, size.height),
      corner,
    );
    // Bottom-right
    canvas.drawPath(
      Path()
        ..moveTo(size.width - len, size.height)
        ..lineTo(size.width - r, size.height)
        ..quadraticBezierTo(
            size.width, size.height, size.width, size.height - r)
        ..lineTo(size.width, size.height - len),
      corner,
    );
  }

  @override
  bool shouldRepaint(covariant _ScannerCornerPainter oldDelegate) =>
      oldDelegate.color != color;
}
