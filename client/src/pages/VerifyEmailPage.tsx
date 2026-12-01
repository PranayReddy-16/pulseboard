import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.api';

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified!');
      })
      .catch(() => {
        setStatus('error');
        setMessage('Verification link is invalid or expired.');
      });
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <h1 className="text-xl font-bold text-slate-100 mb-2">Email Verification</h1>
        <p
          className={`text-sm mb-6 ${
            status === 'success'
              ? 'text-emerald-400'
              : status === 'error'
                ? 'text-rose-400'
                : 'text-slate-400'
          }`}
        >
          {message}
        </p>
        <Link
          to="/dashboard"
          className="inline-block rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};
