import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'bnz_colors.dart';

/// Typography ramp extracted from Figma (DM Sans + Inter).
abstract final class BnzTypography {
  static TextStyle heroTitle({Color color = BnzColors.white}) =>
      GoogleFonts.dmSans(
        fontSize: 26,
        fontWeight: FontWeight.w700,
        color: color,
        height: 1.18,
      );

  static TextStyle screenHeading({Color color = BnzColors.inkHeading}) =>
      GoogleFonts.inter(
        fontSize: 24,
        fontWeight: FontWeight.w600,
        color: color,
        height: 1.2,
      );

  static TextStyle sectionTitle({Color color = BnzColors.inkPrimary}) =>
      GoogleFonts.dmSans(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: color,
      );

  static TextStyle cardTitle({Color color = BnzColors.inkHeading}) =>
      GoogleFonts.inter(
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: color,
      );

  static TextStyle headerTitle({Color color = BnzColors.white}) =>
      GoogleFonts.inter(
        fontSize: 17,
        fontWeight: FontWeight.w600,
        color: color,
      );

  static TextStyle fieldLabel({Color color = BnzColors.inkPrimary}) =>
      GoogleFonts.inter(
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: color,
      );

  static TextStyle buttonLabel({Color color = BnzColors.white}) =>
      GoogleFonts.dmSans(
        fontSize: 13,
        fontWeight: FontWeight.w700,
        color: color,
      );

  static TextStyle body({Color color = BnzColors.inkBody}) =>
      GoogleFonts.inter(
        fontSize: 13,
        fontWeight: FontWeight.w400,
        color: color,
        height: 1.35,
      );

  static TextStyle dmBody({Color color = BnzColors.textMuted}) =>
      GoogleFonts.dmSans(
        fontSize: 13,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle subtitle({Color color = BnzColors.textSecondary}) =>
      GoogleFonts.inter(
        fontSize: 12,
        fontWeight: FontWeight.w400,
        color: color,
        height: 1.35,
      );

  static TextStyle badge({Color color = BnzColors.primaryMagenta}) =>
      GoogleFonts.inter(
        fontSize: 11,
        fontWeight: FontWeight.w600,
        color: color,
      );

  static TextStyle caption({Color color = BnzColors.textSecondary}) =>
      GoogleFonts.inter(
        fontSize: 10,
        fontWeight: FontWeight.w500,
        color: color,
      );

  static TextStyle eyebrow({Color color = BnzColors.primaryMagenta}) =>
      GoogleFonts.inter(
        fontSize: 11,
        fontWeight: FontWeight.w700,
        color: color,
        letterSpacing: 0.4,
      );
}
