// More General English: grammar, expressions and text types. Rewritten from the tutor's own collection.
import { Q, T, N } from './_helpers.mjs';

export const more = {
'grammar.tenses': [
  Q('present', 'You need a guide who lives in Surabaya now. Whose sentence tells you that they still live there?', ['Lia: "I have lived in Surabaya for six years."', ['Tio: "I lived in Surabaya for six years."','The past simple tells us that this period is finished.'], 'Both sentences give the same information.', 'Neither sentence tells you.'], 'The present perfect with "for" links the past to now.', { d: 2 }),
  Q('past', 'It was a terrible holiday. It ______ every single day!', ['rained', ['has rained','The holiday is finished, so use the past simple.'], 'rains', 'is raining'], 'The holiday is over, so the past simple is needed.'),
  Q('present', '"______ durian ice cream?" "No, never. Is it good?"', ['Have you ever tried', ['Did you ever tried','After "did", use the base verb. Life experience also takes the present perfect.'], 'Are you ever trying', 'Do you ever tried'], 'For life experience at an unstated time, use the present perfect.'),
  Q('present', 'Find the correct sentence.', ['She has finished her work.', ['She have finished her work.','"She" needs "has".'], 'She has finish her work.', 'She has finishing her work.'], 'has + V3 (finished).'),
  Q('future', '"I left my wallet at home." "Don\'t worry, I ______ you some money."', ['\'ll lend', ['\'m going to lend','The offer is made at this moment; it was not planned.'], 'lend', 'lent'], 'Offers made while speaking take "will".'),
  Q('future', 'By Sunday night, Damar ______ his report, so he can relax on Monday.', ['will have finished', ['will be finishing','That says the work is still in progress on Sunday night.'], 'has finished', 'finishes'], 'Future perfect: an action completed before a time in the future.', { d: 2 }),
  Q('past', 'While the researchers ______ the samples, the power suddenly failed.', ['were testing', 'have tested', 'test', ['are testing','"Failed" shows that the whole sentence is in the past.']], 'Past continuous for the action in progress, past simple for the interruption.', { d: 2 }),
  Q('present', 'Since the company ______ online ordering, sales have doubled.', ['introduced', ['has been introducing','"Since" here marks one starting point in the past.'], 'introduces', 'will introduce'], '"Since" + past simple gives the starting point; the result takes the present perfect.', { d: 3 }),
  T('past', 'Type the correct form of the verb in brackets: My uncle ______ (buy) his first motorbike in 2015.', ['bought'], '"In 2015" is a finished time. Buy – bought – bought.'),
  T('present', 'Type the correct form of the verb in brackets: Water ______ (boil) at 100 °C at sea level.', ['boils'], 'A scientific fact takes the present simple; "water" is singular.'),
 ],
'grammar.cond': [
  Q('real', 'If the city ______ more feeder buses next year, more people will leave their cars at home.', ['adds', ['will add','Do not use "will" straight after "if".'], 'added', 'would add'], 'First conditional: if + present simple, will + verb.'),
  Q('unreal', 'Had the volunteers arrived earlier, the river ______ cleaner by noon.', ['would have been', ['will have been','"Had the volunteers arrived" describes something that did not happen.'], 'would be being', 'had been'], '"Had they arrived" = "If they had arrived": third conditional.', { d: 3 }),
 ],
'grammar.sva': [
  Q('agree', 'The collection of old photographs ______ very interesting.', ['was', ['were','The subject is "collection", not "photographs".'], 'have been', 'are'], 'The real subject, "collection", is singular.'),
  Q('agree', 'Neither the players nor the coach ______ to cancel the match.', ['wants', ['want','With neither … nor, the verb agrees with the nearer subject: "the coach".'], 'are wanting', 'have wanted'], 'The nearer subject, "the coach", is singular.', { d: 2 }),
  Q('agree', 'Mrs Lestari, along with her two sons, ______ at the food bank every month.', ['helps', ['help','"Along with her two sons" does not change the subject.'], 'are helping', 'have helped'], 'The subject is only "Mrs Lestari".', { d: 2 }),
  Q('agree', 'Either my cousins or my aunt ______ going to pick you up.', ['is', ['are','The verb agrees with the nearer subject: "my aunt".'], 'were', 'be'], 'With either … or, look at the nearer subject.', { d: 2 }),
  Q('article', 'A solar panel is ______ device that makes electricity, and ______ inverter makes that electricity usable at home.', ['a … an', ['an … a','"Device" begins with a consonant sound and "inverter" with a vowel sound.'], 'a … a', 'the … an'], 'a device, an inverter.'),
 ],
'grammar.clauses': [
  Q('relative', '"She\'s the new student ______ father is a painter."', ['whose', 'who', 'which', ['who\'s','"Who\'s" means "who is".']], '"Whose father" shows possession.'),
  Q('relative', 'Germany has the largest economy in Europe, ______ makes its language useful for work.', ['which', ['what','"What" cannot refer back to a whole clause.'], 'who', 'where'], '"Which" can refer to the whole idea before the comma.', { d: 2 }),
 ],
'vocab.colloc': [
  Q('form', 'The dancers\' performance was so ______ that nobody moved.', ['captivating', ['captivated','The -ed form describes how the audience feels.'], 'captivate', 'captivation'], 'Use the -ing adjective for the thing that causes the feeling.', { d: 2 }),
  Q('colloc', '"She was burning the candle at both ends." This means that she was …', ['working too much and resting too little', ['wasting money on small things','The idiom is about energy, not money.'], 'studying by candlelight to save on electricity'], 'It is an idiom for getting tired by staying up late and starting early.', { d: 2 }),
  Q('colloc', '"The school cannot turn a blind eye to bullying." The school must not …', ['pretend that it does not see it', 'talk about it openly with parents', 'be unable to see it', ['punish it too strongly','The idiom is about ignoring something.']], '"Turn a blind eye" means to ignore something on purpose.'),
 ],
'vocab.express': [
  Q('respond', '"How do you do?" said the visitor, shaking her hand. She replied, "______"', ['How do you do?', ['I\'m doing my homework.','This is a formal greeting, not a question about an activity.'], 'I am a teacher.', 'By bus, thank you.'], 'In very formal introductions, the usual reply is the same phrase.', { d: 2 }),
  Q('register', 'Which introduction suits a formal meeting?', ['"Allow me to introduce our new director, Ms Hana Putri."', '"Hey guys, this is Hana!"', '"Hana, everyone. Everyone, Hana."', ['"Say hi to my buddy Hana!"','"Say hi" and "buddy" are for friends.']], '"Allow me to introduce…" with a title is formal.'),
  Q('respond', '"Dewi, this is my brother Raka." — "______, Raka."', ['Nice to meet you', ['See you again','That is said when leaving.'], 'Never mind', 'You\'re welcome'], '"Nice to meet you" is the natural reply when meeting for the first time.'),
  Q('respond', 'A: "Shall we play this game?"\nB: "______ We still don\'t know whose it is."', ['Wait a minute.', 'Let\'s play it now!', ['I couldn\'t agree more.','B gives a reason not to start yet.'], 'Congratulations!'], 'The second sentence is a reason to stop and check first.'),
 ],
};

