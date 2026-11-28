import React, { useEffect, useRef, useState } from 'react';
import { Camera, KeyRound, LoaderCircle, MailCheck, Save, Trash2, UserRound } from 'lucide-react';
import axios from 'axios';
import SecuritySettings from './SecuritySettings';
import Alert from '../components/Alert';
import DashboardLayout from '../layouts/DashboardLayout';
import { useTranslation } from '../i18n';

export default function ProfileSettings({ user, onUpdated }) {
    const { t } = useTranslation();
    const [name, setName] = useState(user.name || '');
    const [email, setEmail] = useState(user.email || '');
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState(user.profile_photo_url || null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordMessage, setPasswordMessage] = useState('');
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [verificationSending, setVerificationSending] = useState(false);
    const [verificationMessage, setVerificationMessage] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        setName(user.name || '');
        setEmail(user.email || '');
        setPreview(user.profile_photo_url || null);
        setPhoto(null);
        setRemovePhoto(false);
    }, [user.id, user.name, user.email, user.profile_photo_url]);

    useEffect(() => {
        if (!photo) return undefined;
        const objectUrl = URL.createObjectURL(photo);
        setPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [photo]);

    const choosePhoto = event => {
        const file = event.target.files?.[0];
        if (!file) return;
        setPhoto(file);
        setRemovePhoto(false);
        setErrors(current => ({...current, photo: undefined}));
    };

    const submit = async event => {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        setMessage('');
        const payload = new FormData();
        payload.append('name', name);
        payload.append('email', email);
        if (photo) payload.append('photo', photo);
        if (removePhoto) payload.append('remove_photo', '1');
        try {
            const { data } = await axios.post('/api/profile', payload);
            onUpdated?.(data.user);
            setPhoto(null); setRemovePhoto(false); setPreview(data.user.profile_photo_url || null);
            setMessage(data.message || t('Profile updated successfully.'));
        } catch (error) {
            if (error.response?.status === 422) setErrors(error.response.data.errors || {});
            setMessage(error.response?.data?.message || t('Unable to update profile.'));
        } finally { setSaving(false); }
    };

    const resendVerification = async () => {
        setVerificationSending(true);
        setVerificationMessage('');
        try {
            const { data } = await axios.post('/api/email/verification-notification');
            setVerificationMessage(data.message || t('A verification link has been sent.'));
        } catch (error) {
            setVerificationMessage(error.response?.data?.message || t('Unable to send the verification email.'));
        } finally {
            setVerificationSending(false);
        }
    };

    const submitPassword = async event => {
        event.preventDefault();
        setPasswordSaving(true); setPasswordErrors({}); setPasswordMessage('');
        try {
            const { data } = await axios.put('/api/profile/password', {
                current_password: currentPassword, password, password_confirmation: passwordConfirmation,
            });
            setCurrentPassword(''); setPassword(''); setPasswordConfirmation('');
            setPasswordMessage(data.message || t('Password changed successfully.'));
        } catch (error) {
            if (error.response?.status === 422) setPasswordErrors(error.response.data.errors || {});
            setPasswordMessage(error.response?.data?.message || t('Unable to change password.'));
        } finally { setPasswordSaving(false); }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <section className="rounded-md border bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-6"><h2 className="text-xl font-bold">{t('Personal information')}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('Manage the name, email address, and profile photo on your account.')}</p></div>
                    <form onSubmit={submit} className="space-y-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                                {preview ? <img src={preview} alt="Profile preview" className="h-full w-full object-cover"/> : <UserRound size={34}/>}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <input ref={inputRef    } type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto} className="hidden"/>
                                <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium dark:border-slate-700"><Camera size={16}/> {t('Change photo')}</button>
                                {preview && <button type="button" onClick={() => { setPhoto(null); setPreview(null); setRemovePhoto(true); if (inputRef.current) inputRef.current.value = ''; }} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm text-rose-600 dark:border-slate-700"><Trash2 size={16}/> {t('Remove')}</button>}
                                <p className="w-full text-xs text-slate-400">{t('JPG, PNG, or WebP. Maximum file size: 2 MB.')}</p>
                                {errors.photo && <p className="w-full text-xs text-rose-600">{errors.photo[0]}</p>}
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-medium">{t('Full name')}
                                <input value={name} onChange={event => setName(event.target.value)} required maxLength={120} autoComplete="name" className="mt-1.5 w-full"/>
                                {errors.name && <span className="mt-1 block text-xs text-rose-600">{errors.name[0]}</span>}
                            </label>
                            <label className="text-sm font-medium">{t('Email address')}
                                <input type="email" value={email} onChange={event => setEmail(event.target.value)} required maxLength={255} autoComplete="email" className="mt-1.5 w-full"/>
                                {errors.email && <span className="mt-1 block text-xs text-rose-600">{errors.email[0]}</span>}
                            </label>
                        </div>
                        {message && <Alert type={Object.keys(errors).length ? 'error' : 'success'} onClose={() => setMessage('')}>{message}</Alert>}
                        <div className="flex justify-end border-t pt-4 dark:border-slate-700">
                            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin"/> : <Save size={16}/>} {t('Save changes')}</button>
                        </div>
                    </form>
                </section>
                {!user.email_verified_at && <section className="rounded-md border border-amber-300 bg-amber-50 p-6 shadow-sm dark:border-amber-800 dark:bg-amber-950/30">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div><h2 className="font-semibold text-amber-900 dark:text-amber-200">{t('Verify your email address')}</h2><p className="mt-1 text-sm text-amber-800 dark:text-amber-300">{t('Verify your email address to access dashboard features and account security settings.')}</p></div>
                        <button type="button" onClick={resendVerification} disabled={verificationSending} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60">{verificationSending ? <LoaderCircle size={16} className="animate-spin"/> : <MailCheck size={16}/>} {t('Resend verification')}</button>
                    </div>
                    {verificationMessage && <p className="mt-3 text-sm text-amber-800 dark:text-amber-300">{verificationMessage}</p>}
                </section>}
                <section className="rounded-md border bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-6 flex items-start gap-3">
                        <span className="rounded-md bg-indigo-50 p-3 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><KeyRound size={20}/></span>
                        <div><h2 className="text-xl font-bold">{t('Change password')}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('Confirm your current password before choosing a new one.')}</p></div>
                    </div>
                    <form onSubmit={submitPassword} className="space-y-4">
                        <label className="block text-sm font-medium">{t('Current password')}
                            <input type="password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required autoComplete="current-password" className="form-input mt-1.5 w-full"/>
                            {passwordErrors.current_password && <span className="mt-1 block text-xs text-rose-600">{passwordErrors.current_password[0]}</span>}
                        </label>
                        
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block text-sm font-medium">{t('New password')}
                                <input type="password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" className="mt-1.5 w-full"/>
                                {passwordErrors.password && <span className="mt-1 block text-xs text-rose-600">{passwordErrors.password[0]}</span>}
                            </label>
                            <label className="block text-sm font-medium">{t('Confirm new password')}
                                <input type="password" value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} required minLength={8} autoComplete="new-password" className="mt-1.5 w-full"/>
                            </label>
                        </div>
                        
                        <p className="text-xs text-slate-400">{t('Use at least 8 characters. Your current password is required to authorize this change.')}</p>
                        {passwordMessage && <Alert type={Object.keys(passwordErrors).length ? 'error' : 'success'} onClose={() => setPasswordMessage('')}>{passwordMessage}</Alert>}
                        <div className="flex justify-end border-t pt-4 dark:border-slate-700">
                            <button type="submit" disabled={passwordSaving} className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{passwordSaving ? <LoaderCircle size={16} className="animate-spin"/> : <KeyRound size={16}/>} {t('Update password')}</button>
                        </div>
                    </form>
                </section>
                <SecuritySettings user={user}/>
            </div>
        </DashboardLayout>
    );
}
