import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Contacts from 'expo-contacts';
import { useApp } from '../context/AppContext';
import {
  getAllContacts,
  addContact,
  updateContact,
  deleteContact
} from '../database/db';
import { COLORS } from '../constants/theme';

const CONTACT_TAGS = ['Friend', 'Roommate', 'Family', 'Classmate', 'Colleague'];

export default function ContactsScreen() {
  const router = useRouter();
  const { theme } = useApp();

  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [tag, setTag] = useState('Friend');

  const loadContacts = useCallback(async () => {
    const list = await getAllContacts();
    setContacts(list || []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadContacts();
    }, [loadContacts])
  );

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setEmail('');
    setUpiId('');
    setTag('Friend');
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingId(c.id ?? c._id);
    setName(c.name || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setUpiId(c.upiId || '');
    setTag(c.tag || 'Friend');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Name Required', 'Please enter the contact name.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      upiId: upiId.trim(),
      tag,
    };

    if (editingId) {
      await updateContact(editingId, payload);
    } else {
      await addContact(payload);
    }

    setShowModal(false);
    await loadContacts();
  };

  const handleDelete = async (c) => {
    const id = c.id ?? c._id;
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete contact "${c.name}"?`)) {
        await deleteContact(id);
        await loadContacts();
      }
      return;
    }
    Alert.alert('Delete Contact', `Are you sure you want to remove "${c.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteContact(id);
          await loadContacts();
        },
      },
    ]);
  };

  const handleImportDeviceContact = async () => {
    if (Platform.OS === 'web') {
      window.alert('Device contact import works on Android/iOS mobile devices. On Web, please use "Add Contact".');
      return;
    }
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Contacts permission is required to import from your phonebook.');
        return;
      }
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
        pageSize: 15,
      });

      if (!data || data.length === 0) {
        Alert.alert('No Contacts', 'No contacts found on this device.');
        return;
      }

      // Import first 5 phone contacts not already saved
      const existingNames = new Set(contacts.map((c) => c.name.toLowerCase()));
      let importedCount = 0;
      for (const dc of data) {
        if (importedCount >= 5) break;
        const contactName = dc.name?.trim();
        if (!contactName || existingNames.has(contactName.toLowerCase())) continue;
        await addContact({
          name: contactName,
          phone: dc.phoneNumbers?.[0]?.number || '',
          email: dc.emails?.[0]?.email || '',
          upiId: '',
          tag: 'Friend',
        });
        existingNames.add(contactName.toLowerCase());
        importedCount++;
      }

      await loadContacts();
      Alert.alert('Imported', `Imported ${importedCount} contact(s) from your phonebook.`);
    } catch (e) {
      Alert.alert('Import Error', 'Could not read device contacts.');
    }
  };

  const filtered = contacts.filter((c) => {
    const matchesTag = selectedTag === 'All' || c.tag === selectedTag;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.upiId || '').toLowerCase().includes(q);
    return matchesTag && matchesSearch;
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Top Action Bar */}
        <View style={styles.topRow}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: COLORS.secondary }]}
            onPress={openAddModal}
          >
            <Ionicons name="person-add" size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Add Contact</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.outlineBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={handleImportDeviceContact}
          >
            <Ionicons name="phone-portrait-outline" size={16} color={COLORS.secondary} />
            <Text style={[styles.outlineBtnText, { color: COLORS.secondary }]}>Import Phone</Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={18} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search by name, phone, or UPI ID..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Tag Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tagRow}
        >
          {['All', ...CONTACT_TAGS].map((t) => {
            const active = selectedTag === t;
            return (
              <TouchableOpacity
                key={t}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: active ? COLORS.secondary : theme.card,
                    borderColor: active ? COLORS.secondary : theme.border,
                  },
                ]}
                onPress={() => setSelectedTag(t)}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: active ? '#FFFFFF' : theme.textSecondary }}>
                  {t}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Contacts List */}
        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="people-outline" size={44} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No contacts found</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Add friends, roommates, or family members to easily split expenses with them.
            </Text>
          </View>
        ) : (
          filtered.map((c) => {
            const cid = String(c.id ?? c._id);
            return (
              <View
                key={cid}
                style={[styles.contactCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{(c.name || '?').charAt(0).toUpperCase()}</Text>
                </View>

                <View style={styles.infoCol}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.contactName, { color: theme.text }]}>{c.name}</Text>
                    <View style={[styles.tagPill, { backgroundColor: COLORS.secondary + '15' }]}>
                      <Text style={[styles.tagPillText, { color: COLORS.secondary }]}>{c.tag || 'Friend'}</Text>
                    </View>
                  </View>
                  {c.phone ? (
                    <Text style={[styles.subText, { color: theme.textSecondary }]}>📞 {c.phone}</Text>
                  ) : null}
                  {c.upiId ? (
                    <Text style={[styles.subText, { color: COLORS.success }]}>⚡ UPI: {c.upiId}</Text>
                  ) : null}
                  {c.email ? (
                    <Text style={[styles.subText, { color: theme.textMuted }]}>✉️ {c.email}</Text>
                  ) : null}
                </View>

                <View style={styles.actionCol}>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: COLORS.accent + '20' }]}
                    onPress={() => router.push('/split-expenses')}
                    accessibilityLabel="Split bill with contact"
                  >
                    <Ionicons name="git-branch-outline" size={16} color="#D97706" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: COLORS.secondary + '15' }]}
                    onPress={() => openEditModal(c)}
                  >
                    <Ionicons name="create-outline" size={16} color={COLORS.secondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, { backgroundColor: COLORS.expense + '15' }]}
                    onPress={() => handleDelete(c)}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.expense} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add/Edit Contact Modal */}
      <Modal visible={showModal} transparent animationType="fade" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {editingId ? 'Edit Contact' : 'Add New Contact'}
            </Text>

            <Text style={[styles.label, { color: theme.text }]}>Full Name *</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="e.g. Rahul Sharma"
              placeholderTextColor={theme.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={[styles.label, { color: theme.text }]}>Phone Number</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="+91 98765 43210"
              placeholderTextColor={theme.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={[styles.label, { color: theme.text }]}>UPI ID (for settlements)</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="e.g. rahul@okicici"
              placeholderTextColor={theme.textMuted}
              value={upiId}
              onChangeText={setUpiId}
            />

            <Text style={[styles.label, { color: theme.text }]}>Email</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="rahul@college.edu"
              placeholderTextColor={theme.textMuted}
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={[styles.label, { color: theme.text }]}>Relationship Tag</Text>
            <View style={styles.modalTagRow}>
              {CONTACT_TAGS.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.modalTagChip,
                    { backgroundColor: tag === t ? COLORS.secondary : theme.borderLight },
                  ]}
                  onPress={() => setTag(t)}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: tag === t ? '#FFFFFF' : theme.text }}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleSave}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save Contact</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  topRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  outlineBtnText: { fontSize: 13, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  tagRow: { gap: 8, paddingBottom: 12 },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  infoCol: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 },
  contactName: { fontSize: 15, fontWeight: '700' },
  tagPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  tagPillText: { fontSize: 10, fontWeight: '700' },
  subText: { fontSize: 12, marginTop: 1 },
  actionCol: { flexDirection: 'row', gap: 6, marginLeft: 8 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  modalTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  modalTagChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
});
