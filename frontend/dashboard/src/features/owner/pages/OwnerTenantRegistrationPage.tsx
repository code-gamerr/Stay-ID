import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Search, ShieldCheck, UserCheck, Upload } from 'lucide-react';
import {
  RegistrationAgeDisplay,
  RegistrationFieldGrid,
  RegistrationPhotoUpload,
  RegistrationSection,
  RegistrationSelect,
  RegistrationTextField,
} from '../../../components/owner/ManualRegistrationForm';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchTenantAccommodationHistory } from '../../../api/queries';
import { TenantAccommodationHistory } from '../../../components/owner/TenantAccommodationHistory';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/layout/PageHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTenantLookup } from '../../../hooks/useTenantLookup';
import { api } from '../../../lib/api';
import { uploadTenantDocument } from '../../../lib/documents';
import { ageFromDob } from '../../../lib/age-from-dob';
import { buildRegisterTenantBody, getApiErrorMessage } from '../../../lib/register-tenant';
import {
  isValidEmail,
  OCCUPATION_OTHER,
  resolveOccupationValue,
  TENANT_OCCUPATION_OPTIONS,
} from '../../../lib/tenant-occupations';
import {
  clearRegisterAadhaarSearch,
  normalizeAadhaarInput,
  readRegisterAadhaarSearch,
  saveRegisterAadhaarSearch,
} from '../../../lib/register-aadhaar-search';
import { ease } from '../../../components/motion/motion';
import type { TenantSummary } from '../../../types/tenant';

function readInitialAadhaar(searchParam: string | null): string {
  const fromUrl = searchParam ? normalizeAadhaarInput(searchParam) : '';
  if (fromUrl.length === 12) return fromUrl;
  return readRegisterAadhaarSearch();
}

function registerTenantFields(state: {
  wizardName: string;
  wizardEmail: string;
  wizardPhone: string;
  wizardAadhaar: string;
  wizardDob: string;
  wizardGender: string;
  wizardFatherName: string;
  wizardOccupation?: string;
  wizardAddressLine1: string;
  wizardAddressLine2: string;
  wizardCity: string;
  wizardState: string;
  wizardPincode: string;
  wizardEmergencyName: string;
  wizardEmergencyPhone: string;
}) {
  return buildRegisterTenantBody({
    fullName: state.wizardName,
    email: state.wizardEmail,
    phone: state.wizardPhone,
    aadhaar: state.wizardAadhaar,
    dob: state.wizardDob || undefined,
    gender: state.wizardGender || undefined,
    fatherName: state.wizardFatherName,
    occupation: state.wizardOccupation,
    addressLine1: state.wizardAddressLine1,
    addressLine2: state.wizardAddressLine2,
    city: state.wizardCity,
    state: state.wizardState,
    pincode: state.wizardPincode,
    emergencyName: state.wizardEmergencyName,
    emergencyPhone: state.wizardEmergencyPhone,
  });
}

