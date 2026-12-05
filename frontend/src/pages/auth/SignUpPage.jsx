import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  User,
  Mail,
  Lock,
  Building2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  LogIn,
} from 'lucide-react';

export const SignUpPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    companyName: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (authError) setAuthError('');
  };

  const validate = () => {
    const errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.name.trim()) {
      errors.name = 'Full name is required.';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Please enter your full name.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formData.password) {
      errors.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Za-z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
      errors.password = 'Password must include at least one letter and one number.';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!validate()) return;

    setIsLoading(true);
    try {
      const res = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        companyName: formData.companyName.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      if (res.success && res.user) {
        setIsSuccess(true);
        addToast({
          title: 'Account Created',
          message: 'Registration successful! Please sign in with your email and password.',
          type: 'success',
        });
        navigate('/login', {
          replace: true,
          state: {
            signupSuccess: true,
            registeredEmail: res.user.email || formData.email.trim(),
          },
        });
      } else {
        setIsLoading(false);
        setAuthError(res.error || 'Unable to register account.');
      }
    } catch {
      setIsLoading(false);
      setAuthError('Unable to create account. Please try again.');
    }
  };

  return (
    <div className="p-6 sm:p-8">
      <div className="mb-5 text-center">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Create Project Manager Account
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Launch your dedicated construction management workspace
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold block">Registration Error</span>
            <span className="text-red-700">{authError}</span>
          </div>
        </div>
      )}

      {isSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2.5 animate-in fade-in"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="text-xs font-semibold">
            Account created! Redirecting to your dashboard...
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Input
          label="Full Name"
          id="signup-name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. Rajesh Verma"
          leftIcon={User}
          error={fieldErrors.name}
          required
          isDisabled={isLoading || isSuccess}
        />

        <Input
          label="Email Address"
          id="signup-email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="rajesh@constructionco.com"
          leftIcon={Mail}
          error={fieldErrors.email}
          required
          isDisabled={isLoading || isSuccess}
        />

        <Input
          label="Company / Organization Name"
          id="signup-company"
          name="companyName"
          type="text"
          value={formData.companyName}
          onChange={handleChange}
          placeholder="e.g. Apex Infra Builders (Optional)"
          leftIcon={Building2}
          isDisabled={isLoading || isSuccess}
        />

        <Input
          label="Password"
          id="signup-password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={formData.password}
          onChange={handleChange}
          placeholder="Min 8 characters with letters & numbers"
          leftIcon={Lock}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="p-1 text-slate-400 hover:text-slate-700 focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          error={fieldErrors.password}
          required
          isDisabled={isLoading || isSuccess}
        />

        <Input
          label="Confirm Password"
          id="signup-confirm-password"
          name="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          leftIcon={Lock}
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="p-1 text-slate-400 hover:text-slate-700 focus:outline-none"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          error={fieldErrors.confirmPassword}
          required
          isDisabled={isLoading || isSuccess}
        />

        <div className="pt-2">
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            isLoading={isLoading}
            isDisabled={isSuccess}
            rightIcon={!isLoading ? UserPlus : null}
            className="py-2.5 font-bold"
          >
            {isLoading ? 'Creating Account...' : 'Create Project Manager Account'}
          </Button>
        </div>
      </form>

      <div className="mt-5 pt-4 border-t border-slate-100 text-center">
        <p className="text-xs text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-amber-600 hover:text-amber-700 hover:underline inline-flex items-center gap-1"
          >
            <span>Sign In</span>
            <LogIn className="w-3.5 h-3.5" />
          </Link>
        </p>
      </div>
    </div>
  );
};
