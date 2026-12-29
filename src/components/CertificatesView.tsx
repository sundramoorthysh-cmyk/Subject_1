import { Download, Mail, Printer, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { CERTIFICATE_CREST_IMAGE } from '../data/catalog';
import { downloadCertificatePdfApi, sendCertificateEmailApi } from '../lib/api';
import type { CertificateRecord, EmailLogRecord, StudentProfile } from '../types';

interface CertificatesViewProps {
  student: StudentProfile | null;
  certificates: CertificateRecord[];
  onEmailDispatched: (
    certificateId: string,
    status: CertificateRecord['emailStatus'],
    log: EmailLogRecord,
  ) => void;
  onVerifyCertificate: (certificateId: string) => void;
  onRequireLogin: () => void;
}

export function CertificatesView({
  student,
  certificates,
  onEmailDispatched,
  onVerifyCertificate,
  onRequireLogin,
}: CertificatesViewProps) {
  const [selectedId, setSelectedId] = useState<string>(certificates[0]?.certificateId || '');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busyPdf, setBusyPdf] = useState(false);
  const [busyEmail, setBusyEmail] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected =
    certificates.find((c) => c.certificateId === selectedId) || certificates[0] || null;

  useEffect(() => {
    if (!selected) {
      setQrDataUrl('');
      return;
    }
    const verifyUrl = `${window.location.origin}/?verify=${encodeURIComponent(selected.certificateId)}`;
    void QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#0F2942', light: '#FFFFFF' },
    }).then(setQrDataUrl);
  }, [selected?.certificateId]);

  const handleDownloadPdf = async () => {
    if (!selected) return;
    setFeedback(null);
    setBusyPdf(true);
    try {
      await downloadCertificatePdfApi(selected);
      setFeedback(`Downloaded ${selected.certificateId}.pdf with embedded QR verification code.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setBusyPdf(false);
    }
  };

  const handleSendEmail = async () => {
    if (!selected || !student) return;
    setFeedback(null);
    setBusyEmail(true);
    try {
      const res = await sendCertificateEmailApi(selected, student.email);
      onEmailDispatched(selected.certificateId, res.status, res.log);
      setFeedback(
        res.status === 'sent'
          ? `PDF certificate emailed to ${student.email}.`
          : `Email delivery logged as "${res.status.replace(/_/g, ' ')}". Set RESEND_API_KEY in server secrets to deliver real email attachments.`,
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to send email.');
    } finally {
      setBusyEmail(false);
    }
  };

  if (!student) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="font-serif-display text-3xl font-semibold text-navy-900">
          Your Course Certificates
        </h1>
        <p className="text-sm text-slate-600">
          Sign in with your verified student account to download issued PDF certificates.
        </p>
        <button
          type="button"
          onClick={onRequireLogin}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer"
        >
          Student login
        </button>
      </div>
    );
  }

  if (certificates.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="font-serif-display text-3xl font-semibold text-navy-900">
          No certificates issued yet
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Complete all mandatory video lectures in a course and score 50% or higher on the online
          MCQ examination to automatically generate your PDF certificate.
        </p>
      </div>
    );
  }

  const formattedDate = selected
    ? new Date(selected.issuedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-navy-900 mb-1">
            Certificate Download
          </h1>
          <p className="text-sm text-slate-600">
            Select an issued credential to preview, download as PDF, or email to {student.email}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {certificates.map((c) => (
            <button
              key={c.certificateId}
              type="button"
              onClick={() => setSelectedId(c.certificateId)}
              className={`px-3.5 py-2 text-xs font-mono font-semibold rounded-lg border cursor-pointer ${
                c.certificateId === selected?.certificateId
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {c.certificateId}
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <>
          {/* Actions Bar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-600">
              Status:{' '}
              <span className={selected.status === 'issued' ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                {selected.status === 'issued' ? 'Issued' : 'Revoked'}
              </span>{' '}
              · Email delivery:{' '}
              <span className="font-medium text-navy-900">
                {selected.emailStatus.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyPdf}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                {busyPdf ? 'Generating PDF...' : 'Download PDF'}
              </button>
              <button
                type="button"
                disabled={busyEmail}
                onClick={() => void handleSendEmail()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" />
                {busyEmail ? 'Sending...' : 'Send / Resend email'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => onVerifyCertificate(selected.certificateId)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Verify record
              </button>
            </div>
          </div>

          {feedback && (
            <p className="no-print text-xs text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-4 py-2.5">
              {feedback}
            </p>
          )}

          {/* Institutional Certificate Template */}
          <div className="print-certificate bg-[#FEFCF8] border-2 border-navy-900 rounded-xl p-4 sm:p-6">
            <div className="border border-gold-600/80 rounded-lg px-6 py-10 sm:px-14 sm:py-14 text-center space-y-6">
              <div className="flex flex-col items-center gap-3">
                <img
                  src={CERTIFICATE_CREST_IMAGE}
                  alt="AGNI Academy Seal"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain rounded-full mix-blend-multiply"
                />
                <p className="text-xs font-semibold tracking-[0.22em] text-gold-700">
                  AGNI ACADEMY OF ENGINEERING
                </p>
              </div>

              <h2 className="font-serif-display text-2xl sm:text-4xl font-semibold text-navy-900 tracking-tight">
                CERTIFICATE OF COURSE COMPLETION
              </h2>

              <div className="w-40 h-px bg-gold-500 mx-auto" />

              <p className="font-serif-display italic text-base text-slate-600">
                This is to certify that
              </p>

              <div>
                <p className="font-serif-display text-3xl sm:text-4xl font-semibold text-navy-900">
                  {selected.studentName}
                </p>
                <p className="text-xs text-slate-600 mt-1.5 font-mono tabular-nums">
                  Register Number: {selected.registerNumber} · {selected.college || 'Agni College of Technology'}
                </p>
              </div>

              <p className="text-sm sm:text-base text-slate-700 max-w-2xl mx-auto leading-relaxed">
                has successfully completed all mandatory course video lectures and passed the
                prescribed online assessment for{' '}
                <strong className="text-navy-900 font-semibold">{selected.courseName}</strong> with{' '}
                <strong className="text-navy-900 font-mono tabular-nums font-semibold">
                  {selected.percentage}%
                </strong>
                .
              </p>

              <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end text-left">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500">Certificate ID</p>
                  <p className="font-mono text-sm font-semibold text-navy-900 tabular-nums">
                    {selected.certificateId}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 pt-2">Completion Date</p>
                  <p className="text-xs text-slate-800">{formattedDate}</p>
                </div>

                <div className="flex flex-col items-center">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt={`QR verification code for ${selected.certificateId}`}
                      className="w-24 h-24 border border-slate-200 p-1 bg-white rounded"
                    />
                  )}
                  <span className="text-[11px] text-slate-500 mt-1.5">Scan to verify record</span>
                </div>

                <div className="sm:text-right">
                  <div className="border-t border-navy-900 pt-2 inline-block min-w-[200px]">
                    <p className="font-serif-display text-sm font-semibold text-navy-900">
                      {selected.signatoryName || 'Dr. S. Sundramoorthy'}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {selected.signatoryDesignation || 'Authorized Signatory, AGNI Academy'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