export function OwnerTenantRegistrationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isManual = location.pathname.endsWith('/manual');
  const lookup = useTenantLookup();

  const [aadhaar, setAadhaar] = useState(() => readInitialAadhaar(searchParams.get('aadhaar')));
  const [profile, setProfile] = useState<TenantSummary | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showManualPopup, setShowManualPopup] = useState(false);

  const accommodation = useQuery({
    queryKey: ['tenant-accommodation', profile?.user_id],
    queryFn: () => fetchTenantAccommodationHistory(profile!.user_id),
    enabled: Boolean(profile?.user_id),
  });

  const register = useMutation({
    mutationFn: async (body: Record<string, string | undefined>) => {
      const { data } = await api.post('/identity/tenants', body);
      return data;
    },
  });

  const lastSearchedRef = useRef('');

  const applySearchResult = useCallback((value: string, result: { found: boolean; tenant: TenantSummary | null }) => {
    if (result.found && result.tenant) {
      setProfile(result.tenant);
      setNotFound(false);
      setShowManualPopup(false);
    } else {
      setProfile(null);
      setNotFound(true);
      setWizardAadhaar(value);
      setShowManualPopup(true);
    }
  }, []);

  const runSearch = useCallback(
    (value: string, force = false) => {
      if (value.length !== 12) return;
      if (!force && value === lastSearchedRef.current) return;
      lastSearchedRef.current = value;
      setNotFound(false);
      setProfile(null);
      lookup.mutate(value, {
        onSuccess: (result) => applySearchResult(value, result),
        onError: () => {
          lastSearchedRef.current = '';
        },
      });
    },
    [lookup, applySearchResult],
  );

  const updateAadhaar = useCallback((raw: string) => {
    const digits = normalizeAadhaarInput(raw);
    setAadhaar(digits);
    if (digits.length === 12) {
      saveRegisterAadhaarSearch(digits);
    } else if (digits.length === 0) {
      clearRegisterAadhaarSearch();
    }
  }, []);

  useEffect(() => {
    if (aadhaar.length < 12) {
      lastSearchedRef.current = '';
      setProfile(null);
      setNotFound(false);
      setShowManualPopup(false);
      return;
    }

    const timer = window.setTimeout(() => runSearch(aadhaar), 400);
    return () => window.clearTimeout(timer);
  }, [aadhaar, runSearch]);

  function goToCheckIn(userId: string) {
    clearRegisterAadhaarSearch();
    navigate(`/owner/check-in?userId=${userId}`);
  }

  function goToProfile(userId: string) {
    saveRegisterAadhaarSearch(aadhaar);
    navigate(`/owner/tenants/${userId}`);
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    lastSearchedRef.current = '';
    runSearch(aadhaar, true);
  }

  const [step, setStep] = useState(0);
  const [wizardName, setWizardName] = useState('');
  const [wizardFatherName, setWizardFatherName] = useState('');
  const [wizardEmail, setWizardEmail] = useState('');
  const [wizardPhone, setWizardPhone] = useState('');
  const [wizardAadhaar, setWizardAadhaar] = useState('');
  const [wizardDob, setWizardDob] = useState('');
  const [wizardGender, setWizardGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');
  const [wizardAddressLine1, setWizardAddressLine1] = useState('');
  const [wizardAddressLine2, setWizardAddressLine2] = useState('');
  const [wizardCity, setWizardCity] = useState('');
  const [wizardState, setWizardState] = useState('');
  const [wizardPincode, setWizardPincode] = useState('');
  const [wizardEmergencyName, setWizardEmergencyName] = useState('');
  const [wizardEmergencyPhone, setWizardEmergencyPhone] = useState('');
  const [wizardOccupationSelect, setWizardOccupationSelect] = useState('');
  const [wizardOccupationOther, setWizardOccupationOther] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string>();

  const wizardAge = useMemo(() => ageFromDob(wizardDob), [wizardDob]);
  const wizardOccupation = resolveOccupationValue(wizardOccupationSelect, wizardOccupationOther);
  const photoPreviewUrl = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile],
  );

  async function completeRegistration(userId: string) {
    setUploadError(undefined);
    try {
      if (photoFile) await uploadTenantDocument(userId, photoFile, 'PROFILE_PHOTO');
      if (aadhaarFile) await uploadTenantDocument(userId, aadhaarFile, 'AADHAAR');
      if (panFile) await uploadTenantDocument(userId, panFile, 'PAN');
      navigate(`/owner/tenants/${userId}`);
    } catch (err) {
      setUploadError(getApiErrorMessage(err, 'Tenant created but document upload failed.'));
      navigate(`/owner/tenants/${userId}`);
    }
  }

  const occupationValid =
    Boolean(wizardOccupationSelect) &&
    (wizardOccupationSelect !== OCCUPATION_OTHER || wizardOccupationOther.trim().length >= 2);

  const addressValid =
    wizardAddressLine1.trim().length > 3 &&
    wizardCity.trim().length > 1 &&
    wizardState.trim().length > 1 &&
    wizardPincode.trim().length === 6;

  const canContinuePopup =
    wizardName.trim().length > 1 &&
    wizardFatherName.trim().length > 1 &&
    isValidEmail(wizardEmail) &&
    wizardPhone.trim().length >= 10 &&
    wizardAadhaar.length === 12 &&
    addressValid;

  const canContinueManual =
    canContinuePopup && occupationValid && Boolean(photoFile);

  if (isManual) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          title="Manual registration"
          description="Create a new tenant profile in nexStayIn."
        />
        {step === 0 && (
          <Card className="p-6 sm:p-8">
            <div className="space-y-8">
              <RegistrationSection title="Personal details">
                <div className="grid gap-6 lg:grid-cols-[7.5rem_minmax(0,1fr)] lg:items-start lg:gap-8">
                  <RegistrationPhotoUpload
                    className="mx-auto lg:mx-0"
                    previewUrl={photoPreviewUrl}
                    fileName={photoFile?.name ?? null}
                    onFileChange={setPhotoFile}
                  />
                  <RegistrationFieldGrid>
                    <RegistrationTextField
                      colSpan={2}
                      label="Full name"
                      required
                      value={wizardName}
                      onChange={(e) => setWizardName(e.target.value)}
                    />
                    <RegistrationTextField
                      label="Father's name"
                      required
                      value={wizardFatherName}
                      onChange={(e) => setWizardFatherName(e.target.value)}
                    />
                    <RegistrationTextField
                      label="Date of birth"
                      type="date"
                      value={wizardDob}
                      onChange={(e) => setWizardDob(e.target.value)}
                    />
                    <RegistrationAgeDisplay label="Age" age={wizardAge} />
                    <RegistrationSelect
                      label="Gender"
                      value={wizardGender}
                      onChange={(e) =>
                        setWizardGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')
                      }
                    >
                      <option value="">Select gender</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </RegistrationSelect>
                  </RegistrationFieldGrid>
                </div>
              </RegistrationSection>

              <RegistrationSection title="Contact details">
                <RegistrationFieldGrid>
                  <RegistrationTextField
                    label="Email"
                    type="email"
                    required
                    value={wizardEmail}
                    onChange={(e) => setWizardEmail(e.target.value)}
                  />
                  <RegistrationTextField
                    label="Phone"
                    required
                    value={wizardPhone}
                    onChange={(e) => setWizardPhone(e.target.value)}
                  />
                  <RegistrationTextField
                    label="Aadhaar"
                    required
                    maxLength={12}
                    inputMode="numeric"
                    value={wizardAadhaar}
                    onChange={(e) => setWizardAadhaar(e.target.value.replace(/\D/g, ''))}
                  />
                  <RegistrationSelect
                    label="Occupation"
                    required
                    value={wizardOccupationSelect}
                    onChange={(e) => setWizardOccupationSelect(e.target.value)}
                  >
                    <option value="">Select occupation</option>
                    {TENANT_OCCUPATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </RegistrationSelect>
                  {wizardOccupationSelect === OCCUPATION_OTHER && (
                    <RegistrationTextField
                      colSpan={2}
                      label="Specify occupation"
                      required
                      placeholder="e.g. Chartered accountant, chef, freelancer…"
                      value={wizardOccupationOther}
                      onChange={(e) => setWizardOccupationOther(e.target.value)}
                    />
                  )}
                </RegistrationFieldGrid>
              </RegistrationSection>

              <RegistrationSection title="Address details">
                <RegistrationFieldGrid>
                  <RegistrationTextField
                    colSpan={2}
                    label="Address line 1"
                    required
                    value={wizardAddressLine1}
                    onChange={(e) => setWizardAddressLine1(e.target.value)}
                  />
                  <RegistrationTextField
                    colSpan={2}
                    label="Address line 2"
                    value={wizardAddressLine2}
                    onChange={(e) => setWizardAddressLine2(e.target.value)}
                  />
                  <RegistrationTextField
                    label="City"
                    required
                    value={wizardCity}
                    onChange={(e) => setWizardCity(e.target.value)}
                  />
                  <RegistrationTextField
                    label="State"
                    required
                    value={wizardState}
                    onChange={(e) => setWizardState(e.target.value)}
                  />
                  <RegistrationTextField
                    label="Pincode"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={wizardPincode}
                    onChange={(e) => setWizardPincode(e.target.value.replace(/\D/g, ''))}
                  />
                </RegistrationFieldGrid>
              </RegistrationSection>

              <RegistrationSection title="Emergency contact">
                <RegistrationFieldGrid>
                  <RegistrationTextField
                    label="Contact name"
                    value={wizardEmergencyName}
                    onChange={(e) => setWizardEmergencyName(e.target.value)}
                  />
                  <RegistrationTextField
                    label="Contact phone"
                    inputMode="numeric"
                    value={wizardEmergencyPhone}
                    onChange={(e) => setWizardEmergencyPhone(e.target.value.replace(/\D/g, ''))}
                  />
                </RegistrationFieldGrid>
              </RegistrationSection>
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => navigate('/owner/tenants/register')}>
                Cancel
              </Button>
              <Button disabled={!canContinueManual} onClick={() => setStep(1)}>
                Continue
              </Button>
            </div>
          </Card>
        )}
        {step === 1 && (
          <Card className="space-y-6 p-6 sm:p-8">
            <RegistrationSection title="Identity documents">
            <p className="text-sm leading-relaxed text-ink-muted">
              Upload Aadhaar and PAN (optional). Files are stored securely on the server — max 5 MB
              each.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-line p-6 transition hover:border-brand hover:bg-brand/5">
                <Upload className="mb-2 text-ink-faint" size={24} />
                <p className="text-xs font-semibold">Aadhaar</p>
                <p className="mt-1 text-center text-[11px] text-ink-muted">
                  {aadhaarFile ? aadhaarFile.name : 'Click to choose file'}
                </p>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => setAadhaarFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-line p-6 transition hover:border-brand hover:bg-brand/5">
                <Upload className="mb-2 text-ink-faint" size={24} />
                <p className="text-xs font-semibold">PAN</p>
                <p className="mt-1 text-center text-[11px] text-ink-muted">
                  {panFile ? panFile.name : 'Click to choose file'}
                </p>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => setPanFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            </RegistrationSection>
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
              <Button variant="secondary" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={() => setStep(2)}>Continue</Button>
            </div>
          </Card>
        )}
        {step === 2 && (
          <Card className="space-y-6 p-6 text-center sm:p-8">
            <ShieldCheck className="mx-auto text-brand" size={44} />
            <Button
              disabled={register.isPending || !canContinueManual}
              onClick={() => {
                setUploadError(undefined);
                register.mutate(
                  registerTenantFields({
                    wizardName,
                    wizardEmail,
                    wizardPhone,
                    wizardAadhaar,
                    wizardDob,
                    wizardGender,
                    wizardFatherName,
                    wizardOccupation,
                    wizardAddressLine1,
                    wizardAddressLine2,
                    wizardCity,
                    wizardState,
                    wizardPincode,
                    wizardEmergencyName,
                    wizardEmergencyPhone,
                  }),
                  {
                    onSuccess: (data: { user_id: string }) => {
                      void completeRegistration(data.user_id);
                    },
                  },
                );
              }}
            >
              {register.isPending ? 'Registering…' : 'Register tenant'}
            </Button>
            {register.isError && (
              <p className="text-sm text-rust">
                {getApiErrorMessage(
                  register.error,
                  'Registration failed. Check API and required fields.',
                )}
              </p>
            )}
            {uploadError && <p className="text-sm text-amber-800">{uploadError}</p>}
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Aadhaar search"
        description="Search the identity registry before check-in."
        action={
          <Link to="/owner/tenants/register/manual" className="text-sm font-semibold text-brand hover:underline">
            Register manually →
          </Link>
        }
      />

      <Card className="p-5">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm block">
            <span className="mb-1.5 block font-semibold">Aadhaar number</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              placeholder="12 digits — searches automatically"
              value={aadhaar}
              onChange={(e) => updateAadhaar(e.target.value)}
              className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
            />
            {lookup.isPending && (
              <p className="mt-1.5 text-xs font-medium text-brand">Searching registry…</p>
            )}
            {aadhaar.length > 0 && aadhaar.length < 12 && !lookup.isPending && (
              <p className="mt-1.5 text-xs text-ink-muted">
                {12 - aadhaar.length} more digit{12 - aadhaar.length === 1 ? '' : 's'} to search
              </p>
            )}
          </label>
          <Button type="submit" variant="secondary" disabled={aadhaar.length !== 12 || lookup.isPending}>
            <Search size={16} />
            Search again
          </Button>
        </form>
      </Card>

      {lookup.isError && (
        <EmptyState title="Search failed" description="Could not reach the identity API." />
      )}

      {notFound && (
        <EmptyState
          title="No tenant found"
          description="This Aadhaar is not registered yet. Fill the popup form to register and continue to check-in."
        />
      )}

      <AnimatePresence>
        {showManualPopup && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="w-full max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-2xl"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ ease }}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">Register tenant manually</h3>
                  <p className="text-sm text-ink-muted">
                    Aadhaar was not found. Fill details to create the tenant and continue.
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setShowManualPopup(false)}>
                  Close
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Full name</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardName}
                    onChange={(e) => setWizardName(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Father's name</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardFatherName}
                    onChange={(e) => setWizardFatherName(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Email</span>
                  <input
                    type="email"
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardEmail}
                    onChange={(e) => setWizardEmail(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Phone</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardPhone}
                    onChange={(e) => setWizardPhone(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Aadhaar</span>
                  <input
                    required
                    maxLength={12}
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardAadhaar}
                    onChange={(e) => setWizardAadhaar(e.target.value.replace(/\D/g, ''))}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Date of birth</span>
                  <input
                    type="date"
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardDob}
                    onChange={(e) => setWizardDob(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Gender</span>
                  <select
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardGender}
                    onChange={(e) => setWizardGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')}
                  >
                    <option value="">Select</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>
                <label className="text-sm block sm:col-span-2">
                  <span className="mb-1.5 block font-semibold">Address line 1</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardAddressLine1}
                    onChange={(e) => setWizardAddressLine1(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">City</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardCity}
                    onChange={(e) => setWizardCity(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">State</span>
                  <input
                    required
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardState}
                    onChange={(e) => setWizardState(e.target.value)}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Pincode</span>
                  <input
                    required
                    maxLength={6}
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardPincode}
                    onChange={(e) => setWizardPincode(e.target.value.replace(/\D/g, ''))}
                  />
                </label>
                <label className="text-sm block">
                  <span className="mb-1.5 block font-semibold">Emergency contact phone</span>
                  <input
                    className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                    value={wizardEmergencyPhone}
                    onChange={(e) => setWizardEmergencyPhone(e.target.value.replace(/\D/g, ''))}
                  />
                </label>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => navigate('/owner/tenants/register/manual')}
                >
                  Open full manual page
                </Button>
                <Button
                  disabled={register.isPending || !canContinuePopup}
                  onClick={() =>
                    register.mutate(
                      registerTenantFields({
                        wizardName,
                        wizardEmail,
                        wizardPhone,
                        wizardAadhaar,
                        wizardDob,
                        wizardGender,
                        wizardFatherName,
                        wizardOccupation: wizardOccupation || undefined,
                        wizardAddressLine1,
                        wizardAddressLine2,
                        wizardCity,
                        wizardState,
                        wizardPincode,
                        wizardEmergencyName,
                        wizardEmergencyPhone,
                      }),
                      {
                        onSuccess: (data: { user_id: string }) => {
                          setShowManualPopup(false);
                          setNotFound(false);
                          goToCheckIn(data.user_id);
                        },
                      },
                    )
                  }
                >
                  {register.isPending ? 'Registering…' : 'Register and continue'}
                </Button>
              </div>

              {register.isError && (
                <p className="mt-3 text-sm text-rust">
                  {getApiErrorMessage(register.error, 'Registration failed. Check fields and API status.')}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {profile && (
          <motion.div
            key={profile.user_id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease }}
          >
            <Card className="space-y-6 p-6">
              <div className="flex flex-col gap-4 border-b border-line pb-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-ink">{profile.full_name}</h3>
                  <p className="text-sm text-ink-muted">{profile.phone}</p>
                  {profile.email && <p className="text-sm text-ink-muted">{profile.email}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xs text-ink-muted">Trust score</p>
                  <p className="text-2xl font-bold text-brand">{profile.trust_score}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => goToProfile(profile.user_id)}>
                  View profile
                </Button>
                <Button
                  className="gap-1.5"
                  onClick={() => goToCheckIn(profile.user_id)}
                >
                  <UserCheck size={16} />
                  Check in
                </Button>
              </div>
              {accommodation.data && accommodation.data.history.length > 0 && (
                <TenantAccommodationHistory
                  history={accommodation.data.history}
                  title="Previous stays on nexStayIn"
                  description="Where this tenant has stayed before (your properties and others on the network)."
                />
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
