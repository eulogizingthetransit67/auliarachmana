import { Q, T } from './_helpers.mjs';
import { more, grammarLessons, vocabLessons } from './_eng-more1.mjs';
import { genre, argue, passages as P2 } from './_eng-more2.mjs';
import { tka, passages as P4 } from './_eng-tka.mjs';
const S = { id: 'eng', name: 'General English', lang: 'en', note: 'High school. (Adv.) marks English Lanjut', topics: [

{ id: 'grammar', name: 'Grammar', lessons: [
{ id: 'tenses', name: 'Tenses', skills: {
  present: ['present simple, continuous and perfect', 'Look for time words. "Every day" → simple, "now" → continuous, "since / for / just / already" → perfect.'],
  past: ['past simple, continuous and past perfect', 'Finished time (yesterday, in 2019) → past simple. A longer action in progress → past continuous. The earlier of two past events → past perfect.'],
  future: ['talking about the future', 'Decision made now → will. Plan or visible evidence → be going to. Fixed arrangement → present continuous.'] },
 q: [
  Q('present', 'My sister ______ in Bandung since 2021.', ['has lived', ['lives','"Since 2021" links the past to now, so use the present perfect.'], 'lived', 'is living'], '"Since" + a starting point takes the present perfect.'),
  Q('past', 'I ______ dinner when the electricity went out.', ['was cooking', ['cooked','The cooking was in progress when something interrupted it.'], 'have cooked', 'am cooking'], 'Past continuous for the longer action, past simple for the interruption.'),
  Q('past', 'When we got to the station, the train ______, so we had to wait an hour for the next one.', ['had already left', ['has already left','Both events are in the past; the earlier one takes the past perfect.'], 'already leaves', 'was already leaving'], 'The train left before we arrived: past perfect.', { d: 2 }),
  Q('future', '"The phone is ringing." "OK, I ______ it."', ['\'ll answer', ['\'m going to answer','The speaker decides at this moment; there was no earlier plan.'], 'answer', 'answered'], 'Use "will" for a decision made at the moment of speaking.'),
  Q('future', 'Look at those dark clouds! It ______.', ['is going to rain', 'rains', ['will have rained','There is visible evidence for something about to happen.'], 'has rained'], 'We use "be going to" when we can see evidence for a prediction.'),
  T('past', 'Type the correct form of the verb in brackets: Last night we ______ (see) a brilliant film.', ['saw'], '"Last night" is a finished time, so use the past simple. "See" is irregular: see – saw – seen.'),
 ]},
{ id: 'cond', name: 'Conditionals and wishes', skills: {
  real: ['zero and first conditionals', 'After "if" use the present, even for the future. "Will" goes in the other half of the sentence.'],
  unreal: ['second and third conditionals, and wishes', 'Unreal now: if + past, would + verb. Unreal past: if + had + V3, would have + V3. "Wish" moves the tense one step back.'] },
 q: [
  Q('real', 'If it ______ tomorrow, we will move the party indoors.', ['rains', ['will rain','Do not use "will" straight after "if" in this kind of sentence.'], 'rained', 'would rain'], 'First conditional: if + present simple, will + verb.'),
  Q('unreal', 'If I ______ you, I would apologise to her.', ['were', 'am', 'had been', ['will be','This is imaginary advice, so use the past form.']], 'Second conditional for advice: "If I were you, I would…".'),
  Q('unreal', 'If they had left earlier, they ______ the flight.', ['would have caught', ['would catch','The situation is in the past, so use would have + V3.'], 'will catch', 'had caught'], 'Third conditional: if + had + V3, would have + V3.', { d: 2 }),
  Q('unreal', 'I wish I ______ more time to read, but I am always busy.', ['had', 'have', ['had had','That would be a wish about the past. "I am always busy" is about now.'], 'would have had'], 'For a wish about the present, use the past simple after "wish".', { d: 2 }),
  Q('real', 'Plants die if they ______ enough water.', ['don\'t get', 'won\'t get', 'didn\'t get', 'wouldn\'t get'], 'Zero conditional for facts: present simple in both halves.'),
 ]},
{ id: 'passive', name: 'Passive voice and reported speech', skills: {
  passive: ['forming the passive', 'Passive = be + V3. Put "be" in the same tense as the active verb.'],
  report: ['reporting statements, questions and commands', 'Move the tense one step back, change pronouns and time words, and use normal word order in reported questions.'] },
 q: [
  Q('passive', 'The school library ______ by hundreds of students every week.', ['is visited', ['visits','The library does not visit anyone. It receives the action.'], 'is visiting', 'has visited'], 'Present simple passive: is + visited.'),
  Q('passive', 'Choose the correct passive form: "They are repairing the bridge."', ['The bridge is being repaired.', ['The bridge is repaired.','The active verb is continuous, so the passive needs "being".'], 'The bridge has been repaired.', 'The bridge was being repaired.'], 'Present continuous passive: is/are + being + V3.', { d: 2 }),
  Q('report', '"I am tired," Rani said. → Rani said that ______.', ['she was tired', ['I was tired','Change the pronoun: "I" is Rani.'], 'she is being tired', 'she had tired'], 'am → was, I → she.'),
  Q('report', '"Where do you live?" the officer asked me. → The officer asked me ______.', ['where I lived', ['where did I live','Reported questions use statement word order without "did".'], 'where do I live', 'where I live in'], 'Reported question: question word + subject + verb, with the tense moved back.', { d: 2 }),
  Q('report', '"Don\'t touch the wire," the technician told us. → The technician told us ______.', ['not to touch the wire', ['don\'t touch the wire','Use not + to + verb to report a negative command.'], 'to not touching the wire', 'that we don\'t touch the wire'], 'Reported commands use (not) to + verb.'),
 ]},
{ id: 'sva', name: 'Agreement, articles and quantifiers', skills: {
  agree: ['subject-verb agreement', 'Find the real subject and ignore the words between it and the verb. Each, every and everyone are singular.'],
  article: ['using a, an, the and no article', 'First mention or one of many: a/an. Known or unique: the. General plural or uncountable: no article.'],
  quant: ['using quantifiers', 'Countable: many, few, a few. Uncountable: much, little, a little. "Few/little" is negative; "a few/a little" is positive.'] },
 q: [
  Q('agree', 'Each of the students ______ a different project.', ['has', ['have','The subject is "each", which is singular.'], 'are having', 'were'], '"Each" always takes a singular verb.'),
  Q('agree', 'The news about the scholarships ______ very encouraging.', ['is', ['are','"News" ends in -s but is uncountable and singular.'], 'were', 'have been'], '"News" takes a singular verb.'),
  Q('article', 'She wants to be ______ engineer because she loves solving problems.', ['an', 'a', 'the', ['(no article)','A singular job needs an article in English.']], 'Use a/an with jobs; "engineer" begins with a vowel sound.'),
  Q('article', '______ sun rises in the east.', ['The', 'A', 'An', '(No article)'], 'There is only one sun in our sky, so it takes "the".'),
  Q('quant', 'We still have ______ time before the exam, so let\'s review one more chapter.', ['a little', ['little','"Little" means almost none, but the speaker has enough time to review.'], 'a few', 'many'], '"Time" is uncountable here and the meaning is positive.', { d: 2 }),
 ]},
{ id: 'clauses', name: 'Relative clauses, gerunds and infinitives', skills: {
  relative: ['using relative pronouns', 'who for people, which for things, whose for possession, where for places. Do not repeat the pronoun: "the book that I bought it" is wrong.'],
  gerund: ['choosing gerund or infinitive', 'Learn verbs in groups: enjoy, avoid, finish, suggest + -ing; want, decide, hope, promise + to. After a preposition, always use -ing.'] },
 q: [
  Q('relative', 'The boy ______ bicycle was stolen has reported it to the police.', ['whose', ['who','The bicycle belongs to the boy, so use the possessive.'], 'which', 'whom'], '"Whose" shows possession.'),
  Q('relative', 'Yogyakarta, ______ is famous for its art, attracts many visitors.', ['which', ['that','"That" is not used in clauses between commas.'], 'where', 'who'], 'A non-defining clause about a place as a thing uses "which".', { d: 2 }),
  Q('gerund', 'They avoided ______ about the accident.', ['talking', 'to talk', 'talk', 'talked'], '"Avoid" is followed by -ing.'),
  Q('gerund', 'He decided ______ a gap year before university.', ['to take', 'taking', 'take', 'for taking'], '"Decide" is followed by to + verb.'),
  Q('gerund', 'I am looking forward to ______ you next week.', ['meeting', ['meet','Here "to" is a preposition, so it is followed by -ing.'], 'met', 'be meeting'], '"Look forward to" + -ing.', { d: 2 }),
 ]}
]},

{ id: 'vocab', name: 'Vocabulary and expressions', lessons: [
{ id: 'colloc', name: 'Word choice, collocations and phrasal verbs', skills: {
  colloc: ['using natural word partnerships', 'Record words in pairs (make a decision, do homework, heavy rain) instead of single words.'],
  phrasal: ['understanding phrasal verbs', 'The particle changes the meaning. Learn each phrasal verb inside a full sentence of your own.'],
  form: ['choosing the right word form', 'Check the slot: before a noun → adjective, after a verb → adverb, after an article → noun.'] },
 q: [
  Q('colloc', 'We need to ______ a decision before Friday.', ['make', ['do','The natural partner of "decision" is "make".'], 'give', 'create'], 'The collocation is "make a decision".'),
  Q('colloc', 'There was ______ rain last night, so the road is flooded.', ['heavy', ['strong','We say strong wind but heavy rain.'], 'big', 'hard'], '"Heavy rain" is the natural collocation.'),
  Q('phrasal', 'The match was ______ because of the storm. It will be played next week.', ['put off', ['called off','That means cancelled, but the match will still be played.'], 'put on', 'taken off'], '"Put off" means postponed.', { d: 2 }),
  Q('phrasal', 'She ______ her grandmother; they have the same smile and the same temper.', ['takes after', 'looks after', 'takes over', 'looks for'], '"Take after" means to resemble an older relative.', { d: 2 }),
  Q('form', 'He explained the rules very ______.', ['clearly', ['clear','This word describes the verb "explained", so an adverb is needed.'], 'clarity', 'clearness'], 'An adverb modifies the verb.'),
  T('form', 'Type the correct form of the word in brackets: Air ______ (pollute) is a serious problem in big cities.', ['pollution'], 'After "Air" we need a noun: pollution.'),
 ]},
{ id: 'express', name: 'Everyday expressions', skills: {
  respond: ['responding naturally in conversation', 'Ask what the speaker is doing: offering, asking, complaining, inviting? Then answer that, not just the words.'],
  register: ['choosing the right level of politeness', 'Longer, less direct requests ("Would you mind…", "I was wondering if…") are more polite. Match the relationship.'] },
 q: [
  Q('respond', '"Would you mind opening the window?" — "______"', ['Not at all.', ['Yes, please.','Literally this means "Yes, I would mind". To agree, say "Not at all".'], 'You\'re welcome.', 'Yes, I would like to.'], '"Would you mind" asks if it is a problem, so "Not at all" means you will do it.', { d: 2 }),
  Q('respond', '"I failed my driving test again." — "______"', ['I\'m sorry to hear that. Better luck next time!', 'Congratulations!', ['Never mind, thank you.','This is what you say when you no longer need help.'], 'It serves you right, please.'], 'Bad news calls for sympathy and encouragement.'),
  Q('register', 'You are writing an email to a teacher you do not know well. Which request is the most suitable?', ['I was wondering if you could send me the reading list.', 'Send me the reading list, please.', 'I want the reading list now.', ['Can you shoot me the reading list?','"Shoot me" is informal and suits friends.']], 'An indirect question is polite and suitable for a formal email.'),
  Q('respond', '"How about going to the museum on Saturday?" — "______"', ['That sounds great. What time?', 'I went there by bus.', 'It is about history.', 'Yes, I am.'], '"How about…" is a suggestion, so accept or refuse it.'),
  Q('respond', 'A: "I think school uniforms save time in the morning."\nB: "______ They also make everyone feel equal."', ['I couldn\'t agree more.', ['I don\'t agree at all.','B adds another advantage, so B is on the same side.'], 'I\'m afraid not.', 'I have no idea.'], '"I couldn\'t agree more" means complete agreement.', { d: 2 }),
 ]}
]},

{ id: 'reading', name: 'Reading', lessons: [
{ id: 'short', name: 'Short texts: announcement, report and narrative', skills: {
  detail: ['finding specific information', 'Underline the key word in the question, scan for it or its synonym, then read that whole sentence.'],
  gist: ['understanding main idea and purpose', 'Ask why the writer wrote this. The first and last sentences usually help most.'],
  infer: ['reading between the lines and guessing words', 'Use the sentences before and after. The answer needs a clue in the text, not only your own opinion.'] },
 q: [
  Q('gist', 'What is the purpose of the announcement?', ['To tell students about a change to a club meeting', 'To invite new members to join the library', ['To cancel the photography club','The meeting has moved; it has not been cancelled.'], 'To advertise cameras for sale'], 'The first sentence gives the change of time and place.', { p: 'club' }),
  Q('detail', 'What should members bring to the meeting?', ['Three printed photographs', ['A camera','The notice says that cameras are not needed.'], 'A permission letter', 'Thirty thousand rupiah'], '"Please bring three printed photos."', { p: 'club' }),
  Q('detail', 'According to the report, why do hornbills matter to the forest?', ['They spread the seeds of the trees whose fruit they eat.', 'They protect trees from insects.', ['They make holes in dead trees.','They nest in holes in living trees; this is not described as helpful to the forest.'], 'They warn other animals of danger.'], 'The text says that they carry seeds far from the parent tree.', { p: 'hornbill' }),
  Q('infer', 'The word "vulnerable" in the last paragraph is closest in meaning to …', ['easily harmed', 'well protected', 'very large', 'hard to find'], 'The text explains that the family can starve if the male is killed, so the word means easily harmed.', { p: 'hornbill', d: 2 }),
  Q('gist', 'What is the report mainly about?', ['The life of hornbills and their role in the forest', ['How hunters catch hornbills','Hunting is mentioned only at the end.'], 'Why forests in Asia are disappearing', 'How to keep a hornbill as a pet'], 'It covers appearance, diet, nesting and importance.', { p: 'hornbill' }),
  Q('infer', 'How did Dimas most likely feel at the end of the story?', ['Relieved and a little embarrassed', 'Angry with his grandfather', ['Frightened of the river','He was afraid earlier, but by the end he is laughing.'], 'Bored with fishing'], 'His face is hot (embarrassment), but he laughs once he knows there is no danger (relief).', { p: 'river', d: 2 }),
  Q('detail', 'What was the "crocodile" that Dimas saw?', ['A floating log', 'A fishing boat', 'His grandfather\'s net', 'A large fish'], 'Grandfather pushes the log with his paddle.', { p: 'river' }),
 ]}
]},
],
passages: {
 club: { title: 'Notice: Photography Club', text: `This week's Photography Club meeting has moved from Wednesday to **Friday at 3.30 p.m.** We will meet in the library, not in Room 12, because the room is being painted.\n\nPlease bring three printed photos that you took this month. You do not need your camera. New members are welcome and there is no fee.\n\nNadia, club secretary` },
 hornbill: { title: 'Hornbills', text: `Hornbills are large birds found in the forests of Africa and Asia. They are easy to recognise by their long, curved bills. Many species also have a hard growth, called a casque, on top of the bill.\n\nHornbills eat mostly fruit. After eating, they fly long distances and drop the seeds far from the parent tree. For this reason, some scientists call them the farmers of the forest.\n\nTheir nesting habits are unusual. The female enters a hole in a living tree and closes the entrance with mud, leaving only a narrow opening. For weeks the male brings food to her and the chicks through this gap. This makes the family **vulnerable**: if the male is killed by hunters, the female and chicks may starve.` },
 river: { title: 'The Crocodile', text: `Dimas had never been fishing before, and he had not slept well. His cousins had told him stories about the river all evening.\n\nThe water was grey and still when Grandfather pushed the boat away from the bank. For an hour nothing happened. Then Dimas saw it: something long and dark, drifting slowly towards them.\n\n"Crocodile!" he shouted, and dropped his rod into the water.\n\nGrandfather did not even stand up. He reached out with his paddle and gently pushed the thing away. It rolled over and showed a row of pale mushrooms.\n\n"In fifty years," he said, "I have never seen a log bite anyone."\n\nDimas felt his face grow hot. Then he began to laugh, and he could not stop.` } }
};

// Added later. New questions always go to the END of a lesson, because question ids are positions.
Object.assign(S.passages, P2, P4);
for (const t of S.topics) for (const l of t.lessons) l.q.push(...(more[`${t.id}.${l.id}`] || []));
S.topics.find(t => t.id === 'grammar').lessons.push(...grammarLessons);
S.topics.find(t => t.id === 'vocab').lessons.push(...vocabLessons);
S.topics.push(genre, argue, tka);
export default S;
