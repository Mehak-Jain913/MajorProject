import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Input } from '../../components/forms/Input';
import { Checkbox } from '../../components/forms/Checkbox';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LogIn, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { addToast } = useToast();

  const registeredEmail = location.state?.registeredEmail || '';
  const signupSuccess = Boolean(location.state?.signupSuccess);

  const [email, setEmail] = useState(registeredEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const errors = {};

    if (!email || !email.trim()) {
      errors.email = 'Please enter your email address.';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errors.email = 'Please enter a valid email address.';
      }
    }

    if (!password) {
      errors.password = 'Please enter your password.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!validate()) {
      return;
    }

    setIsLoading(true);

    try {
      const res = await login(email.trim(), password, rememberMe);

      if (res.success && res.user) {
        setIsSuccess(true);
        addToast({
          title: 'Signed In Successfully',
          message: `Welcome back, ${res.user.name}.`,
          type: 'success',
        });

        const destination = location.state?.from?.pathname || '/dashboard';
        navigate(destination, { replace: true });
      } else {
        setIsLoading(false);
        setAuthError(res.error || 'Invalid email or password.');
      }
    } catch {
      setIsLoading(false);
      setAuthError('Unable to sign in. Please check your credentials.');
    }
  };

  return (
    <div className="p-6 sm:p-8">
      <div className="mb-6 text-center">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Project Manager Sign In</h2>
        <p className="text-xs text-slate-500 mt-1">
          Access your construction sites, workforce, and material workspace
        </p>
      </div>

      {signupSuccess && !authError && !isSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="text-xs font-semibold">
            Account created! Enter your password to sign in to your workspace.
          </span>
        </div>
      )}

      {authError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold block">Sign In Failed</span>
            <span className="text-red-700">{authError}</span>
          </div>
        </div>
      )}

      {isSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5 animate-in fade-in"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="text-xs font-semibold">
            Authentication successful! Opening your workspace...
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email Address"
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            if (authError) setAuthError('');
          }}
          placeholder="you@company.com"
          leftIcon={Mail}
          error={fieldErrors.email}
          required
          isDisabled={isLoading || isSuccess}
        />

        <Input
          label="Password"
          id="login-password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            if (authError) setAuthError('');
          }}
          placeholder="Enter your password"
          leftIcon={Lock}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="p-1 text-slate-400 hover:text-slate-700 focus:outline-none focus:text-slate-900 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          error={fieldErrors.password}
          required
          isDisabled={isLoading || isSuccess}
        />

        <div className="flex items-center justify-between pt-1 text-xs">
          <Checkbox
            id="remember-me"
            label="Remember me"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            isDisabled={isLoading || isSuccess}
          />

          <Link
            to="/forgot-password"
            className="font-semibold text-amber-600 hover:text-amber-700 hover:underline focus:outline-none focus:ring-1 focus:ring-amber-500 rounded px-1"
          >
            Forgot password?
          </Link>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            isLoading={isLoading}
            isDisabled={isSuccess}
            rightIcon={!isLoading ? LogIn : null}
            className="py-2.5 font-bold"
          >
            {isLoading ? 'Signing in...' : isSuccess ? 'Accessing Workspace...' : 'Sign In'}
          </Button>
        </div>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
        <p className="text-xs text-slate-600">
          New to BuildOps?{' '}
          <Link
            to="/signup"
            className="font-bold text-amber-600 hover:text-amber-700 hover:underline inline-flex items-center gap-1"
          >
            <span>Create Project Manager Account</span>
            <UserPlus className="w-3.5 h-3.5" />
          </Link>
        </p>
      </div>
    </div>
  );
};
