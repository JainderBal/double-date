import type { Answer, QuestionView } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { ErrorNote, SendButton, Spinner, cx } from '../components/ui';
import { api } from '../lib/api';
import { useMe } from '../lib/hooks';

interface Done { q: QuestionView; said: string; answer: Answer; reply: string }
// What you've answered this visit, so leaving the tab and coming back keeps the conversation.
let log: Done[] = [];

/**
 * Get to know your mom, as a chat. The agent passes on questions other kids asked while looking for friends
 * for their moms. Tap Yes / No / Not sure, or type it in your own words. Every answer teaches the matchmaker
 * about her, and the kid who asked hears back.
 */
export function GetToKnow() {
  const me = useMe();
  const qc = useQueryClient();
  const questions = useQuery({ queryKey: ['questions'], queryFn: api.questions });
  const more = useMutation({ mutationFn: api.moreQuestions, onSuccess: (list) => qc.setQueryData(['questions'], list) });
  const [done, setDone] = useState<Done[]>(log);
  const [text, setText] = useState('');
  const triedMore = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  const current = questions.data?.[0];
  const answer = useMutation({
    mutationFn: (d: Done) => api.answerQuestion(d.q.id, d.answer, detailOf(d)),
    onSuccess: (_, d) => {
      log = [...log, d];
      setDone(log);
      qc.setQueryData<QuestionView[]>(['questions'], (l) => l?.filter((x) => x.id !== d.q.id));
      triedMore.current = false;
    },
  });

  // Run out, and the next ones are dealt from what other kids have asked about.
  useEffect(() => {
    if (questions.isSuccess && !current && !triedMore.current && !more.isPending) {
      triedMore.current = true;
      more.mutate();
    }
  }, [questions.isSuccess, current, more]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [done.length, current?.id, answer.isPending]);

  if (me.isPending) return <Spinner />;
  if (me.data?.mom?.status !== 'complete') return <Navigate to="/" replace />;
  const mom = me.data.mom.firstName;
  const kid = me.data.name.split(' ')[0];

  function reply(said: string, a?: Answer) {
    if (!current || answer.isPending) return;
    const ans = a ?? classify(said);
    answer.mutate({ q: current, said, answer: ans, reply: reaction(ans, current, mom, done.length) });
    setText('');
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim().length >= 2) reply(text.trim());
  };

  const loading = questions.isPending || (more.isPending && !current);
  // No entrance animation on the page itself: a transform there would pin the answer box to the page, not the screen.
  return (
    <div className="pt-4" style={{ animation: 'none' }}>
      <header className="mb-5">
        <p className="mb-1 text-[13px] text-muted">Get to know her</p>
        <h1 className="font-display text-[34px] font-light leading-[1.05] tracking-[-0.03em]">{mom}, a little better</h1>
      </header>

      <div className="space-y-2 pb-24">
        <Agent>
          Hi {kid}! Other kids are looking for friends for their moms, and they're asking about things I don't know about {mom} yet.
          Answer what you can. Each one helps her get found.
        </Agent>

        {done.map((d) => (
          <div key={d.q.id} className="space-y-2">
            <Agent who={d.q}>{d.q.question}</Agent>
            <Me>{d.said}</Me>
            <Agent>{d.reply}</Agent>
          </div>
        ))}

        {answer.isPending && answer.variables && (
          <div className="space-y-2">
            <Agent who={answer.variables.q}>{answer.variables.q.question}</Agent>
            <Me pending>{answer.variables.said}</Me>
          </div>
        )}

        {!answer.isPending && current && (
          <div key={current.id} className="space-y-2">
            <Agent who={current}>{current.question}</Agent>
            <div className="flex flex-wrap justify-end gap-2 pt-1" style={{ animation: 'dd-rise-sm .5s var(--ease-out-soft) .35s both' }}>
              {(['Yes', 'No', 'Not sure'] as const).map((label) => (
                <button
                  key={label} type="button" onClick={() => reply(label, label === 'Yes' ? 'yes' : label === 'No' ? 'no' : 'unsure')}
                  className={cx('rounded-full px-4 py-2 text-[14px] font-medium transition active:scale-95', label === 'Yes' ? 'bg-ink text-white' : 'glass text-ink/80')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && <Agent typing />}
        {questions.isSuccess && !current && !more.isPending && !answer.isPending && (
          <Agent>
            {done.length ? `That's everything for now. Thank you, ${kid}!` : `Nobody has asked about ${mom} yet.`} When another kid asks something new,
            I'll put it here and badge the tab.
            <button type="button" onClick={() => more.mutate()} className="mt-2 block rounded-full bg-ink px-3 py-1.5 text-[12.5px] font-medium text-white">Check for more</button>
          </Agent>
        )}
        <ErrorNote error={questions.error ?? more.error ?? answer.error} />
        <div ref={end} />
      </div>

      {current && (
        <form onSubmit={submit} className="fixed inset-x-0 bottom-4 z-10 mx-auto max-w-md px-4">
          <div className="glass glass-strong flex items-center gap-1 rounded-full p-1.5 pl-4">
            <input
              value={text} onChange={(e) => setText(e.target.value)} maxLength={140}
              placeholder="Or say it in your own words"
              className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/80"
            />
            <SendButton disabled={text.trim().length < 2 || answer.isPending} className="h-10 w-10" />
          </div>
        </form>
      )}
    </div>
  );
}

/** The agent's bubble, on the left. With `who`, it says which kid is asking and for whom. */
function Agent({ children, who, typing }: { children?: ReactNode; who?: QuestionView; typing?: boolean }) {
  return (
    <div className="flex animate-rise-sm items-end gap-2">
      <span className="pearl mb-1 block h-7 w-7 shrink-0 rounded-full" aria-hidden />
      <div className="glass glass-strong max-w-[82%] rounded-[22px] rounded-bl-md px-4 py-2.5 text-[15px] leading-snug">
        {who && (
          <p className="mb-1 text-[11.5px] text-muted">
            <span className="font-medium text-ink/70">{who.askerName.split(' ')[0]}</span> is finding a friend for {who.askerMomFirstName}
          </p>
        )}
        {typing ? <span className="breathe block h-2 w-8 rounded-full bg-ink/30" aria-label="Thinking" /> : children}
      </div>
    </div>
  );
}

function Me({ children, pending }: { children: ReactNode; pending?: boolean }) {
  return (
    <div className="flex animate-rise-sm justify-end">
      <div className={cx('max-w-[78%] rounded-[22px] rounded-br-md bg-gradient-to-br from-[#AE87AA] to-[#997791] px-4 py-2.5 text-[15px] leading-snug text-white', pending && 'opacity-60')}>
        {children}
      </div>
    </div>
  );
}

/** Reads a typed answer: "nah, not her thing" is a no, "maybe?" is not sure, anything else is a yes with details. */
export function classify(text: string): Answer {
  const t = text.trim().toLowerCase();
  if (/(not sure|maybe|idk|i don'?t know|no idea|unsure|not certain|hmm)/.test(t)) return 'unsure';
  if (/^(no|nope|nah|never|not really|not at all|she doesn'?t|she does not|she isn'?t|she is not|she hates)\b/.test(t)) return 'no';
  return 'yes';
}

/** What gets sent as the answer's detail: your words, unless all you said was "yes". */
function detailOf(d: Done) {
  const t = d.said.trim();
  return d.answer === 'yes' && !/^(yes|yeah|yep|yup|sure|definitely|of course)[.!]*$/i.test(t) ? t.slice(0, 140) : undefined;
}

function reaction(a: Answer, q: QuestionView, mom: string, n: number): string {
  const asker = q.askerName.split(' ')[0];
  const next = n % 2 ? 'Next one:' : "Here's another.";
  if (a === 'yes') return `Love that! I'll let ${asker} know ${mom} might be a great fit for ${q.askerMomFirstName}. ${next}`;
  if (a === 'no') return `Good to know. I'll keep that in mind for ${mom}. ${next}`;
  return `No problem. Maybe ask ${mom} next time you talk! ${next}`;
}
