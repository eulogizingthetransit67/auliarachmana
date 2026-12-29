import { Q, T } from './_helpers.mjs';
import { add67, passages } from './_tag67.mjs';
const K = { fixed: 1 };
const tfng = (q, a, x, p, why, d = 2) => Q('tfng', 'Do the following statement and the information in the passage agree?\n\n**' + q + '**', ['True','False','Not Given'], x, { ...K, a: { T: 0, F: 1, N: 2 }[a], p, d, w: why });
const ynng = (q, a, x, p, why, d = 2) => Q('ynng', 'Does the following statement agree with the views of the writer?\n\n**' + q + '**', ['Yes','No','Not Given'], x, { ...K, a: { T: 0, F: 1, N: 2 }[a], p, d, w: why });
const heads = (list) => (par, right, x, p) => Q('head', `Choose the correct heading for **Paragraph ${par}**.`, list, x, { ...K, a: right, p, d: 2 });
const H1 = heads(['A crop that fed a kingdom of temples', 'Water shared by agreement', 'The cost of growing more, faster', 'Old methods, measured by new tools', 'Why tourists prefer the hills', 'A disease that ended a tradition']);
const H2 = heads(['Listening without ears', 'A quiet place that is not quiet', 'How a recording is made', 'What damage sounds like', 'Bringing animals back with sound', 'The limits of a promising idea', 'A new law against noise']);
const H3 = heads(['Boredom as a modern invention', 'An experiment with a dull task', 'Not every empty minute is useful', 'What the restless mind is doing', 'Advice for employers and schools', 'Why children are never bored']);
const lim = n => `Complete the sentence with **${n}** from the passage.`;

