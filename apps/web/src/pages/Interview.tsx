import { TOPICS, type InterviewView } from '@dd/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Button, ErrorNote, Eyebrow, Halo, SendButton, Spinner, Textarea } from '../components/ui';
import { api } from '../lib/api';
import { useMe } from '../lib/hooks';

const TOPIC_LABEL = { personality: 'Her personality', routine: 'Her week', hobbies: 'What she loves' } as const;

/** Step 2: the AI asks about personality, then routine, then hobbies. */
export function Interview() {
  const me = useMe();
  const momId = me.data?.mom?.id;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const key = ['interview', momId];

  const transcript = useQuery({ queryKey: key, queryFn: () => api.interview(momId!), enabled: !!momId });

  const answer = useMutation({
    mutationFn: (t: string) => api.answer(momId!, t),
    onMutate: (t) => {
      qc.setQueryData<InterviewView>(key, (v) => v && { ...v, messages: [...v.messages, { role: 'user', content: t }] });
      setText('');
    },
    onSuccess: (r) =>
      qc.setQueryData<InterviewView>(key, (v) =>
        v && { ...v, topic: r.topic, done: r.done, messages: [...v.messages, { role: 'assistant', content: r.reply }] }),
    onError: (_e, t) => {
      setText(t);
      qc.invalidateQueries({ queryKey: key });
    },
  });

  const finish = useMutation({
    mutationFn: () => api.finish(momId!),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] });
      navigate('/explore', { replace: true });
    },
  });

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript.data?.messages.length, answer.isPending]);

  if (me.isPending) return <Spinner />;
  if (!me.data?.mom) return <Navigate to="/mom/new" replace />;
  if (me.data.mom.status === 'complete') return <Navigate to="/explore" replace />;

  const view = transcript.data;
  const step = view ? (view.done ? TOPICS.length : TOPICS.indexOf(view.topic as (typeof TOPICS)[number])) : 0;
  const name = me.data.mom.firstName;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) answer.mutate(text.trim());
  };

  return (
    <div className="mx-auto flex h-full max-w-md flex-col">
      <header className="stagger px-5 pb-3 pt-8">
        <Eyebrow>Step 2 of 2</Eyebrow>
        <h1 className="mt-1 font-display text-[34px] font-light leading-[1.05] tracking-[-0.03em]">Tell us about {name}</h1>
        <ol className="mt-4 grid grid-cols-3 gap-2">
          {TOPICS.map((t, i) => (
            <li key={t} className="text-xs">
              <span className="mb-1.5 block h-1 overflow-hidden rounded-full bg-ink/8">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-peach via-rose to-iris transition-[width] duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
                  style={{ width: i < step ? '100%' : i === step ? '45%' : '0%' }}
                />
              </span>
              <span className={`transition-colors duration-500 ${i === step ? 'text-ink' : 'text-muted'}`}>{TOPIC_LABEL[t]}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {transcript.isPending && <Spinner label="Opening the chat" />}
        {view?.messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[85%] animate-rise-sm whitespace-pre-wrap rounded-[22px] px-4 py-2.5 text-[15px] ${m.role === 'user' ? 'rounded-br-md bg-ink text-white' : 'glass rounded-bl-md'}`}>
              {m.content}
            </p>
          </div>
        ))}
        {answer.isPending && (
          <div className="flex animate-rise-sm items-center gap-2 text-sm text-muted">
            <Halo size={28}><span className="breathe block h-1.5 w-1.5 rounded-full bg-ink/60" /></Halo>
            Thinking…
          </div>
        )}
        <ErrorNote error={answer.error ?? transcript.error ?? finish.error} />
        <div ref={bottom} />
      </div>

      {view?.done ? (
        <div className="glass glass-strong mx-3 mb-3 animate-rise rounded-[28px] p-4">
          <p className="mb-3 text-sm text-muted">That's everything. The AI will turn this chat into {name}'s card and find her matches.</p>
          <Button className="w-full" onClick={() => finish.mutate()} disabled={finish.isPending}>
            {finish.isPending ? `Building ${name}'s card…` : `Finish ${name}'s profile`}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="glass glass-strong mx-3 mb-3 flex items-end gap-2 rounded-[28px] p-1.5 pl-2">
          <Textarea
            bare
            rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type like you'd text a friend…"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e);
            }}
          />
          <SendButton disabled={!text.trim() || answer.isPending || !view} />
        </form>
      )}
    </div>
  );
}
