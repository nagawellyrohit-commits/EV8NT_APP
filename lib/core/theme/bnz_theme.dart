import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'bnz_colors.dart';

abstract final class BnzTheme {
  static ThemeData get light => ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        scaffoldBackgroundColor: BnzColors.white,
        colorScheme: const ColorScheme.light(
          primary: BnzColors.primaryMagenta,
          secondary: BnzColors.deepPlum,
          surface: BnzColors.white,
          error: BnzColors.errorCrimson,
          onPrimary: BnzColors.white,
          onSurface: BnzColors.inkPrimary,
        ),
        textTheme: GoogleFonts.interTextTheme(),
        dividerColor: BnzColors.borderDivider,
        appBarTheme: const AppBarTheme(
          elevation: 0,
          backgroundColor: BnzColors.headerBackdrop,
          foregroundColor: BnzColors.white,
        ),
      );
}
