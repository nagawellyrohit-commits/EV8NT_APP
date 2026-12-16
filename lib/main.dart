import 'package:flutter/material.dart';
import 'app.dart';
import 'data/store/bnz_app_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = BnzAppStore();
  await store.initialize();
  runApp(BnzOneApp(store: store));
}
