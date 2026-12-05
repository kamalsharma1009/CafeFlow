import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { loginSchema } from '../schemas/authSchemas.js';

const REMEMBERED_EMAIL_KEY = 'cafeflow_remembered_email';

function readRememberedEmail() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Owner & staff sign-in page using React Hook Form + Zod.
 * Optionally remembers email only (never password or access token).
 */
export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialEmail = readRememberedEmail();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: initialEmail,
      password: '',
      rememberEmail: Boolean(initialEmail),
    },
  });

  const onSubmit = async (values) => {
    setFormError('');

    try {
      await login({
        email: values.email,
        password: values.password,
      });

      try {
        if (values.rememberEmail) {
          window.localStorage.setItem(REMEMBERED_EMAIL_KEY, values.email);
        } else {
          window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      showToast({
        title: 'Welcome back',
        description: 'Signed in to CafeFlow.',
        variant: 'success',
      });

      const destination = location.state?.from?.pathname || '/app';
      navigate(destination, { replace: true });
    } catch (error) {
      const normalized = handleApiError(error, setError, ['email', 'password']);
      setFormError(normalized.message);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Sign in to CafeFlow</CardTitle>
        <CardDescription>
          Access your cafe profile, branches, and operations workspace.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="owner@yourcafe.in"
            required
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            error={errors.password?.message}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="rounded p-1 text-text-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            }
            {...register('password')}
          />

          <div className="flex items-center justify-between gap-2 text-sm">
            <label className="inline-flex items-center gap-2 text-text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-border text-brand focus:ring-accent"
                {...register('rememberEmail')}
              />
              <span>Remember email</span>
            </label>

            <Link to="/forgot-password" className="text-brand font-medium hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-4 text-center text-sm text-text-secondary">
          New to CafeFlow?{' '}
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Register your cafe
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
