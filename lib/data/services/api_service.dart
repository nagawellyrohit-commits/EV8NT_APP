/// API-ready service layer encapsulating OTP auth, WhatsApp messaging queue,
/// Excel bulk guest import preview, and Client Registration PDF export.
/// Swap [MockBnzApiService] with a live HTTP implementation without touching UI.

class OtpRequestResult {
  const OtpRequestResult({
    required this.registered,
    required this.maskedNumber,
    this.demoOtp = '482913',
  });

  final bool registered;
  final String maskedNumber;
  final String demoOtp;
}

class ExcelImportPreviewResult {
  const ExcelImportPreviewResult({
    required this.fileName,
    required this.totalRowsDetected,
    required this.mappedFieldCount,
    required this.readyNames,
    required this.duplicateMessage,
  });

  final String fileName;
  final int totalRowsDetected;
  final int mappedFieldCount;
  final List<String> readyNames;
  final String duplicateMessage;
}

abstract class BnzApiService {
  Future<OtpRequestResult> requestOtp({
    required String mobileNumber,
    required bool isClientLogin,
  });

  Future<bool> verifyOtp({
    required String mobileNumber,
    required String otp,
  });

  Future<String> queueWhatsAppSeatingMessage({
    required String guestName,
    required String tableLabel,
    required String seatLabel,
  });

  Future<ExcelImportPreviewResult> parseGuestExcelFile(String fileName);

  Future<String> generateClientRegistrationPdf(String companyName);
}

class MockBnzApiService implements BnzApiService {
  // Figma prototype demo numbers:
  // Valid registered numbers: +91 98765 43210, +91 98200 41025, +91 98200 42026
  // Unregistered demo number: +91 98765 43211
  static const Set<String> _registeredSuffixes = {
    '9876543210',
    '9820041025',
    '9820042026',
    '9820041021',
    '9820041022',
  };

  String _digitsOnly(String raw) => raw.replaceAll(RegExp(r'[^0-9]'), '');

  @override
  Future<OtpRequestResult> requestOtp({
    required String mobileNumber,
    required bool isClientLogin,
  }) async {
    final digits = _digitsOnly(mobileNumber);
    final last10 =
        digits.length >= 10 ? digits.substring(digits.length - 10) : digits;
    final last5 =
        last10.length >= 5 ? last10.substring(last10.length - 5) : last10;
    final registered = _registeredSuffixes.contains(last10);
    return OtpRequestResult(
      registered: registered,
      maskedNumber: '+91 ••••• $last5',
      demoOtp: '482913',
    );
  }

  @override
  Future<bool> verifyOtp({
    required String mobileNumber,
    required String otp,
  }) async {
    // Figma prototype valid OTP: 482913 | invalid OTP demo: 482910
    return otp.trim() == '482913';
  }

  @override
  Future<String> queueWhatsAppSeatingMessage({
    required String guestName,
    required String tableLabel,
    required String seatLabel,
  }) async {
    return 'WhatsApp · Seating message queued ($tableLabel · $seatLabel)';
  }

  @override
  Future<ExcelImportPreviewResult> parseGuestExcelFile(String fileName) async {
    return ExcelImportPreviewResult(
      fileName: fileName,
      totalRowsDetected: 5,
      mappedFieldCount: 4,
      readyNames: const ['Isha Kapoor', 'Dev Malhotra'],
      duplicateMessage: 'Meera Sharma already exists in this event.',
    );
  }

  @override
  Future<String> generateClientRegistrationPdf(String companyName) async {
    return '$companyName - Registration Summary.pdf';
  }
}
