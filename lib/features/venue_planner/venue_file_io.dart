import 'dart:typed_data';

import 'venue_file_io_stub.dart'
    if (dart.library.js_interop) 'venue_file_io_web.dart' as impl;

class PickedVenueFile {
  const PickedVenueFile({required this.name, required this.bytes});
  final String name;
  final Uint8List bytes;
}

abstract final class VenueFileIo {
  static Future<bool> downloadBytes({
    required Uint8List bytes,
    required String fileName,
    required String mimeType,
  }) =>
      impl.downloadBytes(bytes: bytes, fileName: fileName, mimeType: mimeType);

  static Future<PickedVenueFile?> pickExcelOrCsvFile() =>
      impl.pickExcelOrCsvFile();

  static Future<PickedVenueFile?> pickFile({required String accept}) =>
      impl.pickFile(accept: accept);

  static Future<bool> openPrintableHtml(String html) =>
      impl.openPrintableHtml(html);
}

Future<bool> downloadBinaryFile({
  required Uint8List bytes,
  required String fileName,
  required String mimeType,
}) =>
    VenueFileIo.downloadBytes(
      bytes: bytes,
      fileName: fileName,
      mimeType: mimeType,
    );

Future<({String fileName, Uint8List bytes})?> pickUploadFile({
  String accept = '*/*',
}) async {
  final picked = await VenueFileIo.pickFile(accept: accept);
  if (picked == null) return null;
  return (fileName: picked.name, bytes: picked.bytes);
}
