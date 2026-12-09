// Verbal ability templates, in the same format as aptitude.js.
//
// Language questions only have one right answer when the rule is fixed, so
// these templates are of two kinds:
//   - rule-based (since/for, voice, reported speech, agreement errors):
//     check(p) rebuilds the answer with a separate rule table;
//   - bank-based (synonyms, idioms, spelling, prepositions, para jumbles):
//     every entry and every wrong option was written and checked by hand,
//     and check(p) looks the answer up again from the bank.
// Items with more than one accepted answer in Indian or British English
// (different from/to/than, good at/in, a/an historical, -ise/-ize
// spellings) are left out on purpose.

const MASS = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'];
const VERBAL = ['TCS', 'Infosys', 'Accenture', 'Capgemini', 'Wipro'];
const NAMES = ['Priya', 'Ananya', 'Sneha', 'Kavya', 'Meera', 'Divya'];
const CITIES = ['Pune', 'Chennai', 'Jaipur', 'Kochi', 'Indore', 'Nagpur', 'Lucknow'];
const COMPANIES = ['a bank', 'an IT firm', 'a hospital', 'a startup', 'a school'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- vocabulary
// word, sentence using it, synonym, antonym, two words that are neither.
const VOCAB = [
  ['candid', 'The minister gave a candid reply to the reporters.', 'frank', 'evasive', ['cheerful', 'lengthy']],
  ['abundant', 'The region gets abundant rainfall in July.', 'plentiful', 'scarce', ['sudden', 'harmful']],
  ['amiable', 'Our new neighbour is an amiable man.', 'friendly', 'hostile', ['wealthy', 'tall']],
  ['benevolent', 'A benevolent donor paid the students\' fees.', 'kind', 'cruel', ['famous', 'elderly']],
  ['cautious', 'Be cautious while crossing the highway.', 'careful', 'reckless', ['quick', 'quiet']],
  ['commence', 'The exams will commence on Monday.', 'begin', 'conclude', ['postpone', 'announce']],
  ['conceal', 'He tried to conceal his mistake from the team.', 'hide', 'reveal', ['repeat', 'regret']],
  ['diligent', 'Diligent students revise a little every day.', 'hardworking', 'lazy', ['clever', 'wealthy']],
  ['durable', 'These shoes are made of durable material.', 'long-lasting', 'flimsy', ['costly', 'colourful']],
  ['eminent', 'An eminent scientist opened the tech fest.', 'distinguished', 'obscure', ['elderly', 'foreign']],
  ['frugal', 'He lives a frugal life to save for his studies.', 'thrifty', 'extravagant', ['lonely', 'healthy']],
  ['genuine', 'Is this a genuine leather bag?', 'authentic', 'fake', ['expensive', 'heavy']],
  ['immense', 'The project needs immense effort.', 'huge', 'tiny', ['sudden', 'honest']],
  ['lucid', 'The teacher gave a lucid explanation of recursion.', 'clear', 'confusing', ['long', 'rapid']],
  ['mitigate', 'Trees help mitigate the effects of summer heat.', 'lessen', 'worsen', ['measure', 'predict']],
  ['novice', 'As a novice coder, she asked a lot of questions.', 'beginner', 'expert', ['critic', 'partner']],
  ['obsolete', 'Floppy disks are now obsolete.', 'outdated', 'modern', ['expensive', 'fragile']],
  ['prudent', 'It is prudent to keep some savings for emergencies.', 'wise', 'foolish', ['common', 'legal']],
  ['reluctant', 'She was reluctant to speak on stage.', 'unwilling', 'eager', ['proud', 'late']],
  ['tranquil', 'The village was tranquil at dawn.', 'peaceful', 'noisy', ['cold', 'green']],
  ['vigilant', 'Security guards must stay vigilant at night.', 'alert', 'careless', ['polite', 'strong']],
  ['zeal', 'He worked on the project with great zeal.', 'enthusiasm', 'apathy', ['speed', 'anger']],
  ['adversity', 'She stayed calm in the face of adversity.', 'hardship', 'prosperity', ['silence', 'company']],
  ['ambiguous', 'The last question in the paper was ambiguous.', 'unclear', 'explicit', ['difficult', 'lengthy']],
  ['arrogant', 'The arrogant player ignored his coach\'s advice.', 'haughty', 'humble', ['talented', 'tired']],
  ['compassion', 'Good nurses treat patients with compassion.', 'sympathy', 'cruelty', ['skill', 'speed']],
  ['eloquent', 'She is an eloquent speaker.', 'articulate', 'inarticulate', ['famous', 'nervous']],
  ['feasible', 'Is the plan feasible within a week?', 'workable', 'impractical', ['popular', 'expensive']],
  ['gratitude', 'She expressed her gratitude to the whole team.', 'thankfulness', 'ingratitude', ['surprise', 'regret']],
  ['hamper', 'Heavy rain hampered the rescue work.', 'hinder', 'assist', ['record', 'describe']],
  ['impartial', 'A judge must be impartial.', 'unbiased', 'biased', ['strict', 'educated']],
  ['jubilant', 'The jubilant fans cheered all night.', 'joyful', 'dejected', ['tired', 'young']],
  ['meagre', 'He earned a meagre salary in his first job.', 'scanty', 'ample', ['monthly', 'regular']],
  ['optimistic', 'She is optimistic about tomorrow\'s interview.', 'hopeful', 'pessimistic', ['informed', 'early']],
  ['profound', 'The book had a profound effect on me.', 'deep', 'superficial', ['sudden', 'early']],
  ['rigid', 'The hostel rules are rigid.', 'inflexible', 'flexible', ['written', 'old']],
  ['substantial', 'There was a substantial rise in prices.', 'considerable', 'negligible', ['sudden', 'regular']],
  ['timid', 'The timid child hid behind his mother.', 'shy', 'bold', ['hungry', 'small']],
  ['vague', 'He gave a vague answer about the deadline.', 'imprecise', 'precise', ['rude', 'quick']],
  ['accelerate', 'Daily practice will accelerate your progress.', 'speed up', 'slow down', ['measure', 'start']],
  ['ancient', 'We visited an ancient temple in Hampi.', 'very old', 'modern', ['famous', 'huge']],
  ['captivity', 'The parrot was released from captivity.', 'confinement', 'freedom', ['danger', 'hunger']],
  ['deficit', 'The company ran a deficit this year.', 'shortfall', 'surplus', ['meeting', 'record']],
  ['expand', 'The firm plans to expand its office in Pune.', 'enlarge', 'shrink', ['repaint', 'advertise']],
  ['flawless', 'Her performance in the final was flawless.', 'perfect', 'faulty', ['lengthy', 'famous']],
  ['inevitable', 'Some change in technology is inevitable.', 'unavoidable', 'avoidable', ['welcome', 'sudden']],
  ['lenient', 'The examiner was lenient with the late students.', 'merciful', 'strict', ['busy', 'polite']],
  ['modest', 'Despite his success, he remained modest.', 'humble', 'boastful', ['rich', 'healthy']],
  ['obstinate', 'The obstinate child refused to eat his lunch.', 'stubborn', 'compliant', ['hungry', 'sleepy']],
  ['permanent', 'She finally got a permanent job.', 'lasting', 'temporary', ['difficult', 'local']],
  ['sincere', 'Please accept my sincere apology.', 'heartfelt', 'insincere', ['brief', 'written']],
  ['tedious', 'Manual data entry can be tedious.', 'boring', 'interesting', ['costly', 'risky']],
];
const vocabSentence = (e) => e[1].replace(new RegExp(`\\b${e[0]}\\w*`, 'i'), (m) => m.toUpperCase());

// ---------------------------------------------------------------- idioms
// idiom, sentence, meaning, three wrong meanings.
const IDIOMS = [
  ['a piece of cake', 'The first round of the test was a piece of cake for her.', 'very easy', ['a small reward', 'a sweet treat', 'very confusing']],
  ['break the ice', 'The trainer told a joke to break the ice.', 'to ease the awkwardness when people first meet', ['to cause an argument', 'to end a friendship', 'to cool a drink']],
  ['hit the books', 'With exams next week, it is time to hit the books.', 'to study hard', ['to throw things in anger', 'to buy a lot of books', 'to criticise writers']],
  ['once in a blue moon', 'He visits his hometown once in a blue moon.', 'very rarely', ['every night', 'only at midnight', 'during festivals']],
  ['cost an arm and a leg', 'That new phone costs an arm and a leg.', 'to be very expensive', ['to cause an injury', 'to need hard work', 'to be very cheap']],
  ['under the weather', 'Meera is feeling a bit under the weather today.', 'slightly ill', ['caught in the rain', 'very cheerful', 'worried about the future']],
  ['spill the beans', 'Someone spilled the beans about the surprise party.', 'to reveal a secret', ['to waste food', 'to make a mess', 'to tell a lie']],
  ['burn the midnight oil', 'Before the project deadline, the team burnt the midnight oil.', 'to work late into the night', ['to waste money', 'to cook a late dinner', 'to start a fire']],
  ['the ball is in your court', 'I have made my offer; now the ball is in your court.', 'it is your turn to decide or act', ['you have won the game', 'you are in trouble', 'you should rest now']],
  ['call it a day', 'We have done enough for now; let\'s call it a day.', 'to stop working for the day', ['to name a holiday', 'to start early', 'to phone someone']],
  ['bite the bullet', 'She decided to bite the bullet and ask for a raise.', 'to face something difficult bravely', ['to get badly hurt', 'to lose a fight', 'to eat very quickly']],
  ['get cold feet', 'He got cold feet just before his first presentation.', 'to become nervous and want to back out', ['to catch a cold', 'to walk in the snow', 'to become very calm']],
  ['hit the nail on the head', 'You hit the nail on the head with that answer.', 'to describe exactly what is right', ['to make a painful mistake', 'to work as a carpenter', 'to argue loudly']],
  ['a blessing in disguise', 'Missing the train was a blessing in disguise.', 'something good that at first seemed bad', ['a fake gift', 'a hidden enemy', 'a religious festival']],
  ['beat around the bush', 'Stop beating around the bush and tell me the result.', 'to avoid talking about the main point', ['to search carefully', 'to work in a garden', 'to win easily']],
  ['back to square one', 'The client rejected the design, so we are back to square one.', 'back to the starting point', ['in first place', 'back at home', 'close to finishing']],
  ['on cloud nine', 'After getting the offer letter, he was on cloud nine.', 'extremely happy', ['very confused', 'travelling by air', 'half asleep']],
  ['pull someone\'s leg', 'Don\'t worry, I was only pulling your leg.', 'to tease someone playfully', ['to hurt someone', 'to help someone walk', 'to cheat someone of money']],
  ['in hot water', 'He was in hot water for missing the deadline.', 'in trouble', ['taking a bath', 'very angry', 'very busy']],
  ['see eye to eye', 'The two partners rarely see eye to eye.', 'to agree', ['to stare at each other', 'to look closely', 'to compete']],
  ['a drop in the ocean', 'The donation was a drop in the ocean compared with what was needed.', 'a very small amount compared with what is needed', ['a rare event', 'a big change', 'a long journey']],
  ['go the extra mile', 'Good employees go the extra mile for customers.', 'to make more effort than expected', ['to travel a long distance', 'to take a longer route', 'to finish early']],
  ['miss the boat', 'He applied late and missed the boat.', 'to lose an opportunity', ['to feel homesick', 'to make an error in sums', 'to forget a name']],
  ['add fuel to the fire', 'His rude reply only added fuel to the fire.', 'to make a bad situation worse', ['to cook food quickly', 'to encourage a friend', 'to calm things down']],
  ['the last straw', 'The third power cut that day was the last straw.', 'the final problem that makes someone lose patience', ['the cheapest item', 'the final meal', 'the best chance']],
  ['steal the show', 'The youngest dancer stole the show.', 'to attract the most attention and praise', ['to rob a theatre', 'to cancel an event', 'to leave early']],
  ['turn a deaf ear', 'The manager turned a deaf ear to their complaints.', 'to refuse to listen', ['to become deaf', 'to listen carefully', 'to speak loudly']],
  ['at the eleventh hour', 'The report was submitted at the eleventh hour.', 'at the last possible moment', ['late at night', 'much too early', 'just before noon']],
  ['a red-letter day', 'The day she joined ISRO was a red-letter day for her family.', 'a very important and happy day', ['a day of danger', 'a day of mourning', 'an ordinary working day']],
  ['a white elephant', 'The huge new stadium turned out to be a white elephant.', 'something costly that is of little use', ['a rare animal', 'a peaceful person', 'a great success']],
  ['bury the hatchet', 'After years of rivalry, the brothers buried the hatchet.', 'to make peace', ['to hide a weapon', 'to start a fight', 'to plant a tree']],
  ['face the music', 'He broke the rules and now has to face the music.', 'to accept the consequences of one\'s actions', ['to enjoy a concert', 'to practise singing', 'to avoid all blame']],
  ['in the same boat', 'With the server down, every team is in the same boat.', 'in the same difficult situation', ['travelling together', 'on holiday together', 'equally rich']],
];

// ---------------------------------------------------------------- spelling
// A sentence with a blank for each word, so every spelling question reads
// differently and the word is seen in use.
const SPELL_SENTENCES = {
  accommodate: 'The new hostel can ___ three hundred students.', occurrence: 'Power cuts are a daily ___ in the village.',
  necessary: 'A valid ID card is ___ for the exam.', embarrass: 'Please don\'t ___ me in front of my friends.',
  separate: 'Keep wet and dry waste in ___ bins.', definitely: 'I will ___ attend the alumni meet.',
  receive: 'You will ___ the offer letter by email.', committee: 'The ___ will announce the results on Friday.',
  maintenance: 'The lift is closed for ___ today.', privilege: 'It was a ___ to work with such a team.',
  conscientious: 'She is a ___ worker who never misses a detail.', guarantee: 'The laptop comes with a one-year ___.',
  millennium: 'The building was completed at the turn of the ___.', occasion: 'Wear formal clothes for the ___.',
  recommend: 'Can you ___ a good book on algorithms?', rhythm: 'The dancers moved in perfect ___.',
  questionnaire: 'Please fill in this short ___.', entrepreneur: 'The young ___ started her company at twenty-two.',
  liaison: 'He acts as the ___ between the two teams.', pronunciation: 'Her English ___ is very clear.',
  conscious: 'He was not ___ of the mistake.', achieve: 'Hard work helps you ___ your goals.',
  beginning: 'Read the question from the ___.', believe: 'I ___ you will clear the interview.',
  calendar: 'Mark the exam date on your ___.', colleague: 'My ___ helped me with the report.',
  environment: 'We must protect the ___.', existence: 'The company has been in ___ for fifty years.',
  government: 'The ___ announced a new scheme.', independent: 'She became financially ___ after her first job.',
  knowledge: 'Good ___ of SQL helps in interviews.', miniature: 'He collects ___ cars.',
  noticeable: 'There was a ___ improvement in her scores.', parallel: 'The two roads run ___ to each other.',
  persistent: 'A ___ cough kept him at home.', possession: 'He has a valid licence in his ___.',
  schedule: 'The train is running behind ___.', succeed: 'With practice, you will ___.',
  threshold: 'She stood at the ___ of the room.', tomorrow: 'The results will be declared ___.',
  vacuum: 'Use a ___ cleaner to clean the carpet.', weird: 'We heard a ___ noise from the server room.',
};

// Correct spelling, then three misspellings that are not English words.
const SPELLING = [
  ['accommodate', 'acommodate', 'accomodate', 'acomodate'], ['occurrence', 'occurence', 'ocurrence', 'occurrance'],
  ['necessary', 'neccessary', 'necesary', 'neccesary'], ['embarrass', 'embarass', 'embarras', 'embbarass'],
  ['separate', 'seperate', 'separete', 'seperete'], ['definitely', 'definately', 'definitly', 'defenitely'],
  ['receive', 'recieve', 'receeve', 'receve'], ['committee', 'commitee', 'comittee', 'comitte'],
  ['maintenance', 'maintainance', 'maintenence', 'maintanance'], ['privilege', 'priviledge', 'privelege', 'privilage'],
  ['conscientious', 'concientious', 'conscientous', 'consciencious'], ['guarantee', 'guarentee', 'garantee', 'guarantie'],
  ['millennium', 'millenium', 'milennium', 'millenniam'], ['occasion', 'occassion', 'ocassion', 'ocasion'],
  ['recommend', 'reccommend', 'recomend', 'reccomend'], ['rhythm', 'rythm', 'rhythem', 'rhytm'],
  ['questionnaire', 'questionaire', 'questionnair', 'quesionnaire'], ['entrepreneur', 'entrepeneur', 'enterpreneur', 'entreprenuer'],
  ['liaison', 'liason', 'liasion', 'laison'], ['pronunciation', 'pronounciation', 'pronunciaton', 'prononciation'],
  ['conscious', 'concious', 'consious', 'conscous'], ['achieve', 'acheive', 'achive', 'acheve'],
  ['beginning', 'begining', 'beggining', 'beginnig'], ['believe', 'beleive', 'belive', 'beleeve'],
  ['calendar', 'calender', 'calandar', 'callendar'], ['colleague', 'collegue', 'colleage', 'colleauge'],
  ['environment', 'enviroment', 'enviornment', 'environmant'], ['existence', 'existance', 'existense', 'exsistence'],
  ['government', 'goverment', 'govermant', 'governmant'], ['independent', 'independant', 'indipendent', 'independend'],
  ['knowledge', 'knowlege', 'knowladge', 'knowlegde'], ['miniature', 'miniture', 'minature', 'miniatur'],
  ['noticeable', 'noticable', 'noticeble', 'notisable'], ['parallel', 'paralel', 'parralel', 'parallell'],
  ['persistent', 'persistant', 'persistint', 'persistunt'], ['possession', 'posession', 'possesion', 'posesion'],
  ['schedule', 'schedual', 'schedul', 'shedule'], ['succeed', 'succede', 'suceed', 'sucseed'],
  ['threshold', 'threshhold', 'treshold', 'thresold'], ['tomorrow', 'tommorow', 'tomorow', 'tommorrow'],
  ['vacuum', 'vaccum', 'vacum', 'vaccuum'], ['weird', 'wierd', 'weard', 'wiered'],
];

// ---------------------------------------------------------------- since / for
// Each frame lists points in time (since) and lengths of time (for) that
// make sense in it.
const SINCE_FOR = [
  { text: (n) => `${n} has been working at ${COMPANIES[n.length % COMPANIES.length]} ___ {x}.`, since: ['2019', 'last March', 'January', 'the start of the year'], for: ['three years', 'six months', 'a decade', 'two weeks'] },
  { text: () => 'It has been raining ___ {x}.', since: ['the morning', '6 a.m.', 'Monday', 'last night'], for: ['two hours', 'three days', 'forty minutes', 'a week'] },
  { text: () => 'The college library has been closed ___ {x}.', since: ['Monday', 'the first of June', 'last week'], for: ['ten days', 'a month', 'two weeks'] },
  { text: (n) => `${n} has lived in ${CITIES[n.length % CITIES.length]} ___ {x}.`, since: ['2015', 'childhood', 'last year'], for: ['eight years', 'a long time', 'two decades'] },
  { text: () => 'We have been waiting for the bus ___ {x}.', since: ['nine o\'clock', 'half past eight', 'noon'], for: ['twenty minutes', 'half an hour', 'an hour'] },
  { text: () => 'The two companies have been partners ___ {x}.', since: ['2012', 'the merger', 'last April'], for: ['twelve years', 'a long time', 'five years'] },
];
const isPointInTime = (frame, x) => SINCE_FOR[frame].since.includes(x);

// ---------------------------------------------------------------- prepositions
// Fixed prepositions after a word. Wrong options are common mistakes that
// are not accepted in standard English for that sentence.
const PREPS = [
  ['{n} is very good ___ solving puzzles.', 'at', ['on', 'for', 'with']],
  ['{n} is interested ___ data science.', 'in', ['on', 'for', 'at']],
  ['Success depends ___ steady hard work.', 'on', ['in', 'at', 'of']],
  ['{n} is afraid ___ public speaking.', 'of', ['from', 'with', 'at']],
  ['The team is capable ___ finishing the project early.', 'of', ['to', 'for', 'in']],
  ['The finance manager is responsible ___ the budget.', 'for', ['of', 'at', 'about']],
  ['Your answer is similar ___ mine.', 'to', ['with', 'from', 'as']],
  ['Her parents are proud ___ her results.', 'of', ['for', 'on', 'with']],
  ['Are you aware ___ the new hostel rules?', 'of', ['about', 'on', 'for']],
  ['{n} is fond ___ classical music.', 'of', ['for', 'with', 'about']],
  ['The flat consists ___ two rooms and a kitchen.', 'of', ['in', 'from', 'with']],
  ['{n} suffers ___ asthma.', 'from', ['of', 'by', 'at']],
  ['Every lab must comply ___ the safety rules.', 'with', ['to', 'by', 'for']],
  ['All members must abide ___ the club\'s rules.', 'by', ['with', 'to', 'on']],
  ['{n} insisted ___ paying the bill.', 'on', ['for', 'to', 'in']],
  ['{n} succeeded ___ clearing the exam.', 'in', ['at', 'on', 'for']],
  ['The clerk was accused ___ taking a bribe.', 'of', ['for', 'with', 'on']],
  ['We congratulated {n} ___ her promotion.', 'on', ['for', 'at', 'about']],
  ['This model is superior ___ the earlier one.', 'to', ['than', 'from', 'over']],
  ['{n} prefers tea ___ coffee.', 'to', ['than', 'from', 'against']],
  ['The airline apologised ___ the delay.', 'for', ['of', 'on', 'with']],
  ['You can always rely ___ {n}.', 'on', ['in', 'at', 'to']],
  ['{n} is married ___ a doctor.', 'to', ['with', 'by', 'for']],
  ['I am familiar ___ this software.', 'with', ['to', 'about', 'of']],
  ['{n} is senior ___ me in the team.', 'to', ['than', 'from', 'over']],
  ['This rule applies ___ all students.', 'to', ['for', 'on', 'with']],
  ['Several members objected ___ the new policy.', 'to', ['on', 'against', 'for']],
  ['{n} was absent ___ class yesterday.', 'from', ['in', 'at', 'of']],
];

// ---------------------------------------------------------------- articles
// The article is decided by the first sound, not the first letter.
const ARTICLE_WORDS = [
  ['honest-looking officer', 'an'], ['MBA graduate', 'an'], ['NGO worker', 'an'], ['heir to the business', 'an'],
  ['X-ray machine', 'an'], ['umbrella stand', 'an'], ['IAS officer', 'an'], ['SUV', 'an'], ['engineer', 'an'], ['old temple', 'an'],
  ['European tourist', 'a'], ['university professor', 'a'], ['one-eyed cat', 'a'], ['unicorn sticker', 'a'], ['uniformed guard', 'a'],
  ['U-shaped table', 'a'], ['BTech student', 'a'], ['hotel guest', 'a'], ['useful signboard', 'a'], ['CA firm', 'a'],
];
// Second opinion for check(): sound rules for the starts used above.
function articleBySound(phrase) {
  const p = phrase.toLowerCase();
  if (/^(hon|heir|hour)/.test(p)) return 'an';                     // silent h
  if (/^(eu|uni|use|one|u-)/.test(p)) return 'a';                   // "you" or "won" sound
  if (/^[A-Z]{2,}/.test(phrase)) return /^[AEFHILMNORSX]/.test(phrase) ? 'an' : 'a'; // letters said by name
  if (/^x-/.test(p)) return 'an';
  return /^[aeiou]/.test(p) ? 'an' : 'a';
}

// ---------------------------------------------------------------- error spotting
// Each pattern: three parts; one part has a correct and an incorrect form.
const PLURALS = ['students', 'trainees', 'interns', 'players', 'candidates'];
const GROUPS = ['class', 'team', 'office', 'hostel'];
const ERRORS = [
  { parts: ['Each of the {pl}', ['has finished', 'have finished'], 'the training on time.'], why: '"Each" is singular, so the verb must be "has".' },
  { parts: ['The quality of these {pl}', ['is much better', 'are much better'], 'than last year\'s.'], why: 'The subject is "quality" (singular), not the plural noun after "of".' },
  { parts: ['One of my classmates', ['lives in {city}', 'live in {city}'], 'with her family.'], why: '"One of …" takes a singular verb: "lives".' },
  { parts: ['The number of {pl} applying', ['has increased', 'have increased'], 'sharply this year.'], why: '"The number of" is singular; "a number of" is plural.' },
  { parts: ['A number of {pl}', ['have applied', 'has applied'], 'for the scholarship.'], why: '"A number of" means "many", so it takes a plural verb.' },
  { parts: ['Everyone in the {group}', ['wants a holiday', 'want a holiday'], 'after the exams.'], why: '"Everyone" is singular: "wants".' },
  { parts: ['{name}, along with her friends,', ['is going', 'are going'], 'to the fest tomorrow.'], why: 'The verb agrees with the main subject; "along with her friends" does not make it plural.' },
  { parts: ['Neither the {pl} nor the principal', ['was informed', 'were informed'], 'about the change.'], why: 'With "neither … nor", the verb agrees with the nearer subject, "the principal" (singular).' },
  { parts: ['This laptop is', ['lighter than', 'more lighter than'], 'the one I bought last year.'], why: '"Lighter" is already comparative; "more lighter" is a double comparative.' },
  { parts: ['{name} has been', 'unwell', ['since Monday.', 'since three days.']], why: '"Since" needs a point in time; a length of time takes "for" (for three days).' },
  { parts: [['If it rains tomorrow,', 'If it will rain tomorrow,'], 'the match', 'will be cancelled.'], why: 'In a first conditional, the "if" clause uses the present tense, not "will".' },
  { parts: ['She gave me', ['some useful advice', 'a useful advice'], 'before the interview.'], why: '"Advice" is uncountable, so it cannot take "a".' },
  { parts: [['Between you and me,', 'Between you and I,'], 'the plan', 'will not work.'], why: 'After a preposition ("between"), use the object pronoun "me".' },
  { parts: ['The students discussed', ['the problem', 'about the problem'], 'for an hour.'], why: '"Discuss" takes a direct object; "discuss about" is wrong.' },
  { parts: [['My brother and I were', 'My brother and I was'], 'late', 'for the meeting.'], why: 'Two subjects joined by "and" take a plural verb: "were".' },
  { parts: ['Mathematics', ['is my favourite', 'are my favourite'], 'subject.'], why: 'Names of subjects ending in -s, like Mathematics, are singular.' },
  { parts: ['The furniture in our hostel', ['is quite old', 'are quite old'], 'but comfortable.'], why: '"Furniture" is uncountable and takes a singular verb.' },
  { parts: ['{name} can', ['hardly hear', 'not hardly hear'], 'the speaker from the back row.'], why: '"Hardly" is already negative; "not hardly" is a double negative.' },
  { parts: ['I look forward to', ['meeting you', 'meet you'], 'at the conference.'], why: 'In "look forward to", "to" is a preposition, so it is followed by the -ing form.' },
  { parts: ['The police', ['have arrested', 'has arrested'], 'the two suspects.'], why: '"Police" is always plural: "have arrested".' },
];

// ---------------------------------------------------------------- active / passive
const VERBS = [
  { base: 'approve', s: 'approves', past: 'approved', pp: 'approved', ing: 'approving', obj: ['the proposal', 'the new rules'] },
  { base: 'write', s: 'writes', past: 'wrote', pp: 'written', ing: 'writing', obj: ['the report', 'the letters'] },
  { base: 'build', s: 'builds', past: 'built', pp: 'built', ing: 'building', obj: ['the bridge', 'the houses'] },
  { base: 'sign', s: 'signs', past: 'signed', pp: 'signed', ing: 'signing', obj: ['the contract', 'the documents'] },
  { base: 'check', s: 'checks', past: 'checked', pp: 'checked', ing: 'checking', obj: ['the answer sheet', 'the answer sheets'] },
  { base: 'repair', s: 'repairs', past: 'repaired', pp: 'repaired', ing: 'repairing', obj: ['the machine', 'the computers'] },
  { base: 'deliver', s: 'delivers', past: 'delivered', pp: 'delivered', ing: 'delivering', obj: ['the parcel', 'the parcels'] },
  { base: 'cancel', s: 'cancels', past: 'cancelled', pp: 'cancelled', ing: 'cancelling', obj: ['the meeting', 'the classes'] },
  { base: 'publish', s: 'publishes', past: 'published', pp: 'published', ing: 'publishing', obj: ['the result', 'the results'] },
  { base: 'choose', s: 'chooses', past: 'chose', pp: 'chosen', ing: 'choosing', obj: ['the winner', 'the captains'] },
  { base: 'take', s: 'takes', past: 'took', pp: 'taken', ing: 'taking', obj: ['the decision', 'the photographs'] },
  { base: 'give', s: 'gives', past: 'gave', pp: 'given', ing: 'giving', obj: ['the award', 'the prizes'] },
];
const AGENTS = [['The committee', false], ['The manager', false], ['The principal', false], ['The company', false], ['The workers', true], ['The volunteers', true]];
const TENSES = ['present simple', 'past simple', 'present continuous', 'past continuous', 'present perfect', 'past perfect', 'future simple'];

function activeVerb(v, tense, pluralAgent) {
  switch (tense) {
    case 'present simple': return pluralAgent ? v.base : v.s;
    case 'past simple': return v.past;
    case 'present continuous': return `${pluralAgent ? 'are' : 'is'} ${v.ing}`;
    case 'past continuous': return `${pluralAgent ? 'were' : 'was'} ${v.ing}`;
    case 'present perfect': return `${pluralAgent ? 'have' : 'has'} ${v.pp}`;
    case 'past perfect': return `had ${v.pp}`;
    default: return `will ${v.base}`;
  }
}
function passiveVerb(v, tense, pluralObj) {
  const be = { 'present simple': pluralObj ? 'are' : 'is', 'past simple': pluralObj ? 'were' : 'was',
    'present continuous': `${pluralObj ? 'are' : 'is'} being`, 'past continuous': `${pluralObj ? 'were' : 'was'} being`,
    'present perfect': `${pluralObj ? 'have' : 'has'} been`, 'past perfect': 'had been', 'future simple': 'will be' }[tense];
  return `${be} ${v.pp}`;
}
const passiveSentence = (v, tense, obj, pluralObj, agent) => `${cap(obj)} ${passiveVerb(v, tense, pluralObj)} by ${agent.toLowerCase()}.`;

// Independent rebuild for check(): the "be" part from a lookup on the
// tense's last word and the object's number.
const BE_TABLE = {
  'present simple': ['is', 'are'], 'past simple': ['was', 'were'], 'present continuous': ['is being', 'are being'],
  'past continuous': ['was being', 'were being'], 'present perfect': ['has been', 'have been'], 'past perfect': ['had been', 'had been'], 'future simple': ['will be', 'will be'],
};

// ---------------------------------------------------------------- reported speech
const PEOPLE = [['Ravi', 'he', 'his'], ['Priya', 'she', 'her'], ['Arjun', 'he', 'his'], ['Neha', 'she', 'her']];
// kind, direct clause after "I", reported clause after the pronoun, two wrong reported clauses.
const SPEECH = [
  ['be', 'am tired', 'was tired', ['is tired', 'had been tired']],
  ['be', 'am ready for the test', 'was ready for the test', ['is ready for the test', 'will be ready for the test']],
  ['be', 'am nervous about the interview', 'was nervous about the interview', ['is nervous about the interview', 'has been nervous about the interview']],
  ['cont', 'am preparing for the exam', 'was preparing for the exam', ['is preparing for the exam', 'had prepared for the exam']],
  ['cont', 'am learning Java', 'was learning Java', ['is learning Java', 'learnt Java']],
  ['cont', 'am waiting for my friend', 'was waiting for {poss} friend', ['is waiting for {poss} friend', 'was waiting for my friend']],
  ['will', 'will finish the project', 'would finish the project', ['will finish the project', 'would have finished the project']],
  ['will', 'will join the new team', 'would join the new team', ['will join the new team', 'had joined the new team']],
  ['can', 'can solve this puzzle', 'could solve that puzzle', ['can solve this puzzle', 'could have solved that puzzle']],
  ['can', 'can speak three languages', 'could speak three languages', ['can speak three languages', 'could have spoken three languages']],
  ['perf', 'have finished my homework', 'had finished {poss} homework', ['has finished {poss} homework', 'had finished my homework']],
  ['perf', 'have lost my wallet', 'had lost {poss} wallet', ['has lost {poss} wallet', 'lost my wallet']],
  ['perf', 'have seen this film', 'had seen that film', ['has seen this film', 'saw this film']],
  ['past', 'missed the bus', 'had missed the bus', ['missed the bus', 'has missed the bus']],
  ['past', 'met the director', 'had met the director', ['met the director', 'has met the director']],
  ['past', 'cleared the first round', 'had cleared the first round', ['cleared the first round', 'has cleared the first round']],
];
const SPEECH_RULE = { be: 'am → was', cont: 'am + -ing → was + -ing', will: 'will → would', can: 'can → could', perf: 'have + past participle → had + past participle', past: 'simple past → past perfect (had + past participle)' };

// ---------------------------------------------------------------- para jumbles
// Original paragraphs in their correct order, with the clue that fixes it.
const PARAGRAPHS = [
  [['In 2016, India launched the Unified Payments Interface, or UPI.', 'At first, only a few banks and apps supported it.', 'Within five years, however, it was handling billions of payments every month.', 'Today, even small roadside vendors display a QR code for UPI payments.'], 'The launch comes first; "At first", "Within five years" and "Today" then follow in time order.'],
  [['Farmers across India watch the sky closely in early June.', 'This is because the monsoon brings most of the year\'s rainfall.', 'If the rains arrive late, sowing has to be delayed.', 'Such delays can reduce harvests and raise food prices.'], '"This is because" explains the first sentence, and "Such delays" refers back to the delayed sowing.'],
  [['Before an interview, research the company carefully.', 'Find out what it makes, who its customers are and what it values.', 'Then prepare examples from your projects that match those values.', 'With this preparation, your answers will sound specific rather than generic.'], 'The steps run in order ("Then"), and "this preparation" sums them up at the end.'],
  [['Before the printing press, books were copied by hand.', 'As a result, they were rare and expensive.', 'Gutenberg\'s press, built around 1440, changed this completely.', 'Books could now be produced quickly, and reading spread to ordinary people.'], '"As a result" follows the hand-copying; "changed this" needs the problem stated first; "now" shows the outcome.'],
  [['A tester reported that the app crashed whenever a user uploaded a large photo.', 'The developer first tried to reproduce the crash on her own phone.', 'Once she could make it happen every time, she traced it to a memory limit.', 'After she fixed the limit, the crash never appeared again.'], 'Report, then "first" reproduce, "Once" traced, "After" fixed: a strict sequence.'],
  [['Honeybees do much more than make honey.', 'As they move from flower to flower, they carry pollen with them.', 'This pollen fertilises the plants, allowing them to produce fruit and seeds.', 'Without bees, many of the crops we eat would yield far less food.'], '"This pollen" needs pollen mentioned before it; the conclusion about crops comes last.'],
  [['Reading for just twenty minutes a day can make a real difference.', 'Over a year, that adds up to more than a hundred hours.', 'In that time, an average reader can finish around twenty books.', 'That is why many successful people make daily reading a habit.'], '"That" refers to the twenty minutes; "In that time" refers to the hundred hours; "That is why" concludes.'],
  [['For years, the city\'s roads were jammed every morning.', 'To ease the problem, the government decided to build a metro line.', 'Construction took six years and cost several thousand crore rupees.', 'Since it opened, travel time across the city has nearly halved.'], 'Problem, decision, construction, result: "the problem", "Construction" and "Since it opened" each point back.'],
  [['Earlier, every company that wanted a website had to buy its own servers.', 'These machines were costly and often sat idle for most of the day.', 'Cloud computing changed this by letting companies rent computing power only when they need it.', 'As a result, even a two-person startup can now serve millions of users.'], '"These machines" refers to the servers; "changed this" needs the problem first; "As a result" ends it.'],
  [['Plastic was once hailed as a wonder material.', 'It was cheap, light and almost impossible to break.', 'Ironically, that same durability is now its biggest problem.', 'Discarded plastic can remain in the environment for hundreds of years.'], '"It" refers to plastic; "that same durability" refers to "impossible to break"; the last sentence explains the problem.'],
  [['In a group discussion, speaking first is not always an advantage.', 'What matters more is making points that move the discussion forward.', 'For example, a candidate who sums up the group\'s views clearly often impresses the panel.', 'So listen carefully, and speak when you have something useful to add.'], 'Claim, "What matters more", "For example", then "So" for the advice.'],
  [['Edward Jenner noticed that milkmaids who caught cowpox rarely caught smallpox.', 'In 1796, he tested this idea by giving a boy a small dose of cowpox.', 'When the boy was later exposed to smallpox, he did not fall ill.', 'This experiment led to the first vaccine, and eventually to smallpox being wiped out.'], 'Observation, test ("this idea"), result ("later"), then "This experiment" for the outcome.'],
  [['Two friends started a tiffin service from their hostel room.', 'Their home-style meals quickly became popular with other students.', 'Soon they could no longer cook enough food themselves, so they hired two cooks.', 'Within a year, the small service had grown into a company delivering across the city.'], '"Their" needs the friends introduced; "Soon" and "Within a year" continue the timeline.'],
  [['The sun heats water in seas, rivers and lakes.', 'This water turns into vapour and rises into the air.', 'As the vapour cools high above the ground, it forms clouds.', 'When the droplets in the clouds grow heavy, they fall back as rain.'], 'Each sentence picks up the last one\'s noun: water, vapour, clouds, rain.'],
  [['Many people use the same password for every account.', 'This is risky because one leaked password can unlock all of them.', 'A password manager solves the problem by creating a different strong password for each site.', 'You then need to remember only one master password.'], '"This is risky" refers to the habit; "the problem" needs the risk first; "then" follows the solution.'],
  [['Some stress before an exam is normal and can even help you focus.', 'Too much of it, however, makes it hard to recall what you have learnt.', 'Simple habits such as regular sleep and short breaks keep stress in check.', 'Students who follow them often find that they remember more on the day of the exam.'], '"Too much of it, however" contrasts with the first sentence; "follow them" refers to the habits.'],
  [['Chess is believed to have originated in India as a game called chaturanga.', 'From India, it travelled to Persia, where it became known as shatranj.', 'Arab traders then carried the game to Europe.', 'There, its rules slowly changed into the version played around the world today.'], 'The game\'s journey: India, Persia, then Europe; "There" refers to Europe.'],
  [['Rohan submitted his first project report to his manager.', 'She returned it the next day with many comments in red.', 'At first, he felt discouraged by the amount of criticism.', 'But after making the changes, he realised the report was far better than before.'], '"She" is the manager; "the next day", "At first" and "But after" keep the order.'],
  [['Electric scooters are becoming common on Indian roads.', 'One reason is that charging costs far less than buying petrol.', 'Another is that they need very little maintenance.', 'Together, these savings make them attractive to daily commuters.'], '"One reason" must come before "Another", and "Together, these savings" sums both up.'],
  [['Our college installed solar panels on its rooftops last year.', 'The panels now supply about half the electricity the campus uses.', 'As a result, the monthly power bill has dropped sharply.', 'The savings are being used to fund new computers for the labs.'], '"The panels" needs them installed first; "As a result" and "The savings" follow in order.'],
];
const LABELS = ['P', 'Q', 'R', 'S'];

// Deterministic per paragraph, so each paragraph appears once (expand()
// drops repeats of the same text).
function jumble(index) {
  let seed = index * 7919 + 17;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  if (order.every((v, i) => v === i)) [order[1], order[2]] = [order[2], order[1]];
  return order; // order[k] = which original sentence gets label k
}
const answerOrder = (order) => [0, 1, 2, 3].map((pos) => LABELS[order.indexOf(pos)]).join('');

const templates = [
  {
    id: 'vocab-synonym', topic: 'Vocabulary', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const i = r.int(0, VOCAB.length - 1); const e = VOCAB[i];
      return {
        p: { i },
        text: `Choose the word closest in meaning to the word in capitals:\n"${vocabSentence(e)}"`,
        answer: e[2],
        distractors: [e[3], ...e[4]],
        explanation: `"${e[0]}" means ${e[2]}. "${e[3]}" is its opposite, which is the usual trap in synonym questions.`,
      };
    },
    check: ({ i }) => VOCAB[i][2],
  },
  {
    id: 'vocab-antonym', topic: 'Vocabulary', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const i = r.int(0, VOCAB.length - 1); const e = VOCAB[i];
      return {
        p: { i },
        text: `Choose the word most nearly OPPOSITE in meaning to the word in capitals:\n"${vocabSentence(e)}"`,
        answer: e[3],
        distractors: [e[2], ...e[4]],
        explanation: `"${e[0]}" means ${e[2]}, so its opposite is "${e[3]}". Picking the synonym "${e[2]}" by mistake is the commonest slip when reading quickly.`,
      };
    },
    check: ({ i }) => VOCAB[i][3],
  },
  {
    id: 'idiom-meaning', topic: 'Idioms', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const i = r.int(0, IDIOMS.length - 1); const e = IDIOMS[i];
      return {
        p: { i },
        text: `What does the idiom "${e[0]}" mean in this sentence?\n"${e[1]}"`,
        answer: e[2],
        distractors: e[3],
        explanation: `"${cap(e[0])}" means ${e[2]}. Idioms rarely mean what the individual words say, so the literal-sounding options are traps.`,
      };
    },
    check: ({ i }) => IDIOMS[i][2],
  },
  {
    id: 'spelling-correct', topic: 'Spelling', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const i = r.int(0, SPELLING.length - 1); const e = SPELLING[i];
      return {
        p: { i },
        text: `Choose the correctly spelt word to fill the blank:\n"${SPELL_SENTENCES[e[0]]}"`,
        answer: e[0],
        distractors: e.slice(1),
        explanation: `The correct spelling is "${e[0]}". The other options drop or double a letter, or swap vowels: the mistakes examiners pick on purpose.`,
      };
    },
    check: ({ i }) => SPELLING[i][0],
  },
  {
    id: 'spelling-find-wrong', topic: 'Spelling', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const picks = r.shuffle([...Array(SPELLING.length).keys()]).slice(0, 4);
      const wrongIdx = r.int(1, 3);
      const bad = SPELLING[picks[0]][wrongIdx];
      return {
        p: { picks, wrongIdx },
        text: `Which of these words is spelt incorrectly?\n${[bad, ...picks.slice(1).map((k) => SPELLING[k][0])].sort().join(', ')}`,
        answer: bad,
        distractors: picks.slice(1).map((k) => SPELLING[k][0]),
        explanation: `"${bad}" should be spelt "${SPELLING[picks[0]][0]}". The other three are correct.`,
      };
    },
    check: ({ picks, wrongIdx }) => SPELLING[picks[0]][wrongIdx],
  },
  {
    id: 'since-for', topic: 'Sentence Completion', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const f = r.int(0, SINCE_FOR.length - 1); const frame = SINCE_FOR[f]; const name = r.pick(NAMES);
      const x = r.pick([...frame.since, ...frame.for]);
      const answer = frame.since.includes(x) ? 'since' : 'for';
      return {
        p: { f, x },
        text: `Fill in the blank:\n"${frame.text(name).replace('{x}', x)}"`,
        answer,
        distractors: ['since', 'for', 'from', 'during'].filter((w) => w !== answer),
        explanation: answer === 'since'
          ? `"${x}" is a point in time, so use "since". "For" is used with a length of time, such as "for two years".`
          : `"${x}" is a length of time, so use "for". "Since" is used with a point in time, such as "since 2019".`,
      };
    },
    check: ({ f, x }) => (isPointInTime(f, x) ? 'since' : 'for'),
  },
  {
    id: 'fixed-preposition', topic: 'Sentence Completion', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const i = r.int(0, PREPS.length - 1); const e = PREPS[i]; const name = r.pick(NAMES);
      const sentence = e[0].replace('{n}', name);
      const word = sentence.split('___')[0].trim().split(' ').pop();
      return {
        p: { i },
        text: `Choose the correct preposition:\n"${sentence}"`,
        answer: e[1],
        distractors: e[2],
        explanation: `In standard English we say "${word} ${e[1]}". Fixed pairs like this have to be learnt; the other options are common mistakes.`,
      };
    },
    check: ({ i }) => PREPS[i][1],
  },
  {
    id: 'article-sound', topic: 'Sentence Completion', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const an = ARTICLE_WORDS.filter((w) => w[1] === 'an'), a = ARTICLE_WORDS.filter((w) => w[1] === 'a');
      let [w1, w2] = [r.pick(an), r.pick(a)];
      if (r.int(0, 1)) [w1, w2] = [w2, w1];
      const name = r.pick(NAMES);
      const combo = (x, y) => `${x}, ${y}`;
      return {
        p: { w1: w1[0], w2: w2[0] },
        text: `Choose the correct articles for the two blanks:\n"${name} noticed ___ ${w1[0]} and ___ ${w2[0]} in the photograph."`,
        answer: combo(w1[1], w2[1]),
        distractors: [combo('a', 'a'), combo('an', 'an'), combo('a', 'an'), combo('an', 'a')],
        explanation: `The article depends on the first sound, not the first letter: "${w1[1]} ${w1[0]}" and "${w2[1]} ${w2[0]}". Silent h (hour, honest) takes "an"; a "you" sound (university, European) takes "a"; abbreviations follow how the letters are said (an MBA, a BTech).`,
      };
    },
    check: ({ w1, w2 }) => `${articleBySound(w1)}, ${articleBySound(w2)}`,
  },
  {
    id: 'error-spotting', topic: 'Error Spotting', companyTier: 'A', companyTags: MASS,
    generate(r) {
      const k = r.int(0, ERRORS.length - 1); const pat = ERRORS[k];
      const hasError = r.int(0, 3) > 0;
      const fill = { pl: r.pick(PLURALS), group: r.pick(GROUPS), name: r.pick(NAMES), city: r.pick(CITIES) };
      const sub = (s) => s.replace(/\{(\w+)\}/g, (_, key) => fill[key]);
      const parts = pat.parts.map((part) => sub(Array.isArray(part) ? part[hasError ? 1 : 0] : part));
      const errIdx = pat.parts.findIndex(Array.isArray);
      const options = [...parts, 'No error'];
      return {
        p: { k, hasError, fill },
        text: `Which part of the sentence has an error? If there is none, choose "No error".\n"${parts.join(' ')}"`,
        options,
        answer: hasError ? parts[errIdx] : 'No error',
        distractors: options,
        explanation: hasError
          ? `The error is in "${parts[errIdx]}". ${pat.why} Correct: "${sub(pat.parts[errIdx][0])}".`
          : `The sentence is correct. ${pat.why}`,
      };
    },
    check: ({ k, hasError, fill }) => {
      const part = ERRORS[k].parts.find(Array.isArray);
      return hasError ? part[1].replace(/\{(\w+)\}/g, (_, key) => fill[key]) : 'No error';
    },
  },
  {
    id: 'active-passive', topic: 'Active and Passive Voice', companyTier: 'A', companyTags: VERBAL,
    generate(r) {
      const v = r.pick(VERBS); const [agent, pluralAgent] = r.pick(AGENTS); const pluralObj = r.int(0, 1) === 1;
      const obj = v.obj[pluralObj ? 1 : 0]; const tense = r.pick(TENSES);
      const active = `${agent} ${activeVerb(v, tense, pluralAgent)} ${obj}.`;
      const correct = passiveSentence(v, tense, obj, pluralObj, agent);
      const others = r.shuffle(TENSES.filter((t) => t !== tense)).slice(0, 2).map((t) => passiveSentence(v, t, obj, pluralObj, agent));
      const agreement = BE_TABLE[tense][0] !== BE_TABLE[tense][1]
        ? passiveSentence(v, tense, obj, !pluralObj, agent)
        : `${cap(obj)} ${BE_TABLE[tense][0]} ${v.base} by ${agent.toLowerCase()}.`;
      return {
        p: { verb: v.base, tense, obj, pluralObj, agent },
        text: `Choose the passive form of:\n"${active}"`,
        answer: correct,
        distractors: [agreement, ...others],
        explanation: `The tense stays the same (${tense}); only the voice changes. In the passive, the object "${obj}" becomes the subject, the verb becomes "${passiveVerb(v, tense, pluralObj)}", and the doer moves to "by ${agent.toLowerCase()}".`,
      };
    },
    check: ({ verb, tense, obj, pluralObj, agent }) => {
      const v = VERBS.find((x) => x.base === verb);
      return `${obj[0].toUpperCase()}${obj.slice(1)} ${BE_TABLE[tense][pluralObj ? 1 : 0]} ${v.pp} by ${agent.toLowerCase()}.`;
    },
  },
  {
    id: 'reported-speech', topic: 'Reported Speech', companyTier: 'B', companyTags: VERBAL,
    generate(r) {
      const i = r.int(0, SPEECH.length - 1); const [kind, direct, reported, wrong] = SPEECH[i];
      const [name, pron, poss] = r.pick(PEOPLE);
      const fill = (s) => s.replace('{poss}', poss);
      const build = (clause, who = pron) => `${name} said that ${who} ${fill(clause)}.`;
      return {
        p: { i, name, pron, poss },
        text: `Choose the correct indirect (reported) form:\n${name} said, "I ${direct}."`,
        answer: build(reported),
        distractors: [build(wrong[0]), build(wrong[1]), `${name} said that I ${fill(reported)}.`],
        explanation: `When the reporting verb is in the past ("said"), the tense moves one step back: ${SPEECH_RULE[kind]}. "I" becomes "${pron}"${direct.includes('my') ? `, "my" becomes "${poss}"` : ''}${direct.includes('this') ? ', and "this" becomes "that"' : ''}.`,
      };
    },
    check: ({ i, name, pron, poss }) => `${name} said that ${pron} ${SPEECH[i][2].replace('{poss}', poss)}.`,
  },
  {
    id: 'para-jumble', topic: 'Para Jumbles', companyTier: 'B', companyTags: ['TCS', 'Infosys', 'Capgemini', 'Accenture'],
    counter: 0,
    generate(r) {
      const idx = this.counter++ % PARAGRAPHS.length;
      const [sentences, clue] = PARAGRAPHS[idx];
      const order = jumble(idx);
      const answer = answerOrder(order);
      const swaps = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3]].map(([a, b]) => { const s = answer.split(''); [s[a], s[b]] = [s[b], s[a]]; return s.join(''); });
      return {
        p: { idx },
        text: `Arrange the sentences in the most logical order:\n${LABELS.map((l, k) => `${l}: ${sentences[order[k]]}`).join('\n')}`,
        answer,
        distractors: r.shuffle(swaps),
        explanation: `Correct order: ${answer}. ${clue}`,
      };
    },
    check: ({ idx }) => answerOrder(jumble(idx)),
  },
];

module.exports = templates.map((t) => ({ ...t, module: 'aptitude' }));
module.exports.banks = { VOCAB, IDIOMS, SPELLING, PREPS, ARTICLE_WORDS, ERRORS, PARAGRAPHS, articleBySound };
