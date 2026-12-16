import 'dart:async';
import 'dart:js_interop';
import 'dart:typed_data';
import 'package:web/web.dart' as web;
import 'venue_file_io.dart';

Future<bool> downloadBytes({
  required Uint8List bytes,
  required String fileName,
  required String mimeType,
}) async {
  final blobParts = <JSAny>[bytes.toJS].toJS;
  final blob = web.Blob(blobParts, web.BlobPropertyBag(type: mimeType));
  final url = web.URL.createObjectURL(blob);
  final anchor = web.HTMLAnchorElement()
    ..href = url
    ..download = fileName
    ..style.display = 'none';
  web.document.body?.append(anchor);
  anchor.click();
  anchor.remove();
  web.URL.revokeObjectURL(url);
  return true;
}

Future<PickedVenueFile?> pickExcelOrCsvFile() => pickFile(
      accept:
          '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv',
    );

Future<PickedVenueFile?> pickFile({required String accept}) async {
  final completer = Completer<PickedVenueFile?>();
  final input = web.HTMLInputElement()
    ..type = 'file'
    ..accept = accept;

  input.addEventListener(
    'change',
    (web.Event _) {
      final files = input.files;
      if (files == null || files.length == 0) {
        if (!completer.isCompleted) completer.complete(null);
        return;
      }
      final file = files.item(0);
      if (file == null) {
        if (!completer.isCompleted) completer.complete(null);
        return;
      }
      final reader = web.FileReader();
      reader.addEventListener(
        'load',
        (web.Event _) {
          final result = reader.result;
          if (result != null) {
            final buf = (result as JSArrayBuffer).toDart;
            if (!completer.isCompleted) {
              completer.complete(
                PickedVenueFile(name: file.name, bytes: buf.asUint8List()),
              );
            }
          } else if (!completer.isCompleted) {
            completer.complete(null);
          }
        }.toJS,
      );
      reader.readAsArrayBuffer(file);
    }.toJS,
  );

  input.click();
  return completer.future;
}

Future<bool> openPrintableHtml(String html) async {
  final blob = web.Blob(
    <JSAny>[html.toJS].toJS,
    web.BlobPropertyBag(type: 'text/html;charset=utf-8'),
  );
  final url = web.URL.createObjectURL(blob);
  web.window.open(url, '_blank');
  return true;
}
