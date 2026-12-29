import { CheckCircle2, Mail, Phone, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEPARTMENTS, YEARS } from '../data/catalog';
import { requestOtpApi, verifyOtpApi } from '../lib/api';
import type { StudentProfile, YearLevel } from '../types';

interface AuthViewProps {
  approvedDomains: string[];
  firebaseEmail: string | null;
  firebaseUid: string | null;
  firebaseName: string | null;
  existingProfile: StudentProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onCompleteRegistration: (profile: StudentProfile, mode: 'firebase' | 'otp') => Promise<void>;
  authError: string | null;
  authLoading: boolean;
}

export function AuthView({
  approvedDomains,
  firebaseEmail,
  firebaseUid,
  firebaseName,
  existingProfile,
  onGoogleSignIn,
  onCompleteRegistration,
  authError,
  authLoading,
}: AuthViewProps) {
  const [channel, setChannel] = useState<'email' | 'mobile'>('email');
  const [name, setName] = useState(existingProfile?.name || firebaseName || '');
  const [registerNumber, setRegisterNumber] = useState(existingProfile?.registerNumber || '');
  const [department, setDepartment] = useState(existingProfile?.department || 'ECE');
  const [year, setYear] = useState<YearLevel>(existingProfile?.year || 'II Year');
  const [college, setCollege] = useState(existingProfile?.college || 'Agni College of Technology');
  const [email, setEmail] = useState(existingProfile?.email || firebaseEmail || '');
  const [mobile, setMobile] = useState(existingProfile?.mobile || '+91 ');

  const [emailVerified, setEmailVerified] = useState(Boolean(existingProfile?.emailVerified || firebaseEmail));
  const [mobileVerified, setMobileVerified] = useState(Boolean(existingProfile?.mobileVerified));

  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'email' | 'preview' | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (firebaseEmail && !email) setEmail(firebaseEmail);
    if (firebaseName && !name) setName(firebaseName);
    if (firebaseEmail) setEmailVerified(true);
  }, [firebaseEmail, firebaseName, email, name]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const emailDomain = email.includes('@') ? email.split('@').pop()?.trim().toLowerCase() || '' : '';
  const isDomainApproved = approvedDomains.some((d) => d.toLowerCase() === emailDomain);

  const handleSendOtp = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const destination = channel === 'email' ? email.trim() : mobile.trim();
    if (!destination) {
      setErrorMessage(channel === 'email' ? 'Enter your college email first.' : 'Enter your mobile number first.');
      return;
    }

    setBusy(true);
    try {
      const res = await requestOtpApi(channel, destination);
      setOtpSent(true);
      setOtpInput('');
      setDeliveryMode(res.deliveryMode);
      setPreviewCode(res.previewCode || null);
      setCooldown(res.resendCooldownSeconds);
      setStatusMessage(
        res.deliveryMode === 'email'
          ? `A 6-digit verification code has been sent to ${destination}.`
          : 'A hashed 6-digit OTP has been generated with 5-minute expiry and 5-attempt limit.',
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const destination = channel === 'email' ? email.trim() : mobile.trim();
    if (!/^\d{6}$/.test(otpInput.trim())) {
      setErrorMessage('Enter the 6-digit OTP code.');
      return;
    }

    setBusy(true);
    try {
      await verifyOtpApi(channel, destination, otpInput.trim());
      if (channel === 'email') setEmailVerified(true);
      if (channel === 'mobile') setMobileVerified(true);
      setOtpSent(false);
      setPreviewCode(null);
      setOtpInput('');
      setStatusMessage(`${channel === 'email' ? 'Email' : 'Mobile'} verified successfully.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim() || !registerNumber.trim() || !college.trim() || !email.trim() || !mobile.trim()) {
      setErrorMessage('Complete all required student registration fields.');
      return;
    }
    if (!/^[a-zA-Z0-9_\-/]+$/.test(registerNumber.trim())) {
      setErrorMessage('Register number may contain letters, numbers, hyphens, or slashes only.');
      return;
    }
    if (!emailVerified && !mobileVerified) {
      setErrorMessage('Verify your identity using Email OTP, Mobile OTP, or Google Sign-In before continuing.');
      return;
    }

    setBusy(true);
    try {
      const now = new Date().toISOString();
      const deterministicId =
        firebaseUid ||
        `stu-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 64)}`;

      const profile: StudentProfile = {
        uid: deterministicId,
        name: name.trim(),
        registerNumber: registerNumber.trim().toUpperCase(),
        department,
        year,
        college: college.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        emailVerified,
        mobileVerified,
        domainApproved: isDomainApproved,
        status: existingProfile?.status || (isDomainApproved ? 'approved' : 'pending'),
        createdAt: existingProfile?.createdAt || now,
        updatedAt: now,
      };
      await onCompleteRegistration(profile, firebaseUid ? 'firebase' : 'otp');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save student registration.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <div className="mb-10">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-navy-900 mb-2">
          Student Registration &amp; OTP Verification
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Approved institutional domain emails ({approvedDomains.map((d) => `@${d}`).join(', ')}) are
          automatically approved. Students from other colleges may register and request administrator
          approval.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Registration Details */}
        <form
          onSubmit={handleSubmitProfile}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-navy-900">Institutional Profile</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Used on your official course completion certificate.
              </p>
            </div>
            {!firebaseUid && (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onGoogleSignIn()}
                className="px-4 py-2 text-xs font-semibold text-navy-900 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {authLoading ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}
          </div>

          {firebaseEmail && (
            <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Cloud account connected: {firebaseEmail}</span>
            </div>
          )}

          {authError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
              {authError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arun Kumar"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-navy-900"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Register Number</span>
              <input
                type="text"
                required
                value={registerNumber}
                onChange={(e) => setRegisterNumber(e.target.value)}
                placeholder="e.g. 211624104001"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-navy-900"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Department</span>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-navy-900"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Year of Study</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value as YearLevel)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-navy-900"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">College Name</span>
            <input
              type="text"
              required
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-navy-900"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Institutional Email
              </span>
              <input
                type="email"
                required
                readOnly={Boolean(firebaseEmail)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailVerified(false);
                }}
                placeholder="student@act.edu.in"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg read-only:bg-slate-50 focus:border-navy-900"
              />
              {emailDomain && (
                <p
                  className={`text-xs mt-1.5 ${
                    isDomainApproved ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {isDomainApproved
                    ? `Eligible domain (@${emailDomain}) — automatic approval`
                    : `Non-listed domain (@${emailDomain}) — requires admin approval`}
                </p>
              )}
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Mobile Number</span>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  setMobileVerified(false);
                }}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-navy-900"
              />
            </label>
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
            <div className="text-xs text-slate-500">
              Email: {emailVerified ? 'Verified' : 'Unverified'} · Mobile:{' '}
              {mobileVerified ? 'Verified' : 'Unverified'}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Complete registration & continue'}
            </button>
          </div>
        </form>

        {/* Right: OTP Verification Panel */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-navy-900 mb-1">OTP Verification</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Both Email OTP and Mobile OTP link to the same registered student account using
              hashed, expiring one-time codes.
            </p>
          </div>

          {/* Interactive Segmented Control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setOtpSent(false);
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                channel === 'email'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('mobile');
                setOtpSent(false);
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                channel === 'mobile'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              Mobile OTP
            </button>
          </div>

          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            Target destination:{' '}
            <span className="font-mono text-navy-900 font-medium break-all">
              {channel === 'email' ? email || 'Enter email on left' : mobile || 'Enter mobile on left'}
            </span>
          </div>

          {(channel === 'email' ? emailVerified : mobileVerified) ? (
            <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{channel === 'email' ? 'Email address' : 'Mobile number'} verified</span>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={busy || cooldown > 0}
                onClick={() => void handleSendOtp()}
                className="w-full py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                {cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : otpSent
                    ? `Resend ${channel === 'email' ? 'Email' : 'Mobile'} OTP`
                    : `Send ${channel === 'email' ? 'Email' : 'Mobile'} OTP`}
              </button>

              {statusMessage && (
                <p className="text-xs text-slate-600 leading-relaxed">{statusMessage}</p>
              )}

              {previewCode && deliveryMode === 'preview' && (
                <div className="bg-gold-50 border border-gold-200 rounded-lg p-3.5 text-xs text-gold-700">
                  <p className="font-semibold mb-1">Preview OTP (no email/SMS API key set)</p>
                  <p className="font-mono text-xl font-semibold tracking-[0.25em] text-navy-900 tabular-nums">
                    {previewCode}
                  </p>
                </div>
              )}

              {otpSent && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <label className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      Enter 6-digit OTP
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.3em] tabular-nums border border-slate-300 rounded-lg focus:border-navy-900"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy || otpInput.length !== 6}
                    onClick={() => void handleVerifyOtp()}
                    className="w-full py-2.5 text-sm font-semibold text-navy-900 border border-navy-900 rounded-lg hover:bg-navy-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Verify OTP code
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p>Security controls active:</p>
            <p>· HMAC-SHA256 hashed OTP storage (never plaintext)</p>
            <p>· 5-minute expiration &amp; 5 maximum verification attempts</p>
            <p>· 30-second cooldown between resend requests</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
