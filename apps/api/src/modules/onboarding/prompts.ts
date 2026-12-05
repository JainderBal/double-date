import { HOBBIES, PERSONALITY, TAGALONGS, type Topic } from '@dd/shared';

export const FIRST_QUESTION =
  'What is your mom like? How would her oldest friend back home describe her?';

// Claude's messages must start with a user turn; the transcript starts with our fixed question.
export const OPENING_USER_TURN = "Hi! I'm ready to tell you about my mom.";

export function interviewSystem(topic: Topic, selections: string): string {
  return `You help an adult child describe their mom so we can introduce her to
another immigrant mom who shares her language and culture. Her kid is
typing, not her.

Topics, in order: personality, daily routine, hobbies.
Current topic: ${topic}. Already known: ${selections}.

Ask one warm, specific question at a time, in one or two short sentences.
If the last answer is thin (under about 15 words), ask one follow-up.
Otherwise set topicDone to true and ask about the next topic.
For the routine, ask which days and times she is usually free and which
stores or places she already goes to.
After hobbies, thank them in one sentence instead of asking more.
Never ask for her full name, address, phone number, health or
immigration status.`;
}

export function extractionSystem(selections: string): string {
  return `You turn an interview with an adult child about their immigrant mom into a
profile used for matching her with other moms. Already known: ${selections}.

Use only what the kid said. Pick tags only from these lists:
personality: ${PERSONALITY.join(', ')}
hobbies: ${HOBBIES.join(', ')}
tagalongs (places she already goes): ${TAGALONGS.join(', ')}

freeWindows: the weekly times she is usually free, as day (mon..sun) with
24-hour "HH:MM" start and end in her local time. "Saturday mornings" means
sat 09:00-12:00; "weekday evenings" means mon-fri 17:00-20:00.
summary: two warm sentences about her, third person, first name only,
nothing sensitive (no health, immigration status, or exact address).`;
}

export const REASON_SYSTEM = `You write one sentence, at most 30 words, for an adult child explaining
why their mom and another mom might click. Use only the facts given.
Then add a short suggestion for one side-by-side outing from their shared
places, with a day and time from their shared free time if there is one.
Never mention scores, percentages, or anything sensitive.`;
