import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ResolvedTheme } from '@ev8nt/design-tokens';
import { Ev8ntMobileApiClient } from '../services/api-client';

export function ExtendedOpsCampaignsScreen(props: {
  theme: ResolvedTheme;
  workspaceId: string;
  eventId: string;
}) {
  const { colors: c } = props.theme;
  const api = new Ev8ntMobileApiClient();
  const [vendorTitle, setVendorTitle] = useState('');
  const [inventoryName, setInventoryName] = useState('');
  const [mealDish, setMealDish] = useState('');
  const [feedback, setFeedback] = useState('');

  const addVendorReq = async () => {
    if (!vendorTitle.trim()) return;
    try {
      await api.createVendorRequirement(props.eventId, {
        workspaceId: props.workspaceId,
        vendorName: 'SoundCraft Pro',
        category: 'AV & Lighting',
        title: vendorTitle.trim(),
        informationalDocState: 'approve',
        dueAt: '2026-12-27T18:00:00Z',
      });
      setVendorTitle('');
      setFeedback('Vendor requirement saved (informational state only — zero EV8NT commercial intermediation).');
    } catch (e) {
      setFeedback(`Error: ${String(e)}`);
    }
  };

  const addInventory = async () => {
    if (!inventoryName.trim()) return;
    try {
      await api.createInventoryItem({
        workspaceId: props.workspaceId,
        eventId: props.eventId,
        name: inventoryName.trim(),
        category: 'Production',
        unit: 'units',
        openingQty: 50,
      });
      setInventoryName('');
      setFeedback('Inventory stock item created (unit-separated, zero accounting valuation).');
    } catch (e) {
      setFeedback(`Error: ${String(e)}`);
    }
  };

  const addMeal = async () => {
    if (!mealDish.trim()) return;
    try {
      await api.createHospitalityOrder(props.eventId, {
        mealSessionName: 'Gala Dinner',
        station: 'Main Banquet',
        menuItem: mealDish.trim(),
        dietaryPreference: 'Vegetarian',
        orderStatus: 'allocated',
      });
      setMealDish('');
      setFeedback('Hospitality meal order saved (external settlement only, no POS).');
    } catch (e) {
      setFeedback(`Error: ${String(e)}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.pad, { backgroundColor: c.canvas }]}>
      <Text style={[styles.h1, { color: c.text }]}>Extended Ops & Campaigns</Text>
      {Boolean(feedback) && <Text style={[styles.msg, { color: c.accent }]}>{feedback}</Text>}

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Vendor Requirement (OPS / E39–E42)</Text>
        <TextInput value={vendorTitle} onChangeText={setVendorTitle} placeholder="Deliverable title" placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={addVendorReq}>
          <Text style={styles.ctaText}>Create Vendor Requirement</Text>
        </Pressable>
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Production Inventory Stock (INV / E43–E46)</Text>
        <TextInput value={inventoryName} onChangeText={setInventoryName} placeholder="Stock item name" placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={addInventory}>
          <Text style={styles.ctaText}>Add Inventory Item</Text>
        </Pressable>
      </View>

      <View style={[styles.card, { borderColor: c.divider }]}>
        <Text style={[styles.h2, { color: c.text }]}>Hospitality F&B Order (HOS / E49–E51)</Text>
        <TextInput value={mealDish} onChangeText={setMealDish} placeholder="Menu item / dietary note" placeholderTextColor={c.muted} style={[styles.input, { borderColor: c.divider, color: c.text }]} />
        <Pressable style={[styles.cta, { backgroundColor: '#237A57' }]} onPress={addMeal}>
          <Text style={styles.ctaText}>Log Meal Allocation</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 20, gap: 14, paddingBottom: 40 },
  h1: { fontSize: 21, fontWeight: '700' },
  h2: { fontSize: 15.5, fontWeight: '700' },
  msg: { fontSize: 12.5, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  input: { borderWidth: 1, borderRadius: 10, padding: 11, fontSize: 13.5 },
  cta: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