export const grammarLessons = [
{ id: 'compare', name: 'Comparison and adjective order', skills: {
  degree: ['forming comparatives', 'Short adjectives take -er (quieter); long ones take more (more reliable). Never use both together.'],
  equal: ['showing equality and similarity', 'as + adjective + as. "The same as" = identical; "similar to" = nearly the same.'],
  order: ['putting adjectives in order', 'Opinion – size – age – shape – colour – origin – material – noun.'] },
 q: [
  Q('degree', 'Which sentence is correct?', ['This suitcase is heavier than mine.', ['This suitcase is more heavier than mine.','Do not use "more" together with -er.'], 'This suitcase is heavyer than mine.', 'This suitcase is heavier as mine.'], 'heavy → heavier than.'),
  Q('degree', 'The commuter train is far ______ than the bus, and its fare is ______.', ['more punctual … lower', ['punctualer … more low','"Punctual" is a long adjective and "low" is a short one.'], 'more punctual … more lower', 'punctual … lowest'], 'Long adjective: more punctual. Short adjective: lower.'),
  Q('degree', 'My new laptop is ______ than my old one, and its battery is ______.', ['faster … more reliable', 'more fast … reliabler', 'faster … reliabler', ['fastest … more reliable','"Than" needs the comparative, not the superlative.']], 'fast → faster; reliable → more reliable.'),
  Q('equal', 'I can\'t taste any difference. My brother\'s fried rice is ______ my father\'s.', ['every bit as good as', ['every bit better than','That says one is better, but there is no difference.'], 'every bit as good than', 'as better as'], '"Every bit as … as" stresses that two things are equal.', { d: 2 }),
  Q('equal', 'Hall A has 200 seats and Hall B has 400. Which sentence is correct and true?', ['Hall B is twice as large as Hall A.', ['Hall A is twice as large as Hall B.','The grammar is right, but the numbers are the other way round.'], 'Hall B is twice larger as Hall A.', 'Hall B is as twice large as Hall A.'], 'Multiplier + as + adjective + as.', { d: 2 }),
  Q('equal', 'Two phones look identical, but one has more storage. Which sentence is accurate?', ['The phones are similar, although their storage differs.', ['The phones are the same in every way.','One difference is mentioned, so they are not identical.'], 'The phones are the same to each other.', 'The phones are similar as each other.'], '"Similar" allows small differences.', { d: 2 }),
  Q('equal', 'Ayu has her grandmother\'s eyes and smile. She ______ her.', ['looks just like', ['looks just alike','"Alike" cannot be followed by an object.'], 'look just like', 'is looks like'], 'look like + noun or pronoun.'),
  Q('order', 'The museum displays a ______ vase near the door.', ['beautiful tall old Chinese', ['tall beautiful Chinese old','Opinion comes first and origin comes last, just before the noun.'], 'Chinese beautiful old tall', 'old Chinese tall beautiful'], 'Opinion (beautiful) – size (tall) – age (old) – origin (Chinese).', { d: 2 }),
  Q('order', 'Which sentence has a mistake in the order of adjectives?', ['They adopted a brown cute little puppy.', 'She wore an elegant long green dress.', 'We bought a round wooden table.', 'He lives in a huge modern glass house.'], 'It should be "a cute little brown puppy": opinion – size – colour.', { d: 2 }),
  Q('degree', 'Use the table. Which sentence is true?', ['The study room is noisier than the library.', ['The library closes later than the study room.','5 p.m. is earlier than 8 p.m.'], 'The library has fewer seats than the study room.', 'The study room\'s Wi-Fi is not as fast as the library\'s.'], '55 dB is louder than 35 dB.', { tb: { cap: 'Two places to study', head: ['Feature', 'Library', 'Study room'], rows: [['Seats', '80', '40'], ['Noise level', '35 dB', '55 dB'], ['Wi-Fi speed', '30 Mbps', '30 Mbps'], ['Closing time', '5 p.m.', '8 p.m.']] } }),
 ] },
{ id: 'modal', name: 'Modal verbs and prepositions', skills: {
  modal: ['choosing modal verbs', 'can = present ability, could = past ability or polite request, should = advice, must = obligation. Always follow with the base verb.'],
  prep: ['using in, on and at', 'at + exact time or point; on + day, date or surface; in + month, year, city or closed space.'] },
 q: [
  Q('modal', 'When she was five, my sister ______ already read simple books.', ['could', ['can','The sentence is about ability in the past.'], 'should', 'must'], '"Could" is the past of "can" for ability.'),
  Q('modal', 'You look exhausted. You ______ go to bed earlier.', ['should', 'couldn\'t', ['would','"Would" does not give advice by itself.'], 'needn\'t'], '"Should" gives advice.'),
  Q('modal', '______ you mind closing the door?', ['Would', 'Should', ['Could','We say "Could you close…?" but "Would you mind closing…?"'], 'Must'], 'The fixed polite phrase is "Would you mind + -ing".'),
  Q('modal', 'He couldn\'t ______ the meeting because he was ill.', ['attend', ['attended','After a modal, use the base verb.'], 'to attend', 'attending'], 'Modal + base verb.'),
  Q('prep', 'The seminar is ______ Monday ______ 9 o\'clock.', ['on … at', ['in … on','Use "on" for days and "at" for clock times.'], 'at … in', 'on … in'], 'on + day, at + exact time.'),
  Q('prep', 'She was born ______ July 2009 ______ Makassar.', ['in … in', ['on … at','"On" needs a full date, such as 5 July.'], 'at … in', 'in … on'], 'in + month and year, in + city.'),
  Q('prep', 'I\'ll wait for you ______ the bus stop.', ['at', ['in','A bus stop is treated as a point, not a closed space.'], 'on', 'to'], 'at + a specific point.'),
  T('prep', 'Type one word: The calendar is hanging ______ the wall.', ['on'], 'A wall is a surface, so use "on".'),
 ] },
{ id: 'struct', name: 'Parts of speech, parallel structure and connectors', skills: {
  parallel: ['keeping lists parallel', 'Items joined by and, or, but should have the same form: swimming, running and cycling.'],
  pos: ['recognising parts of speech', 'Ask what the word does: names (noun), acts (verb), describes a noun (adjective), describes a verb (adverb).'],
  link: ['choosing connectors', 'Decide the relationship first: contrast, reason, result or addition. Then check whether a clause or a noun follows.'],
  reflex: ['using reflexive pronouns', 'If the subject and object are the same person, use -self or -selves. It also adds emphasis: "I made it myself."'] },
 q: [
  Q('parallel', 'Which sentence has parallel structure?', ['Thea likes playing the flute, marching in the band and watching films.', ['Thea likes playing the flute, to march in the band and films.','The three items have three different forms.'], 'Thea likes playing the flute, to march and watching films.', 'Thea likes to play the flute, marching and films.'], 'All three items are -ing forms.'),
  Q('parallel', 'Rafi gave his speech clearly and ______.', ['confidently', ['with confidence','The first item is an adverb, so the second should be one too.'], 'confident', 'was confident'], 'adverb + and + adverb.'),
  Q('parallel', 'The new shop is cheaper than ______.', ['the one at the mall', ['going to the mall','Compare a shop with a shop, not with an action.'], 'to go to the mall', 'when you go to the mall'], 'Both sides of a comparison should be the same kind of thing.', { d: 2 }),
  Q('pos', 'In "The heavy rain stopped suddenly", which word is an adverb?', ['suddenly', ['heavy','It describes the noun "rain", so it is an adjective.'], 'rain', 'stopped'], '"Suddenly" describes how the rain stopped.'),
  Q('pos', 'In which sentence is "water" a verb?', ['Please water the plants.', 'The water is cold.', 'I need a water bottle.', ['We drink water every day.','Here it is the thing we drink: a noun.']], 'Here "water" is an action: to give water to.'),
  Q('link', '______ the exam was difficult, most students passed.', ['Although', ['Despite','"Despite" is followed by a noun or -ing, not a full clause.'], 'Because', 'So'], 'Contrast + clause: although.'),
  Q('link', 'The concert was ______ loud ______ my ears hurt.', ['so … that', ['such … that','"Such" goes before a noun: "such a loud concert that".'], 'too … that', 'very … so'], 'so + adjective + that.'),
  Q('link', 'It was ______ good show that I would see it again.', ['such a', ['so','"So" goes before an adjective without a noun.'], 'very', 'too'], 'such a + adjective + noun + that.'),
  Q('link', '______ Rani ______ her brother can swim, so they never go near deep water.', ['Neither … nor', ['Both … and','"Never go near deep water" shows that they cannot swim.'], 'Either … and', 'Not only … or'], 'Neither … nor = not one and not the other.', { d: 2 }),
  Q('reflex', 'Nobody helped the children. They painted the whole wall ______.', ['themselves', ['theirselves','This form does not exist in standard English.'], 'itself', 'ourselves'], 'They → themselves.'),
  Q('reflex', 'In which sentence can you NOT remove the reflexive pronoun?', ['She cut herself with a knife.', 'I myself cooked the soup.', ['The principal herself opened the gate.','Here "herself" only adds emphasis.'], 'We painted the room ourselves.'], '"Herself" is the object of "cut". In the others it only adds emphasis.', { d: 3 }),
 ] },
];

