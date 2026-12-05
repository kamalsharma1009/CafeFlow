import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '../../../components/ui/index.js';
import {
  BUSINESS_CATEGORIES,
  OPERATING_STRUCTURES,
  TAX_MODES,
  getEnumLabel,
} from '../../../constants/enums.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { StepIndicator } from '../components/StepIndicator.jsx';
import {
  ONBOARDING_STEPS,
  ONBOARDING_STEP_FIELDS,
  registerCafeFormSchema,
} from '../schemas/onboardingSchemas.js';
import { buildRegisterCafePayload } from '../services/onboardingService.js';

function ReviewRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4 py-1.5 text-sm">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="font-medium text-text-primary sm:text-right">{value || '—'}</dd>
    </div>
  );
}

/**
 * 4-step Cafe Registration & Onboarding Wizard.
 * Creates Cafe, Main Branch, and Primary Owner atomically via POST /auth/register-cafe.
 */
export function RegisterCafePage() {
  const { registerCafe } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldList, setServerFieldList] = useState([]);

  const {
    register,
    trigger,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerCafeFormSchema),
    mode: 'onTouched',
    defaultValues: {
      cafeName: '',
      businessCategory: 'CAFE',
      operatingStructure: 'SINGLE_LOCATION',
      gstin: '',
      taxMode: 'NO_GST',
      mainBranchName: 'Main Branch',
      branchPhone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      ownerName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const handleNextStep = async () => {
    setServerError('');
    setServerFieldList([]);
    const fieldsToValidate = ONBOARDING_STEP_FIELDS[currentStep];
    const isStepValid = await trigger(fieldsToValidate, { shouldFocus: true });
    if (!isStepValid) return;

    setCurrentStep((prev) => Math.min(prev + 1, ONBOARDING_STEPS.length - 1));
  };

  const handlePreviousStep = () => {
    setServerError('');
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const onSubmit = async (values) => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      await handleNextStep();
      return;
    }

    setServerError('');
    setServerFieldList([]);

    try {
      const payload = buildRegisterCafePayload(values);
      await registerCafe(payload);

      showToast({
        title: 'Cafe workspace created',
        description: 'Welcome to CafeFlow! Your cafe and main branch are ready.',
        variant: 'success',
      });

      navigate('/app', { replace: true });
    } catch (error) {
      const normalized = handleApiError(error, setError);
      setServerError(normalized.message);
      setServerFieldList(normalized.errors || []);
    }
  };

  const values = getValues();

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="text-xl">Register Your Cafe on CafeFlow</CardTitle>
        <CardDescription>
          Complete your business details, main branch, and owner account in one setup.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <StepIndicator
          steps={ONBOARDING_STEPS}
          currentStep={currentStep}
          onStepClick={(stepIndex) => setCurrentStep(stepIndex)}
        />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          {serverError && (
            <div
              role="alert"
              className="rounded-md border border-danger/40 bg-danger-soft/70 p-3.5 text-sm text-danger-foreground space-y-1"
            >
              <div className="flex items-start gap-2.5 font-medium">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
              {serverFieldList.length > 0 && (
                <ul className="list-disc pl-7 text-xs space-y-0.5">
                  {serverFieldList.map((item, idx) => (
                    <li key={`${item.field || 'err'}-${idx}`}>
                      {item.field ? `${item.field.replace(/^body\./, '')}: ` : ''}
                      {item.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {currentStep === 0 && (
            <section aria-label="Business Information" className="space-y-4">
              <h2 className="text-base font-semibold text-text-primary">
                Step 1: Business Information
              </h2>
              <Input
                label="Cafe / Restaurant Name"
                placeholder="e.g., Brew & Co. Roasters"
                required
                error={errors.cafeName?.message}
                {...register('cafeName')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Business Category"
                  required
                  options={BUSINESS_CATEGORIES}
                  error={errors.businessCategory?.message}
                  {...register('businessCategory')}
                />
                <Select
                  label="Operating Structure"
                  required
                  options={OPERATING_STRUCTURES}
                  error={errors.operatingStructure?.message}
                  {...register('operatingStructure')}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Tax Mode"
                  required
                  options={TAX_MODES}
                  error={errors.taxMode?.message}
                  {...register('taxMode')}
                />
                <Input
                  label="GSTIN (Optional)"
                  placeholder="29ABCDE1234F1Z5"
                  hint="15-character Indian GST Identification Number"
                  className="uppercase"
                  error={errors.gstin?.message}
                  {...register('gstin')}
                />
              </div>
            </section>
          )}

          {currentStep === 1 && (
            <section aria-label="Main Branch Information" className="space-y-4">
              <h2 className="text-base font-semibold text-text-primary">
                Step 2: Main Branch Information
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Main Branch Name"
                  placeholder="Main Branch"
                  required
                  error={errors.mainBranchName?.message}
                  {...register('mainBranchName')}
                />
                <Input
                  label="Branch Phone (Optional)"
                  type="tel"
                  placeholder="+91 9876543210"
                  error={errors.branchPhone?.message}
                  {...register('branchPhone')}
                />
              </div>

              <Input
                label="Street Address (Optional)"
                placeholder="12th Main Road, Indiranagar"
                error={errors.address?.message}
                {...register('address')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="City (Optional)"
                  placeholder="Bengaluru"
                  error={errors.city?.message}
                  {...register('city')}
                />
                <Input
                  label="State (Optional)"
                  placeholder="Karnataka"
                  error={errors.state?.message}
                  {...register('state')}
                />
                <Input
                  label="Pincode (Optional)"
                  placeholder="560038"
                  error={errors.pincode?.message}
                  {...register('pincode')}
                />
              </div>
            </section>
          )}

          {currentStep === 2 && (
            <section aria-label="Owner Information" className="space-y-4">
              <h2 className="text-base font-semibold text-text-primary">
                Step 3: Primary Owner Account
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Owner Full Name"
                  placeholder="Aarav Sharma"
                  required
                  error={errors.ownerName?.message}
                  {...register('ownerName')}
                />
                <Input
                  label="Phone (Optional)"
                  type="tel"
                  placeholder="+91 9876543210"
                  error={errors.phone?.message}
                  {...register('phone')}
                />
              </div>

              <Input
                label="Owner Email"
                type="email"
                autoComplete="email"
                placeholder="aarav@brewco.in"
                required
                error={errors.email?.message}
                {...register('email')}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  required
                  error={errors.password?.message}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="rounded p-1 text-text-muted hover:text-text-primary"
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

                <Input
                  label="Confirm Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  required
                  error={errors.confirmPassword?.message}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="rounded p-1 text-text-muted hover:text-text-primary"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  }
                  {...register('confirmPassword')}
                />
              </div>
            </section>
          )}

          {currentStep === 3 && (
            <section aria-label="Review and Submit" className="space-y-4">
              <h2 className="text-base font-semibold text-text-primary">
                Step 4: Review &amp; Submit
              </h2>

              <div className="rounded-lg border border-border bg-subtle/30 p-4">
                <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                  <h3 className="text-sm font-semibold text-text-primary">Business Information</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setCurrentStep(0)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Business
                  </Button>
                </div>
                <dl className="divide-y divide-border/60">
                  <ReviewRow label="Cafe Name" value={values.cafeName} />
                  <ReviewRow
                    label="Category"
                    value={getEnumLabel(BUSINESS_CATEGORIES, values.businessCategory)}
                  />
                  <ReviewRow
                    label="Operating Structure"
                    value={getEnumLabel(OPERATING_STRUCTURES, values.operatingStructure)}
                  />
                  <ReviewRow label="Tax Mode" value={getEnumLabel(TAX_MODES, values.taxMode)} />
                  <ReviewRow label="GSTIN" value={values.gstin?.toUpperCase()} />
                </dl>
              </div>

              <div className="rounded-lg border border-border bg-subtle/30 p-4">
                <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                  <h3 className="text-sm font-semibold text-text-primary">Main Branch</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setCurrentStep(1)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Branch
                  </Button>
                </div>
                <dl className="divide-y divide-border/60">
                  <ReviewRow label="Branch Name" value={values.mainBranchName} />
                  <ReviewRow label="Branch Phone" value={values.branchPhone} />
                  <ReviewRow label="Address" value={values.address} />
                  <ReviewRow
                    label="City / State / Pincode"
                    value={
                      [values.city, values.state, values.pincode].filter(Boolean).join(', ') || '—'
                    }
                  />
                </dl>
              </div>

              <div className="rounded-lg border border-border bg-subtle/30 p-4">
                <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
                  <h3 className="text-sm font-semibold text-text-primary">Owner Account</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setCurrentStep(2)}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Owner
                  </Button>
                </div>
                <dl className="divide-y divide-border/60">
                  <ReviewRow label="Owner Name" value={values.ownerName} />
                  <ReviewRow label="Email" value={values.email} />
                  <ReviewRow label="Phone" value={values.phone} />
                </dl>
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              {currentStep > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePreviousStep}
                  disabled={isSubmitting}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
              ) : (
                <Link to="/login" className="text-sm font-medium text-brand hover:underline">
                  Already registered? Sign In
                </Link>
              )}
            </div>

            {currentStep < ONBOARDING_STEPS.length - 1 ? (
              <Button key="onboarding-next-btn" type="button" onClick={handleNextStep}>
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                key="onboarding-submit-btn"
                type="submit"
                isLoading={isSubmitting}
                disabled={isSubmitting}
              >
                Create Cafe Workspace
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
