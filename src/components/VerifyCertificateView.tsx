import { CheckCircle2, Search, ShieldX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { verifyCertificateApi } from '../lib/api';
import { getPublicCertificateFromFirestore } from '../lib/firestoreStore';
import type { PublicCertificateRecord } from '../types';

interface VerifyCertificateViewProps {
  initialCertificateId?: string;
}

export function VerifyCertificateView({ initialCertificateId = '' }: VerifyCertificateViewProps) {
  const [certId, setCertId] = useState(initialCertificateId);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [record, setRecord] = useState<PublicCertificateRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const performLookup = async (idToCheck: string) => {
    const trimmed = idToCheck.trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    setRecord(null);
    try {
      // Check authoritative Firestore publicCertificates record first, then server registry
      const fromDb = await getPublicCertificateFromFirestore(trimmed);
      if (fromDb) {
        setRecord(fromDb);
        return;
      }
      const fromApi = await verifyCertificateApi(trimmed);
      if (fromApi.found && fromApi.certificate) {
        setRecord(fromApi.certificate);
      } else {
        setError('No matching certificate record was found. Please verify the Certificate ID.');
      }
    } catch {
      setError('Verification lookup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertificateId) {
      setCertId(initialCertificateId);
      void performLookup(initialCertificateId);
    }
  }, [initialCertificateId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(certId);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-14 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-navy-900">
          Certificate Verification
        </h1>
        <p className="text-sm text-slate-600">
          Enter a Certificate ID (for example <span className="font-mono">AGNI-2026-00001</span>)
          or scan its QR code to check the authoritative issued record.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={certId}
          onChange={(e) => setCertId(e.target.value.toUpperCase())}
          placeholder="AGNI-2026-00001"
          className="flex-1 px-4 py-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-navy-900"
        />
        <button
          type="submit"
          disabled={loading || !certId.trim()}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 cursor-pointer disabled:opacity-60"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Verifying...' : 'Verify ID'}
        </button>
      </form>

      {searched && !loading && record && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
            {record.status === 'issued' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <ShieldX className="w-6 h-6 text-rose-700 shrink-0 mt-0.5" />
            )}
            <div>
              <p
                className={`text-sm font-semibold ${
                  record.status === 'issued' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {record.status === 'issued'
                  ? 'Valid & authentic certificate'
                  : 'Certificate revoked by administrator'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {record.certificateId}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Student Name</dt>
              <dd className="font-semibold text-navy-900 mt-0.5">{record.studentName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Register Number</dt>
              <dd className="font-mono font-medium text-navy-900 tabular-nums mt-0.5">
                {record.registerNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Course Completed</dt>
              <dd className="font-medium text-navy-900 mt-0.5">{record.courseName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Assessment Score</dt>
              <dd className="font-mono font-semibold text-navy-900 tabular-nums mt-0.5">
                {record.percentage}%
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Institution</dt>
              <dd className="text-slate-800 mt-0.5">
                {record.college || 'Agni College of Technology'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Date Issued</dt>
              <dd className="text-slate-800 mt-0.5">
                {new Date(record.issuedAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {searched && !loading && error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-sm text-rose-800 flex items-start gap-3">
          <ShieldX className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