export const vocabLessons = [
{ id: 'invite', name: 'Invitations, suggestions and opinions', skills: {
  invite: ['inviting, accepting and declining', 'To decline politely: thank the person, give a short reason and suggest another time.'],
  suggest: ['making suggestions', 'Why don\'t we + verb? / Shall we + verb? / How about + -ing? / Let\'s + verb.'],
  opinion: ['giving and reacting to opinions', 'Look at the next sentence: does the speaker support the idea or give a reason against it?'] },
 q: [
  Q('invite', '"Would you like to come to my birthday dinner?" — "______ What time does it start?"', ['I\'d love to!', ['I\'m afraid I can\'t.','The follow-up question shows that the speaker is coming.'], 'I don\'t like it.', 'Yes, I like.'], '"I\'d love to" accepts an invitation warmly.'),
  Q('invite', 'Which reply declines an invitation most politely?', ['"Thanks for asking, but I have plans. Maybe next week?"', '"No, I don\'t want to."', '"I\'m too busy for that. Ask somebody else instead."', ['"Sure, that sounds great."','This accepts the invitation.']], 'It thanks, gives a reason and suggests another time.'),
  Q('suggest', '"I can\'t concentrate at home." — "______ in the library?"', ['Why don\'t you study', ['Why don\'t you studying','After "why don\'t you", use the base verb.'], 'How about study', 'Why you don\'t study'], 'Why don\'t you + base verb?'),
  Q('suggest', '"I keep forgetting new words." — "______ a few flashcards every night?"', ['How about making', ['How about make','"About" is a preposition, so the verb takes -ing.'], 'Shall we making', 'Let\'s to make'], 'How about + -ing?'),
  Q('invite', 'Rika: "What about my house tonight?"\nTomi: "I\'d love to, but I have practice. Shall we meet tomorrow instead?"\nWhat does Tomi do?', ['He declines politely and suggests another time.', ['He accepts without conditions.','"I\'d love to, but…" introduces a refusal.'], 'He refuses firmly and gives no reason at all.', 'He changes the topic.'], '"But I have practice" is the reason; "Shall we…" is a new suggestion.'),
  Q('opinion', 'Jo: "The special effects were amazing, but the story was ______."\nSam: "That\'s disappointing. Maybe I won\'t watch it."', ['too confusing', ['very touching','"But" and "disappointing" show that a negative word is needed.'], 'really clever', 'full of surprises'], 'The contrast and Sam\'s reaction both show a negative opinion.'),
  Q('opinion', 'A: "I think the canteen should sell fruit."\nB: "______ Students need healthier choices."', ['I\'m with you on that.', ['I see it differently.','B adds a reason that supports the idea.'], 'I doubt it.', 'That\'s out of the question.'], 'B supports A, so B agrees.', { d: 2 }),
  Q('opinion', 'Which sentence gives a personal opinion?', ['The book is well worth reading.', 'The book has 240 pages.', 'The book was published in 2019.', ['The book is about time travel.','That can be checked, so it is a fact.']], '"Worth reading" is a judgement.'),
 ] },
];
