import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useVocabulary } from '../context/VocabularyContext';
import { loginWithEmail, logout, resetPassword, signUpWithEmail } from '../services/authService';

function confirmDialog(message) {
  if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
    return window.confirm(message);
  }
  return null;
}

export default function SettingsScreen() {
  const {
    clearAllSets,
    vocabularySets,
    currentUser,
    syncStatus,
    isOnline,
    authLoading,
    hasLocalDataToMigrate,
    migrateLocalData
  } = useVocabulary();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const syncText = !currentUser
    ? 'Chế độ local'
    : !isOnline || syncStatus === 'offline'
      ? 'Đang offline, dữ liệu sẽ đồng bộ khi có mạng'
      : syncStatus === 'syncing'
        ? 'Đang đồng bộ...'
        : syncStatus === 'error'
          ? 'Chưa thể đồng bộ, sẽ thử lại khi có mạng'
          : 'Đã đồng bộ';
  const connectionText = isOnline ? 'Đã kết nối' : 'Đang offline, dữ liệu sẽ đồng bộ khi có mạng';

  const handleAuthAction = async (action) => {
    if (!email.trim() || !password) {
      setAuthError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    try {
      await action(email, password);
      setPassword('');
    } catch (error) {
      setAuthError(error.message || 'Không thể xác thực tài khoản.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await logout();
    } catch (error) {
      setAuthError(error.message || 'Không thể đăng xuất.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setAuthError('Vui lòng nhập email để đặt lại mật khẩu.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    try {
      await resetPassword(email);
      Alert.alert('Thành công', 'Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.');
    } catch (error) {
      const msg = error.code === 'auth/user-not-found'
        ? 'Không tìm thấy tài khoản với email này.'
        : error.code === 'auth/invalid-email'
          ? 'Email không hợp lệ.'
          : error.message || 'Không thể gửi email đặt lại mật khẩu.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleClearAll = async () => {
    const message = `Bạn sắp xóa ${vocabularySets.length} bộ từ. Hành động này không thể hoàn tác.`;
    const confirmed = confirmDialog(message);
    if (confirmed === true) {
      await clearAllSets();
      Alert.alert('Thành công', 'Đã xóa tất cả dữ liệu');
      return;
    }
    if (confirmed === false) return;

    Alert.alert(
      'Xóa tất cả dữ liệu',
      message,
      [
        { text: 'Hủy', onPress: () => {}, style: 'cancel' },
        {
          text: 'Xóa',
          onPress: async () => {
            await clearAllSets();
            Alert.alert('Thành công', 'Đã xóa tất cả dữ liệu');
          },
          style: 'destructive'
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Cài đặt</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tài khoản và đồng bộ</Text>
        <View style={styles.accountCard}>
          <View style={styles.statusRow}>
            <MaterialIcons
              name={currentUser ? 'cloud-done' : 'cloud-off'}
              size={22}
              color={currentUser ? '#3478F6' : '#7d7d7d'}
            />
            <View style={styles.statusText}>
              <Text style={styles.cardTitle}>
                {currentUser ? currentUser.email : 'Chưa đăng nhập'}
              </Text>
              <Text style={styles.cardValue}>
                {authLoading ? 'Đang kiểm tra tài khoản...' : currentUser ? connectionText : syncText}
              </Text>
              {currentUser && !authLoading && <Text style={styles.cardValue}>{syncText}</Text>}
            </View>
          </View>

          {!currentUser && (
            <>
              <Text style={styles.localNotice}>
                Bạn đang dùng chế độ local. Đăng nhập để đồng bộ dữ liệu giữa máy tính và điện thoại.
              </Text>
              <TextInput
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
              />
              <TextInput
                style={styles.input}
                secureTextEntry
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
              />
              <View style={styles.authButtons}>
                <TouchableOpacity
                  style={[styles.authButton, authBusy && styles.disabledButton]}
                  disabled={authBusy}
                  onPress={() => handleAuthAction(loginWithEmail)}
                >
                  <Text style={styles.authButtonText}>Đăng nhập</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.authButton, styles.secondaryButton, authBusy && styles.disabledButton]}
                  disabled={authBusy}
                  onPress={() => handleAuthAction(signUpWithEmail)}
                >
                  <Text style={styles.secondaryButtonText}>Đăng ký</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.forgotButton}
                onPress={handleForgotPassword}
                disabled={authBusy}
              >
                <Text style={styles.forgotText}>Quên mật khẩu?</Text>
              </TouchableOpacity>
            </>
          )}

          {currentUser && (
            <>
              {hasLocalDataToMigrate && (
                <TouchableOpacity style={styles.migrateButton} onPress={migrateLocalData}>
                  <Text style={styles.migrateButtonText}>Đồng bộ dữ liệu local lên cloud</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.logoutButton, authBusy && styles.disabledButton]}
                disabled={authBusy}
                onPress={handleLogout}
              >
                <Text style={styles.logoutText}>Đăng xuất</Text>
              </TouchableOpacity>
            </>
          )}

          {!!authError && <Text style={styles.errorText}>{authError}</Text>}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dữ liệu</Text>
        <TouchableOpacity style={styles.card}>
          <View style={styles.cardContent}>
            <MaterialIcons name="storage" size={24} color="#3478F6" />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Tổng bộ từ</Text>
              <Text style={styles.cardValue}>{vocabularySets.length} bộ từ</Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.cardDanger]} onPress={handleClearAll}>
          <View style={styles.cardContent}>
            <MaterialIcons name="delete-sweep" size={24} color="#E74C3C" />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>Xóa tất cả dữ liệu</Text>
              <Text style={styles.cardValue}>Xóa tất cả bộ từ</Text>
            </View>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#E74C3C" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Thông tin</Text>
        <View style={styles.card}>
          <Text style={styles.infoLabel}>Phiên bản</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F7F7F7' },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', color: '#141414', marginBottom: 24 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#6d6d6d', marginBottom: 12, textTransform: 'uppercase' },
  accountCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusText: { flex: 1, marginLeft: 14 },
  localNotice: {
    backgroundColor: '#F2F7FF',
    color: '#3478F6',
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 16
  },
  input: {
    marginTop: 12,
    backgroundColor: '#F7F8FB',
    borderWidth: 1,
    borderColor: '#E1E8F1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14
  },
  authButtons: { flexDirection: 'row', marginTop: 14 },
  authButton: {
    flex: 1,
    backgroundColor: '#3478F6',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 8
  },
  authButtonText: { color: '#ffffff', fontWeight: '700' },
  secondaryButton: { backgroundColor: '#E8F0FF', marginRight: 0, marginLeft: 8 },
  secondaryButtonText: { color: '#3478F6', fontWeight: '700' },
  migrateButton: {
    marginTop: 16,
    backgroundColor: '#3478F6',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center'
  },
  migrateButtonText: { color: '#ffffff', fontWeight: '700' },
  logoutButton: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E74C3C',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center'
  },
  logoutText: { color: '#E74C3C', fontWeight: '700' },
  disabledButton: { opacity: 0.55 },
  forgotButton: { marginTop: 12, alignItems: 'center' },
  forgotText: { color: '#3478F6', fontSize: 14, fontWeight: '600' },
  errorText: { marginTop: 12, color: '#A22025', fontSize: 13 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  cardDanger: { backgroundColor: '#FEF5F5' },
  cardContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardText: { marginLeft: 14, flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#141414' },
  cardValue: { fontSize: 13, color: '#7d7d7d', marginTop: 4 },
  infoLabel: { fontSize: 14, color: '#6d6d6d', fontWeight: '600' },
  infoValue: { fontSize: 16, color: '#141414', fontWeight: '700', marginTop: 8 }
});
