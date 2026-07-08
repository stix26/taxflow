import { useEffect, useState, useCallback } from 'react';
import { Shield, ShieldOff, Smartphone, KeyRound } from 'lucide-react';

export default function Security() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [setupData, setSetupData] = useState<{ secret: string; qrCode: string } | null>(null);
  const [verifyToken, setVerifyToken] = useState('');
  const [disableToken, setDisableToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const { twofaApi: api } = await import('../utils/api');
      const res = await api.status();
      setEnabled(res.enabled);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const handleSetup = async () => {
    setError(''); setMessage('');
    try {
      const { twofaApi: api } = await import('../utils/api');
      const res = await api.setup();
      setSetupData(res);
    } catch (err: any) { setError(err.message); }
  };

  const handleVerify = async () => {
    setError(''); setMessage('');
    if (!verifyToken.trim()) { setError('Enter the 6-digit code'); return; }
    try {
      const { twofaApi: api } = await import('../utils/api');
      const res = await api.verify(verifyToken.trim());
      setMessage(res.message); setEnabled(true); setSetupData(null); setVerifyToken('');
    } catch (err: any) { setError(err.message); }
  };

  const handleDisable = async () => {
    setError(''); setMessage('');
    if (!disableToken.trim()) { setError('Enter your 2FA code to disable'); return; }
    try {
      const { twofaApi: api } = await import('../utils/api');
      const res = await api.disable(disableToken.trim());
      setMessage(res.message); setEnabled(false); setDisableToken('');
    } catch (err: any) { setError(err.message); }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading security settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Security Settings</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Manage two-factor authentication for your account</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {message && <div className="alert-success animate-fade-in flex items-center gap-2"><span>✅</span> {message}</div>}
      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-purple-600" />
            </div>
            Two-Factor Authentication (2FA)
          </h3>
        </div>
        <div className="p-6">
          {enabled ? (
            <div className="space-y-5 stagger-children">
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-400 flex items-center justify-center shrink-0 shadow-sm">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-green-800">2FA is enabled</p>
                  <p className="text-sm text-green-600 mt-0.5">Your account is protected with time-based one-time passwords.</p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-5">
                <label className="label flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" /> Enter 2FA code to disable
                </label>
                <div className="flex gap-3 items-center mt-1">
                  <input
                    type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    className="input max-w-[160px] text-center font-mono tracking-widest"
                    placeholder="000000"
                    value={disableToken}
                    onChange={e => setDisableToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button onClick={handleDisable} className="btn-danger btn-sm">
                    <ShieldOff className="w-4 h-4" /> Disable 2FA
                  </button>
                </div>
              </div>
            </div>
          ) : setupData ? (
            <div className="space-y-5 stagger-children">
              <p className="text-sm text-gray-600">
                Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.),
                then enter the 6-digit code below to verify.
              </p>
              <div className="flex justify-center">
                <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                  <img src={setupData.qrCode} alt="2FA QR Code" className="w-48 h-48" />
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 text-center border border-gray-200">
                <p className="text-xs text-gray-500 mb-1">Manual setup key:</p>
                <code className="text-sm font-mono bg-white px-4 py-2 rounded-lg border select-all inline-block">
                  {setupData.secret}
                </code>
              </div>
              <div className="border-t border-gray-100 pt-5">
                <label className="label">Verification code</label>
                <div className="flex flex-wrap gap-3 items-center mt-1">
                  <input
                    type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    className="input max-w-[160px] text-center font-mono tracking-widest"
                    placeholder="000000"
                    value={verifyToken}
                    onChange={e => setVerifyToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <button onClick={handleVerify} className="btn-primary btn-sm">
                    <Smartphone className="w-4 h-4" /> Verify & Enable
                  </button>
                  <button onClick={() => setSetupData(null)} className="btn-secondary btn-sm">Cancel</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5 stagger-children">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center shrink-0 shadow-sm">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-blue-800">Extra layer of security</p>
                  <p className="text-sm text-blue-600 mt-0.5">
                    Two-factor authentication adds an extra layer of security. You'll need your password and a code from your authenticator app.
                  </p>
                </div>
              </div>
              <button onClick={handleSetup} className="btn-primary btn-sm">
                <Shield className="w-4 h-4" /> Set Up 2FA
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
