import 'dart:typed_data';
import 'venue_file_io.dart';

Future<bool> downloadBytes({
  required Uint8List bytes,
  required String fileName,
  required String mimeType,
}) async {
  return false;
}

Future<PickedVenueFile?> pickExcelOrCsvFile() async {
  return null;
}

Future<PickedVenueFile?> pickFile({required String accept}) async {
  return null;
}

Future<bool> openPrintableHtml(String html) async {
  return false;
}
