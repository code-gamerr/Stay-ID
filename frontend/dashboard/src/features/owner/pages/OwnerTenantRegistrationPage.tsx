import { FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, ShieldCheck, UserCheck, ArrowRight, Upload } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/layout/PageHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useTenantLookup } from '../../../hooks/useTenantLookup';
import { api } from '../../../lib/api';
import { uploadTenantDocument } from '../../../lib/documents';
import { buildRegisterTenantBody, getApiErrorMessage } from '../../../lib/register-tenant';
import { ease } from '../../../components/motion/motion';
import type { TenantSummary } from '../../../types/tenant';

function registerTenantFields(state: {
  wizardName: string;
  wizardEmail: string;
  wizardPhone: string;
  wizardAadhaar: string;
  wizardDob: string;
  wizardGender: string;
  wizardFatherName: string;
  wizardOccupation: string;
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
  const isManual = location.pathname.endsWith('/manual');
  const lookup = useTenantLookup();

  const [aadhaar, setAadhaar] = useState('');
  const [profile, setProfile] = useState<TenantSummary | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showManualPopup, setShowManualPopup] = useState(false);

  const register = useMutation({
    mutationFn: async (body: Record<string, string | undefined>) => {
      const { data } = await api.post('/identity/tenants', body);
      return data;
    },
  });

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    setNotFound(false);
    setProfile(null);
    lookup.mutate(aadhaar, {
      onSuccess: (result) => {
        if (result.found && result.tenant) {
          setProfile(result.tenant);
          setShowManualPopup(false);
        } else {
          setNotFound(true);
          setWizardAadhaar(aadhaar);
          setShowManualPopup(true);
        }
      },
    });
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
  const [wizardOccupation, setWizardOccupation] = useState('');
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string>();

  async function completeRegistration(userId: string) {
    setUploadError(undefined);
    try {
      if (aadhaarFile) await uploadTenantDocument(userId, aadhaarFile, 'AADHAAR');
      if (panFile) await uploadTenantDocument(userId, panFile, 'PAN');
      navigate(`/owner/tenants/${userId}`);
    } catch (err) {
      setUploadError(getApiErrorMessage(err, 'Tenant created but document upload failed.'));
      navigate(`/owner/tenants/${userId}`);
    }
  }

  const canContinueBasic =
    wizardName.trim().length > 1 &&
    wizardFatherName.trim().length > 1 &&
    wizardPhone.trim().length >= 10 &&
    wizardAadhaar.length === 12 &&
    wizardAddressLine1.trim().length > 3 &&
    wizardCity.trim().length > 1 &&
    wizardState.trim().length > 1 &&
    wizardPincode.trim().length === 6;

  if (isManual) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          title="Manual registration"
          description="Create a new tenant profile in StayID."
        />
        {step === 0 && (
          <Card className="space-y-4 p-6">
            <p className="text-sm font-semibold text-ink">Personal details</p>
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
            </div>

            <p className="text-sm font-semibold text-ink">Contact details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm block">
                <span className="mb-1.5 block font-semibold">Email</span>
                <input
                  type="email"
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
                <span className="mb-1.5 block font-semibold">Occupation</span>
                <input
                  className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  value={wizardOccupation}
                  onChange={(e) => setWizardOccupation(e.target.value)}
                />
              </label>
            </div>

            <p className="text-sm font-semibold text-ink">Address details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm block sm:col-span-2">
                <span className="mb-1.5 block font-semibold">Address line 1</span>
                <input
                  required
                  className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  value={wizardAddressLine1}
                  onChange={(e) => setWizardAddressLine1(e.target.value)}
                />
              </label>
              <label className="text-sm block sm:col-span-2">
                <span className="mb-1.5 block font-semibold">Address line 2</span>
                <input
                  className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  value={wizardAddressLine2}
                  onChange={(e) => setWizardAddressLine2(e.target.value)}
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
            </div>

            <p className="text-sm font-semibold text-ink">Emergency contact</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm block">
                <span className="mb-1.5 block font-semibold">Emergency contact name</span>
                <input
                  className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                  value={wizardEmergencyName}
                  onChange={(e) => setWizardEmergencyName(e.target.value)}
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
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => navigate('/owner/tenants/register')}>
                Cancel
              </Button>
              <Button disabled={!canContinueBasic} onClick={() => setStep(1)}>
                Continue
              </Button>
            </div>
          </Card>
        )}
        {step === 1 && (
          <Card className="space-y-4 p-6">
            <p className="text-sm text-ink-muted">
              Upload Aadhaar and PAN (optional). Files are stored securely on the server — max 5 MB
              each.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="flex justify-between">
              <Button variant="secondary" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={() => setStep(2)}>Continue</Button>
            </div>
          </Card>
        )}
        {step === 2 && (
          <Card className="p-6 text-center space-y-4">
            <ShieldCheck className="mx-auto text-brand" size={44} />
            <Button
              disabled={register.isPending || !canContinueBasic}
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
              required
              maxLength={12}
              value={aadhaar}
              onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
            />
          </label>
          <Button type="submit" disabled={lookup.isPending}>
            <Search size={16} />
            {lookup.isPending ? 'Searching…' : 'Search'}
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
                  disabled={register.isPending || !canContinueBasic}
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
                          setShowManualPopup(false);
                          setNotFound(false);
                          navigate(`/owner/check-in?userId=${data.user_id}`);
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
                <Button variant="secondary" onClick={() => navigate(`/owner/tenants/${profile.user_id}`)}>
                  View profile
                </Button>
                <Button
                  className="gap-1.5"
                  onClick={() => navigate(`/owner/check-in?userId=${profile.user_id}`)}
                >
                  <UserCheck size={16} />
                  Check in
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
