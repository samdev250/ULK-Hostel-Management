import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { loginSchema, registerSchema } from '../../validators/auth.js';

export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const [submitError, setSubmitError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  async function onSubmit(values) {
    setSubmitting(true);
    setSubmitError(null);
    setInfoMessage(null);
    try {
      if (isRegister) {
        const data = await signUp(values);
        if (!data.session) {
          setInfoMessage('Account created. Please confirm your email before signing in.');
          return;
        }
      } else {
        const result = await signIn(values);
        navigate(result.user?.role === 'admin' ? '/admin' : '/student', { replace: true });
        return;
      }
      navigate('/login');
    } catch (error) {
      setSubmitError(error.message ?? 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{isRegister ? 'Create your account' : 'Sign in'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isRegister ? 'ULK-KIGALI student accommodation portal' : 'Access your student or administrator portal'}
        </p>
      </div>

      {submitError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{submitError}</p>}
      {infoMessage && <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">{infoMessage}</p>}

      {isRegister && (
        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">Full name</label>
          <input id="fullName" type="text" autoComplete="name" {...register('fullName')}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-ulk-600 focus:outline-none" />
          {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email address</label>
        <input id="email" type="email" autoComplete="email" {...register('email')}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-ulk-600 focus:outline-none" />
        {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label>
        <div className="relative mt-1">
          <input id="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} {...register('password')}
            className="w-full rounded-md border border-slate-300 px-3 py-2 pr-11 text-sm focus:border-ulk-600 focus:outline-none" />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-ulk-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ulk-600"
          >
            {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
        {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
      </div>

      <button type="submit" disabled={submitting}
        className="w-full rounded-md bg-ulk-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-ulk-700 disabled:opacity-60">
        {submitting ? 'Please wait...' : isRegister ? 'Register' : 'Sign in'}
      </button>

      <p className="text-center text-sm text-slate-600">
        {isRegister ? 'Already have an account? ' : 'New student? '}
        <a href={isRegister ? '/login' : '/register'} className="font-medium text-ulk-600 hover:underline">
          {isRegister ? 'Sign in' : 'Create an account'}
        </a>
      </p>
    </form>
  );
}
