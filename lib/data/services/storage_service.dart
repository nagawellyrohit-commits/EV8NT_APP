import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

/// Persistent local JSON storage wrapper built on SharedPreferences.
class StorageService {
  static const String _stateKey = 'bnz_one_persisted_state_v1';

  Future<Map<String, dynamic>?> loadState() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_stateKey);
      if (raw == null || raw.isEmpty) return null;
      return jsonDecode(raw) as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  Future<void> saveState(Map<String, dynamic> state) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_stateKey, jsonEncode(state));
    } catch (_) {
      // Gracefully ignore persistence errors in ephemeral test environments.
    }
  }

  Future<void> clearState() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_stateKey);
    } catch (_) {}
  }
}
