import { COUNTRIES, ENGLISH_LEVELS, type CreateMomInput } from '@dd/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Button, ErrorNote, Eyebrow, Field, Input, Select, Spinner } from '../components/ui';
import { api } from '../lib/api';
import { useMe } from '../lib/hooks';

const LANGUAGES = [
  'Punjabi', 'Hindi', 'Gujarati', 'Urdu', 'Bengali', 'Tamil', 'Telugu', 'Malayalam', 'Marathi', 'Korean', 'Mandarin',
  'Cantonese', 'Vietnamese', 'Tagalog', 'Spanish', 'Portuguese', 'Arabic', 'Farsi', 'Russian', 'Japanese',
];
const ENGLISH_LABEL: Record<(typeof ENGLISH_LEVELS)[number], string> = {
  none: 'Very little', some: 'Gets by', fluent: 'Comfortable',
};

/** The selections half of onboarding. The interview handles personality, routine and hobbies. */
export function MomSetup() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', firstLanguage: '', otherLanguages: '', englishLevel: 'some' as CreateMomInput['englishLevel'],
    country: 'IN', community: '', zip: '',
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = useMutation({
    mutationFn: () =>
      api.createMom({
        ...form,
        otherLanguages: form.otherLanguages.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
      navigate('/interview');
    },
  });

  if (me.isPending) return <Spinner />;
  if (me.data?.mom) return <Navigate to="/" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate();
  };

  return (
    <div className="stagger mx-auto max-w-md px-5 pb-10 pt-10">
      <Eyebrow>Step 1 of 2</Eyebrow>
      <h1 className="mt-1 font-display text-[34px] font-light leading-[1.05] tracking-[-0.03em]">Tell us about your mom</h1>
      <p className="mt-2 text-[15px] text-muted">Language and culture count for most of a match, so start there.</p>

      <form onSubmit={submit} className="glass mt-6 space-y-4 rounded-[28px] p-5">
        <Field label="Her first name" hint="First name only. Other kids see this.">
          <Input required maxLength={40} value={form.firstName} onChange={set('firstName')} placeholder="Harpreet" />
        </Field>
        <Field label="Language she's most at home in">
          <Input required list="langs" value={form.firstLanguage} onChange={set('firstLanguage')} placeholder="Punjabi" />
          <datalist id="langs">{LANGUAGES.map((l) => <option key={l} value={l} />)}</datalist>
        </Field>
        <Field label="Other languages she speaks" hint="Comma separated, optional">
          <Input value={form.otherLanguages} onChange={set('otherLanguages')} placeholder="Hindi, Urdu" />
        </Field>
        <Field label="Her English">
          <div className="grid grid-cols-3 gap-2">
            {ENGLISH_LEVELS.map((lvl) => (
              <button
                type="button" key={lvl} onClick={() => setForm((f) => ({ ...f, englishLevel: lvl }))}
                className={`rounded-2xl border px-2 py-2.5 text-sm transition duration-300 active:scale-95 ${form.englishLevel === lvl ? 'border-ink bg-ink text-white' : 'border-white/80 bg-white/55 hover:bg-white'}`}
              >
                {ENGLISH_LABEL[lvl]}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Where she grew up">
            <Select value={form.country} onChange={set('country')}>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Home ZIP">
            <Input required inputMode="numeric" pattern="\d{5}" maxLength={5} value={form.zip} onChange={set('zip')} placeholder="94536" />
          </Field>
        </div>
        <Field label="Community" hint="Optional: region, faith or group, e.g. Sikh, Jalisco, Tamil">
          <Input maxLength={60} value={form.community} onChange={set('community')} />
        </Field>
        <ErrorNote error={create.error} />
        <Button className="w-full" disabled={create.isPending}>{create.isPending ? 'Starting the chat…' : 'Next: a quick chat about her'}</Button>
      </form>
    </div>
  );
}