const S = { id: 'ier', name: 'IELTS Reading', lang: 'en', note: 'Academic-style passages, sorted by question type', topics: [
{ id: 'types', name: 'Question types', lessons: [
{ id: 'tfng', name: 'True / False / Not Given and Yes / No / Not Given', skills: {
  tfng: ['deciding True, False or Not Given', 'False means the passage says the opposite. Not Given means it neither confirms nor denies. Point to the line; if there is no line, it is Not Given.'],
  ynng: ['recognising the writer\'s views (Yes / No / Not Given)', 'Look for opinion language (should, overstated, surely). Separate what the writer believes from what other people are reported to believe.'] },
 q: [
  tfng('Planting dates are agreed at meetings held in water temples.', 'T', 'Paragraph B: representatives meet at water temples, "where priests and farmers together fix the dates".', 'subak'),
  tfng('Fields that rest at the same time help farmers to control pests.', 'T', 'Paragraph B: when a whole hillside is dry at once, rats and insects have nowhere to go.', 'subak'),
  tfng('The new rice varieties introduced in the 1970s produced smaller harvests from the first season.', 'F', 'Paragraph C: "At first, harvests rose." The trouble came later.', 'subak', { 0: 'The passage says harvests rose at first, which is the opposite.', 2: 'The passage does discuss the first harvests: they rose.' }),
  tfng('Lansing\'s computer model was paid for by the Indonesian government.', 'N', 'The passage describes the model and its result but says nothing about who paid for it.', 'subak', { 1: 'Nothing in the passage contradicts this. The funding is simply not mentioned.' }),
  tfng('Healthy coral reefs are silent places.', 'F', 'Paragraph A calls a healthy reef "one of the noisiest places in the sea".', 'reef'),
  tfng('Young fish use sound to help them choose where to settle.', 'T', 'Paragraph B: larvae "swim towards the crackle of a living reef".', 'reef'),
  tfng('The loudspeaker experiment was carried out on reefs in Indonesia.', 'N', 'The passage says only that it took place on "patches of dead coral". No country is given.', 'reef', { 0: 'No location is mentioned in the passage.', 1: 'The passage does not name another country, so you cannot call it false.' }, 3),
  ynng('Boredom is a sign that a person lacks imagination.', 'F', 'The writer calls this old accusation "unfair" in paragraph A.', 'bored', { 0: 'This is a view the writer reports and then rejects.' }),
  ynng('Giving bored people a phone removes a chance to think.', 'T', 'Paragraph C: reaching for a phone "ends the search before it has begun".', 'bored'),
  ynng('Adults are bored more often than teenagers are.', 'N', 'The writer never compares adults with teenagers.', 'bored'),
 ]},
{ id: 'headings', name: 'Matching headings', skills: {
  head: ['matching headings to paragraphs', 'Read the first and last sentences, then name the paragraph\'s topic in your own words before you look at the list. Beware of headings that match one detail only.'] },
 q: [
  H1('B', 1, 'The paragraph explains how temples and farmers\' groups share water by an agreed calendar.', 'subak'),
  H1('C', 2, 'Official pressure to plant continuously led to pests, water shortages and heavy spending on chemicals.', 'subak'),
  H1('D', 3, 'A computer model tested the traditional system and showed that it worked nearly as well as possible.', 'subak'),
  H2('A', 1, 'The paragraph overturns the idea that the sea is silent by listing the sounds of a reef.', 'reef'),
  H2('C', 3, 'It describes how the soundscape changes after bleaching: quieter and less varied.', 'reef'),
  H2('D', 4, 'It reports an experiment in which played recordings attracted fish back to dead coral.', 'reef'),
  H2('E', 5, 'It warns that sound cannot fix warming water and works only alongside other measures.', 'reef'),
  H3('B', 1, 'It describes a study in which people copied phone numbers before a creative task.', 'bored'),
  H3('C', 3, 'It explains the mental process: attention turns inward and searches for something more interesting.', 'bored'),
  H3('D', 2, 'It sets limits on the claim: long-lasting boredom is linked to harm.', 'bored'),
 ]},
{ id: 'complete', name: 'Sentence and summary completion', skills: {
  gap: ['completing sentences with words from the passage', 'Predict the word type first (noun, number, adjective). Copy the word exactly as it appears and respect the word limit.'] },
 q: [
  T('gap', lim('ONE WORD') + '\n\nA group of Balinese farmers who share one water source is called a ______.', ['subak'], 'Paragraph A defines the term.', { p: 'subak' }),
  T('gap', lim('ONE WORD') + '\n\nWhen every farmer planted without a break, fields were attacked by brown planthoppers and ______.', ['rats'], 'Paragraph C: "Brown planthoppers and rats moved from one green field to the next."', { p: 'subak', d: 2 }),
  T('gap', lim('ONE WORD AND/OR A NUMBER') + '\n\nThe computer model included ______ groups of farmers.', ['172'], 'Paragraph D: "a model of 172 subaks".', { p: 'subak' }),
  T('gap', lim('ONE WORD') + '\n\nThe crackling noise on a reef is produced mainly by snapping ______.', ['shrimp', 'shrimps'], 'Paragraph A: "Snapping shrimp produce a constant crackle".', { p: 'reef' }),
  T('gap', lim('ONE WORD') + '\n\nMicrophones placed under water are known as ______.', ['hydrophones', 'hydrophone'], 'Paragraph C introduces the term.', { p: 'reef' }),
  T('gap', lim('NO MORE THAN TWO WORDS') + '\n\nIn the first task, volunteers copied numbers from a ______.', ['telephone directory', 'directory'], 'Paragraph B: "copy numbers from a telephone directory".', { p: 'bored' }),
  T('gap', lim('ONE WORD') + '\n\nIn the creative task, volunteers had to think of uses for plastic ______.', ['cups'], 'Paragraph B: "as many uses as possible for a pair of plastic cups".', { p: 'bored' }),
 ]},
{ id: 'mcq', name: 'Multiple choice and matching information', skills: {
  mcq: ['answering multiple-choice questions', 'Every option will use words from the passage. Choose by meaning, and check that nothing in the option goes further than the text.'],
  info: ['finding which paragraph contains information', 'Work out what kind of information is wanted (a reason, a figure, an example) and skim for that, not for the same words.'] },
 q: [
  Q('mcq', 'According to the passage, why did harvests fall after the first years of the new farming programme?', ['Continuous planting allowed pests to spread.', ['The new rice varieties needed no water.','The passage says that water ran short, not that it was unnecessary.'], 'Farmers refused to use chemicals.', 'The temples closed the canals as a protest.'], 'Paragraph C: with no shared resting period, pests moved from field to field.', { p: 'subak', d: 2 }),
  Q('mcq', 'What did the computer model show about the temple schedule?', ['It came close to the best possible balance of water and pests.', 'It could be improved by planting all year.', ['It worked only because of heavy rainfall.','Rainfall is not given as the reason.'], 'It was less effective than the government programme.'], 'Paragraph D: the schedule "came close to the best that could be achieved".', { p: 'subak', d: 2 }),
  Q('mcq', 'What happened on the patches of dead coral where reef sounds were played?', ['Twice as many fish arrived as on silent patches.', ['The coral began to grow again within weeks.','Paragraph E says that sound cannot make coral grow.'], 'Only one species of fish returned.', 'Fish arrived but left within a day.'], 'Paragraph D: "twice as many fish" as on patches without sound.', { p: 'reef' }),
  Q('mcq', 'What is the writer\'s main point in the final paragraph about reefs?', ['Sound may help recovery, but only if the causes of damage are also dealt with.', 'Sound experiments should be stopped.', 'Reefs will recover without human help.', ['Loudspeakers are too expensive to use widely.','Cost is never mentioned.']], 'Paragraph E: a loudspeaker can invite fish back but cannot cool the water.', { p: 'reef', d: 2 }),
  Q('info', 'Which paragraph contains **a warning that boredom can be harmful**?', ['Paragraph A','Paragraph B','Paragraph C','Paragraph D'], 'Paragraph D links frequent, long-lasting boredom with overeating and risky behaviour.', { p: 'bored', ...K, a: 3 }),
  Q('info', 'Which paragraph contains **an explanation of how scientists use recordings to judge a reef\'s health**?', ['Paragraph A','Paragraph B','Paragraph C','Paragraph D','Paragraph E'], 'Paragraph C explains that hydrophones record a reef and that the mix of sounds shows its condition.', { p: 'reef', ...K, a: 2 }),
  Q('mcq', 'What did the reading group in the boredom study show?', ['A more passive dull task led to even more ideas.', ['Reading improves vocabulary more than writing does.','Vocabulary was not measured.'], 'People who read are never bored.', 'Reading numbers aloud is more enjoyable than copying them.'], 'Paragraph B: the group that only read the numbers did better still, because the task was more passive.', { p: 'bored', d: 3 }),
 ]}
]}],
passages: {
 subak: { title: 'The Temples That Manage Water', text: `**A** For about a thousand years, farmers on the volcanic slopes of Bali have grown rice on terraces cut into the hills. The water that feeds these terraces comes from crater lakes and rivers, and passes through tunnels and canals from one farmer's land to the next. All the farmers who take water from the same source belong to a group called a *subak*. Each has one vote, whatever the size of the farm.

**B** Because those upstream could easily take more than their share, the system depends on cooperation. Representatives of the subaks meet at water temples, where priests and farmers together fix the dates on which each group will flood, plant and rest its fields. The calendar does more than share out water. When a whole hillside is harvested and left dry at the same time, rats and insects have no food and nowhere to go, and their numbers fall. Farmers downstream, who need water, and farmers upstream, who fear pests, both gain from keeping to the plan.

**C** In the 1970s, officials encouraged Balinese farmers to plant new, fast-growing varieties of rice as often as they could, and to ignore the temple calendar. At first, harvests rose. Within a few years, however, the results were alarming. With no shared resting period, brown planthoppers and rats moved from one green field to the next. Water ran short because everyone wanted it at once. Farmers spent more and more on chemicals, and still lost much of their crop.

**D** The anthropologist Stephen Lansing, who had been studying the temples, suspected that they were doing practical work that outsiders had mistaken for ritual alone. Together with the ecologist James Kremer, he built a computer model of 172 subaks along two rivers, and tested different ways of coordinating them. When every subak acted alone, pests spread; when all planted on the same day, water ran out. The pattern that gave the best harvests closely matched the network of temples. The traditional schedule, in other words, came close to the best that could be achieved. By the end of the 1980s officials had dropped their objections, and in 2012 UNESCO added the subak landscape to its World Heritage List.` },
 reef: { title: 'The Sound of a Living Reef', text: `**A** Divers often describe the sea as silent, but this says more about human ears than about the sea. A healthy coral reef is one of the noisiest places in the sea. Snapping shrimp produce a constant crackle, like fat in a frying pan, by closing their claws so fast that a bubble forms and collapses. Fish grunt, whoop and purr to defend their territory or attract a mate. Together these sounds can be detected several kilometres away.

**B** For some animals, the noise is a signpost. Most reef fish spend their first weeks as larvae in the open ocean, where there is more to eat and less to fear. When the time comes to settle, they must find a reef, often in the dark. Experiments have shown that many of them swim towards the crackle of a living reef, and that they prefer the sound of a healthy reef to that of a damaged one.

**C** This makes sound useful to scientists too. By leaving underwater microphones, or hydrophones, on the seabed, researchers can follow a reef day and night without disturbing it. A reef that has been damaged by bleaching becomes quieter, and the mix of sounds becomes less varied as species disappear. Computers can now be trained to tell a healthy reef from a poor one after hearing recordings only a minute long.

**D** If silence keeps young fish away, could noise bring them back? One team placed loudspeakers on patches of dead coral and played recordings of a healthy reef for forty days. Twice as many fish arrived on these patches as on similar patches without sound, and they stayed. The number of species was higher too, and included fish that eat seaweed and so clear space in which new coral can grow.

**E** The researchers are careful not to claim too much. A loudspeaker can invite fish back, but it cannot cool the water or make a dead coral grow. If the seas continue to warm, a reef that has been filled with fish may simply bleach again. Sound, they suggest, is best seen as one tool among several, to be used where fishing is controlled and the water is clean, while the larger problem is dealt with elsewhere.` },
 bored: { title: 'In Defence of Boredom', text: `**A** "Only boring people get bored," parents have told their children for generations. The accusation is unfair. Boredom is not a fault of character but a signal, much like hunger: it tells us that what we are doing no longer satisfies us, and pushes us to look for something that will. The question is not how to avoid the signal but what we do when it arrives.

**B** Psychologists at a British university tested the effect of a dull task on creativity. They asked one group of volunteers to copy numbers from a telephone directory for fifteen minutes. A second group went straight to the next stage, in which everyone had to think of as many uses as possible for a pair of plastic cups. The bored group produced more ideas. In a further experiment, some volunteers only read the numbers instead of writing them down, a task that was even more passive. They did better still.

**C** Why should this be? When the outside world offers too little, attention turns inward. The mind begins to wander, joining memories, plans and odd fragments in ways that it would never attempt while busy. It is searching for something more interesting than the task in front of it, and sometimes it finds it. Seen in this light, the habit of reaching for a phone at every bus stop is a poor bargain. It relieves the discomfort, but ends the search before it has begun.

**D** None of this means that more boredom is always better. People who are bored often and for long periods, in jobs or places that they cannot leave, are more likely to overeat, to gamble and to take risks. The benefits seem to belong to short spells of boredom in lives that are otherwise full enough. What we should protect, then, is not boredom itself but the small gaps in the day, a walk, a queue, a train window, in which the mind has nothing to do and is allowed to do it.` } }
};
Object.assign(S.passages, passages);
export default add67(S);
