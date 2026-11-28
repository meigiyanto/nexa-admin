import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const messages = {
    id: {
        'Secure workspace access':'Akses ruang kerja yang aman',
        'Checking your session...':'Memeriksa sesi Anda...',
        'Unable to verify your session':'Tidak dapat memverifikasi sesi Anda',
        'Try again':'Coba lagi',
        'Verify your identity':'Verifikasi identitas Anda',
        'Enter your authenticator or recovery code.':'Masukkan kode autentikator atau pemulihan.',
        'Welcome back':'Selamat datang kembali',
        'Sign in to your workspace.':'Masuk ke ruang kerja Anda.',
        'Email address':'Alamat email',
        'Password':'Kata sandi',
        'Authentication code':'Kode autentikasi',
        'Please wait...':'Mohon tunggu...',
        'Verify and sign in':'Verifikasi dan masuk',
        'Sign in':'Masuk',
        'Back to sign in':'Kembali ke halaman masuk',
        'Forgot password?':'Lupa kata sandi?',
        'Unable to verify your session. Please try again.':'Tidak dapat memverifikasi sesi Anda. Silakan coba lagi.',
        'Login failed.':'Login gagal.',
        'Verification failed.':'Verifikasi gagal.',
        'We will email you a secure reset link.':'Kami akan mengirimkan tautan pengaturan ulang yang aman ke email Anda.',
        'Send reset link':'Kirim tautan pengaturan ulang',
        'Sending...':'Mengirim...',
        'Unable to send the reset link. Please try again.':'Tidak dapat mengirim tautan pengaturan ulang. Silakan coba lagi.',
        'Set a new password':'Buat kata sandi baru',
        'Choose a strong password for your account.':'Pilih kata sandi yang kuat untuk akun Anda.',
        'New password':'Kata sandi baru',
        'Confirm new password':'Konfirmasi kata sandi baru',
        'Reset password':'Atur ulang kata sandi',
        'Resetting...':'Mengatur ulang...',
        'Return to sign in':'Kembali masuk',
        'Unable to reset your password. Please request a new link.':'Tidak dapat mengatur ulang kata sandi. Silakan minta tautan baru.',
        'Roles & Permissions':'Peran & Izin',
        'Manage roles and their access permissions.':'Kelola peran dan izin aksesnya.',
        'New Role':'Peran Baru',
        'Edit Role':'Edit Peran',
        'Create Role':'Buat Peran',
        'Role name':'Nama peran',
        'Permissions':'Izin',
        'Cancel':'Batal',
        'Saving...':'Menyimpan...',
        'Save Role':'Simpan Peran',
        'Loading roles...':'Memuat peran...',
        'Edit role':'Edit peran',
        'Delete role':'Hapus peran',
        'Unable to load roles.':'Tidak dapat memuat peran.',
        'Unable to save role.':'Tidak dapat menyimpan peran.',
        'Unable to delete role.':'Tidak dapat menghapus peran.',
        'Analytics':'Analitik',
        'Explore user registrations and account activity.':'Lihat pendaftaran pengguna dan aktivitas akun.',
        'From':'Dari',
        'To':'Sampai',
        'Apply':'Terapkan',
        'Export CSV':'Ekspor CSV',
        'Exporting...':'Mengekspor...',
        'Registered users':'Pengguna terdaftar',
        'Active accounts':'Akun aktif',
        'Inactive accounts':'Akun nonaktif',
        'Selected date range':'Rentang tanggal yang dipilih',
        'Registration trend':'Tren pendaftaran',
        'New user accounts registered each day':'Akun pengguna baru yang didaftarkan setiap hari',
        'Loading report...':'Memuat laporan...',
        'New users':'Pengguna baru',
        'No new users registered in this period. The chart shows zero registrations for each day.':'Tidak ada pengguna baru yang terdaftar pada periode ini. Grafik menunjukkan nol pendaftaran setiap hari.',
        'No registration data is available for this period.':'Tidak ada data pendaftaran untuk periode ini.',
        'Unable to load analytics report.':'Tidak dapat memuat laporan analitik.',
        'Unable to export analytics report.':'Tidak dapat mengekspor laporan analitik.',
        'Notifications':'Notifikasi',
        'unread':'belum dibaca',
        'Mark all as read':'Tandai semua telah dibaca',
        'Clear all notifications':'Hapus semua notifikasi',
        'Close':'Tutup',
        'Loading notifications...':'Memuat notifikasi...',
        "You're all caught up":'Semua notifikasi sudah dibaca',
        'New activity will appear here.':'Aktivitas baru akan muncul di sini.',
        'Notification':'Notifikasi',
        'View details':'Lihat detail',
        'Delete notification':'Hapus notifikasi',
        'By':'Oleh', 'Showing the latest':'Menampilkan', 'notifications':'notifikasi',
        'Unable to load notifications.':'Tidak dapat memuat notifikasi.',
        'Unable to update notification.':'Tidak dapat memperbarui notifikasi.',
        'Unable to update notifications.':'Tidak dapat memperbarui notifikasi.',
        'Unable to delete notification.':'Tidak dapat menghapus notifikasi.',
        'Unable to clear notifications.':'Tidak dapat menghapus semua notifikasi.',
        'User activity':'Aktivitas pengguna',
        'Access changes':'Perubahan akses',
        'System updates':'Pembaruan sistem',
        'New accounts, account status changes, and user removals.':'Akun baru, perubahan status akun, dan penghapusan pengguna.',
        'Role assignments and permission updates.':'Penetapan peran dan pembaruan izin.',
        'Important platform and workspace announcements.':'Pengumuman penting platform dan ruang kerja.',
        'Choose which workspace events appear in your notification inbox and real-time alerts.':'Pilih aktivitas ruang kerja yang ditampilkan di kotak masuk dan notifikasi langsung.',
        'Loading preferences...':'Memuat preferensi...',
        'Save preferences':'Simpan preferensi',
        'Preferences saved.':'Preferensi berhasil disimpan.',
        'Unable to load notification preferences.':'Tidak dapat memuat preferensi notifikasi.',
        'Unable to save notification preferences.':'Tidak dapat menyimpan preferensi notifikasi.',
        'You can view these preferences, but you do not have permission to change them.':'Anda dapat melihat preferensi ini, tetapi tidak memiliki izin untuk mengubahnya.',
        'Active sessions':'Sesi aktif',
        'Review and revoke browsers signed in to your account.':'Tinjau dan cabut akses browser yang masuk ke akun Anda.',
        'Current password':'Kata sandi saat ini',
        'End all other sessions':'Akhiri semua sesi lain',
        'Profile settings':'Pengaturan profil',
        'Name':'Nama',
        'Save profile':'Simpan profil',
        'Loading...':'Memuat...',
        'Dashboard':'Dasbor',
        'Overview':'Ringkasan',
        'Users':'Pengguna',
        'Settings':'Pengaturan',
        'Workspace':'Ruang kerja',
        'Appearance':'Tampilan',
        'Language & Localization':'Bahasa & Lokalisasi',
        'Interface language':'Bahasa antarmuka',
        'Time zone':'Zona waktu',
        'Date format':'Format tanggal',
        'Save settings':'Simpan pengaturan',
        'Date & time preview':'Pratinjau tanggal & waktu',
        'Unable to load localization settings.':'Tidak dapat memuat pengaturan lokalisasi.',
        'Unable to save localization settings.':'Tidak dapat menyimpan pengaturan lokalisasi.',
        'Language and regional settings saved.':'Pengaturan bahasa dan wilayah berhasil disimpan.',
        'Personal information':'Informasi pribadi', 'Manage the name, email address, and profile photo on your account.':'Kelola nama, alamat email, dan foto profil akun Anda.', 'Change photo':'Ganti foto', 'Remove':'Hapus', 'JPG, PNG, or WebP. Maximum file size: 2 MB.':'JPG, PNG, atau WebP. Ukuran file maksimum: 2 MB.', 'Full name':'Nama lengkap', 'Profile updated successfully.':'Profil berhasil diperbarui.', 'Unable to update profile.':'Tidak dapat memperbarui profil.', 'Save changes':'Simpan perubahan', 'Verify your email address':'Verifikasi alamat email', 'Verify your email address to access dashboard features and account security settings.':'Verifikasi alamat email untuk mengakses fitur dasbor dan pengaturan keamanan akun.', 'Resend verification':'Kirim ulang verifikasi', 'A verification link has been sent.':'Tautan verifikasi telah dikirim.', 'Unable to send the verification email.':'Tidak dapat mengirim email verifikasi.', 'Change password':'Ubah kata sandi', 'Confirm your current password before choosing a new one.':'Konfirmasi kata sandi saat ini sebelum memilih kata sandi baru.', 'Password changed successfully.':'Kata sandi berhasil diubah.', 'Unable to change password.':'Tidak dapat mengubah kata sandi.', 'Use at least 8 characters. Your current password is required to authorize this change.':'Gunakan minimal 8 karakter. Kata sandi saat ini diperlukan untuk mengotorisasi perubahan ini.', 'Update password':'Perbarui kata sandi', 'Unable to load sessions.':'Tidak dapat memuat sesi.', 'Setup key copied!':'Kunci pengaturan disalin!', 'Copy failed. Select the setup key and copy it manually.':'Gagal menyalin. Pilih kunci pengaturan dan salin secara manual.', 'Recovery codes copied!':'Kode pemulihan disalin!', 'Copy failed. Select the recovery codes and copy them manually.':'Gagal menyalin. Pilih kode pemulihan dan salin secara manual.', 'Unable to start setup.':'Tidak dapat memulai pengaturan.', 'Invalid code.':'Kode tidak valid.', 'Recovery codes regenerated successfully.':'Kode pemulihan berhasil dibuat ulang.', 'Unable to regenerate recovery codes.':'Tidak dapat membuat ulang kode pemulihan.', 'Unable to disable 2FA.':'Tidak dapat menonaktifkan 2FA.', 'Enter your current password first.':'Masukkan kata sandi saat ini terlebih dahulu.', 'Session revoked.':'Sesi berhasil dicabut.', 'Unable to revoke session.':'Tidak dapat mencabut sesi.', 'Unable to revoke sessions.':'Tidak dapat mencabut sesi.', 'This device':'Perangkat ini', 'Unknown IP':'IP tidak diketahui', 'Revoke':'Cabut akses', 'No active sessions found.':'Tidak ada sesi aktif.', 'Two-factor authentication':'Autentikasi dua faktor', 'Use a TOTP authenticator app as an additional sign-in step.':'Gunakan aplikasi autentikator TOTP sebagai langkah tambahan saat masuk.', 'Two-factor authentication is enabled.':'Autentikasi dua faktor aktif.', 'Two-factor authentication is disabled.':'Autentikasi dua faktor nonaktif.', 'Set up authenticator':'Siapkan autentikator', 'Add this key manually in your authenticator app for':'Tambahkan kunci ini secara manual di aplikasi autentikator untuk', 'This setup expires in':'Pengaturan ini kedaluwarsa dalam', 'minutes':'menit', 'Copied!':'Disalin!', 'Copy setup key':'Salin kunci pengaturan', 'Six-digit authenticator code':'Kode autentikator enam digit', 'Verify and enable':'Verifikasi dan aktifkan', 'Disable 2FA':'Nonaktifkan 2FA', 'Generating...':'Membuat...', 'Regenerate recovery codes':'Buat ulang kode pemulihan', 'Enter your current password and a valid six-digit authenticator code to regenerate recovery codes.':'Masukkan kata sandi saat ini dan kode autentikator enam digit yang valid untuk membuat ulang kode pemulihan.', 'Save these recovery codes. They are shown only once.':'Simpan kode pemulihan ini. Kode hanya ditampilkan satu kali.', 'Copy recovery codes':'Salin kode pemulihan', 'Unable to load user access.':'Tidak dapat memuat akses pengguna.', 'Unable to update user access.':'Tidak dapat memperbarui akses pengguna.', 'Loading access settings...':'Memuat pengaturan akses...', 'A user can have multiple roles. Their permissions are combined.':'Pengguna dapat memiliki beberapa peran. Izin dari semua peran akan digabungkan.', 'Direct permissions':'Izin langsung', 'These permissions are added directly to this user, independently of their roles.':'Izin ini ditambahkan langsung ke pengguna, terpisah dari peran yang dimilikinya.', 'Restricted':'Dibatasi', 'Save access':'Simpan akses', 'Leave blank to keep current':'Kosongkan untuk mempertahankan yang sekarang', 'Active':'Aktif', 'Inactive':'Nonaktif', 'Save user':'Simpan pengguna', 'Team members':'Anggota tim', 'Manage access and roles across your workspace.':'Kelola akses dan peran di ruang kerja Anda.', 'Search name or email...':'Cari nama atau email...', 'Latest members in your workspace':'Anggota terbaru di ruang kerja Anda', 'View all users':'Lihat semua pengguna', 'User created.':'Pengguna berhasil dibuat.', 'User updated.':'Pengguna berhasil diperbarui.', 'Are you sure you want to delete this user?':'Apakah Anda yakin ingin menghapus pengguna ini?', 'User deleted.':'Pengguna berhasil dihapus.', 'Unable to load dashboard.':'Tidak dapat memuat dasbor.', 'Unable to load users.':'Tidak dapat memuat pengguna.', 'Unable to sign out. Please try again.':'Tidak dapat keluar. Silakan coba lagi.', 'Your account does not have permission to view any dashboard section.':'Akun Anda tidak memiliki izin untuk melihat bagian dasbor mana pun.', 'This section will be implemented in the next phase.':'Bagian ini akan diterapkan pada tahap berikutnya.'
    }
};
const I18nContext = createContext({ locale: 'en', setLocale: () => {}, t: value => value });

export function I18nProvider({ children }) {
    const [locale, setLocaleState] = useState(() => {
        try { return localStorage.getItem('nexa-locale') === 'id' ? 'id' : 'en'; }
        catch { return 'en'; }
    });
    const setLocale = value => {
        const next = value === 'id' ? 'id' : 'en';
        setLocaleState(next);
        try { localStorage.setItem('nexa-locale', next); } catch {}
        document.documentElement.lang = next;
    };
    useEffect(() => {
        let active = true;
        axios.get('/api/settings').then(({ data }) => {
            if (active && data.localization_preferences?.locale) setLocale(data.localization_preferences.locale);
        }).catch(() => {});
        return () => { active = false; };
    }, []);
    const value = useMemo(() => ({
        locale, setLocale,
        t: key => {
            if (locale === 'id' && !messages.id[key] && import.meta.env.DEV) console.warn(`Missing Indonesian translation: ${key}`);
            return locale === 'id' ? (messages.id[key] || key) : key;
        }
    }), [locale]);
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
    return useContext(I18nContext);
}
