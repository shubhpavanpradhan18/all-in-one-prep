// Business Skills: the knowledge and judgement non-technical roles test
// (business process, operations, sales, analyst and support roles):
// business basics, marketing, finance, workplace emails, customer service
// and situational judgement.
//
// Conceptual and judgement questions, so verify.js lists them for human
// review. Number-based questions (business maths, data tables, Excel
// formulas) are generated and checked in code: seed/generators/business.js.
//
// Written as m(topic, tier, question, answer, [three wrong options], explanation).

const TAGS = ['TCS', 'Infosys', 'Accenture', 'Cognizant', 'Capgemini', 'Wipro'];

const m = (topic, companyTier, questionText, answer, wrong, explanation) => ({ topic, companyTier, questionText, answer, wrong, explanation });

const QUESTIONS = [
  // ---------- Business Basics ----------
  m('Business Basics', 'A', 'What does B2B mean?',
    'A business selling to other businesses', ['A business selling directly to consumers', 'Two branches of the same bank', 'A business that sells only online'],
    'B2B (business-to-business) companies sell to other companies, such as an IT firm serving a bank. B2C companies sell to individual consumers.'),
  m('Business Basics', 'A', 'What is outsourcing?',
    'Paying another firm to do work done in-house', ['Selling the same products in other countries', 'Hiring only part-time staff for every team', 'Moving the head office to a cheaper city'],
    'Companies outsource work such as customer support or payroll to specialist firms, often to cut costs or focus on their core business. Indian BPO and IT services firms are built on this.'),
  m('Business Basics', 'A', 'What does a Service Level Agreement (SLA) define?',
    'The service levels a provider promises', ['The salary band of each team member on the project', 'The price at which the company\'s shares are traded', 'The holidays and leave days agreed for the year'],
    'An SLA sets measurable promises, for example "respond to every ticket within 4 hours". Missing SLAs can mean penalties, so operations teams track them closely.'),
  m('Business Basics', 'B', 'What is a KPI?',
    'A measurable value that shows how well a goal is being met', ['A legal contract signed between two partner companies', 'A type of short-term loan taken by a company', 'A standard internal email template for reports'],
    'Key performance indicators turn goals into numbers to track, such as average handling time in a call centre or monthly sales per executive.'),
  m('Business Basics', 'B', 'A company\'s market share is best described as…',
    'Its sales as a percentage of total sales in its market', ['The number of shares it has issued to investors', 'Its profit as a percentage of its own revenue', 'The share of its staff who work in the sales team'],
    'If total smartphone sales are ₹100 crore and a brand sells ₹25 crore, its market share is 25%.'),
  m('Business Basics', 'B', 'What is the main difference between a startup and an established company, from a new joiner\'s point of view?',
    'Broader, faster-changing roles with less process', ['Startups never pay salaries on time to new joiners', 'Established companies have no managers or reviews', 'Startups do not need any customers to keep running'],
    'In a startup you often cover several areas with little structure; established firms have defined roles, training and processes. Interviewers like candidates who know which suits them and why.'),
  m('Business Basics', 'B', 'What does "scalable" mean for a business model?',
    'Revenue can grow much faster than costs', ['It can only ever serve customers in one city', 'Its prices automatically go up every year', 'It needs a new office for every new customer'],
    'Software and platforms scale well because serving one more customer costs little. A business where every new customer needs proportional new staff scales less easily.'),
  m('Business Basics', 'C', 'What does the SWOT framework look at?',
    'Strengths, weaknesses, opportunities and threats', ['Sales, wages, operations and taxes', 'Suppliers, workers, owners and traders', 'Strategy, workflow, objectives and timelines'],
    'SWOT looks inward (strengths, weaknesses) and outward (opportunities, threats). It is a common structure for answering "analyse this company" in interviews and group discussions.'),
  m('Business Basics', 'C', 'A company that makes most of its money from a monthly fee for continued access is using which model?',
    'Subscription', ['Freemium only', 'Franchise', 'Commission'],
    'Netflix, Spotify and most SaaS tools charge recurring fees for access. Freemium offers a free tier and charges for extras; many subscription products use both.'),

  // ---------- Marketing ----------
  m('Marketing', 'A', 'What are the 4 Ps of the marketing mix?',
    'Product, price, place and promotion', ['Planning, people, profit and process', 'Price, promotion, packaging and profit', 'Product, process, partners and payment'],
    'The classic marketing mix: what you sell, what it costs, where it is sold, and how people hear about it.'),
  m('Marketing', 'B', 'What is market segmentation?',
    'Dividing customers into groups with similar needs or traits', ['Splitting a company into separate departments by function', 'Selling the same product at one price in every market', 'Opening a shop in every market area of a single city'],
    'Segments might be by age, income, location or behaviour. Companies then target the segments they can serve best, such as students for a budget phone.'),
  m('Marketing', 'B', 'In a sales funnel, which stage usually has the most people?',
    'Awareness', ['Purchase', 'Repeat purchase', 'Referral'],
    'Many people hear of a product (awareness), fewer consider it, fewer still buy. Marketers track conversion rates between stages to find where they lose people.'),
  m('Marketing', 'B', 'A brand pays well-known Instagram creators to show its product. What is this called?',
    'Influencer marketing', ['Cold calling', 'Direct mail', 'Trade discounting'],
    'Influencer marketing borrows the trust creators have with their followers. Brands judge it on reach, engagement and sales from tracked links or codes.'),
  m('Marketing', 'C', 'What is customer acquisition cost (CAC)?',
    'The average spend needed to win one new customer', ['The price a customer pays for the product', 'The cost of making one unit of the product', 'The salary of the sales team'],
    'If a company spends ₹2,00,000 on marketing and gains 400 customers, its CAC is ₹500. It is compared with how much a customer is worth over time (lifetime value).'),
  m('Marketing', 'C', 'A company lowers its price far below rivals to win customers quickly, planning to raise it later. What is this strategy called?',
    'Penetration pricing', ['Premium pricing', 'Skimming', 'Cost-plus pricing'],
    'Penetration pricing trades early profit for market share. Skimming does the opposite: start high for early adopters, then lower the price.'),
  m('Marketing', 'B', 'What does a USP describe?',
    'What sets a product apart in a way customers value', ['The legal name a product is registered under with the government', 'The production cost of each unit made in the factory', 'The shipping method the company uses for all its deliveries'],
    'A unique selling proposition answers "why buy this instead of the alternatives?", such as "delivery in 10 minutes".'),

  // ---------- Finance Basics ----------
  m('Finance Basics', 'A', 'What is the difference between revenue and profit?',
    'Revenue is money from sales; profit is what\'s left after costs', ['They mean exactly the same thing in company accounts', 'Profit is money from sales; revenue is what remains after costs', 'Revenue counts only cash sales; profit also counts credit sales'],
    'A shop that sells ₹10 lakh of goods has ₹10 lakh revenue. If its costs are ₹8 lakh, its profit is ₹2 lakh.'),
  m('Finance Basics', 'B', 'Which statement shows a company\'s assets, liabilities and equity at a point in time?',
    'The balance sheet', ['The profit and loss statement', 'The cash flow statement', 'The sales invoice'],
    'The balance sheet is a snapshot: assets = liabilities + equity. The profit and loss statement covers a period, and the cash flow statement tracks cash in and out.'),
  m('Finance Basics', 'B', 'Which of these is a fixed cost for a café?',
    'Monthly rent', ['Coffee beans', 'Milk', 'Paper cups'],
    'Fixed costs stay the same whatever the sales (rent, salaries). Variable costs rise with each cup sold (beans, milk, cups).'),
  m('Finance Basics', 'B', 'What does GST stand for in India?',
    'Goods and Services Tax', ['General Sales Tax', 'Government Service Tariff', 'Gross State Tax'],
    'GST, introduced in 2017, replaced many indirect taxes with one tax on the supply of goods and services, charged at different rates.'),
  m('Finance Basics', 'C', 'A company is profitable on paper but cannot pay its suppliers this month. What is the most likely problem?',
    'Cash flow: customers haven\'t paid yet', ['Its revenue is too high for its size', 'It has hired too few employees', 'Its profit margin is set far too high'],
    'Profit counts sales when made, even if customers pay later. Cash flow is the money actually received. Many profitable businesses fail because cash runs out.'),
  m('Finance Basics', 'C', 'What is working capital?',
    'Current assets minus current liabilities', ['Total money invested by the founders', 'The value of all company buildings', 'The yearly salary bill'],
    'Working capital measures whether a company can cover its short-term bills (suppliers, wages) from short-term assets (cash, money owed by customers, stock).'),
  m('Finance Basics', 'B', 'Accounts payable are…',
    'Amounts the company owes to its suppliers', ['Amounts that customers owe to the company', 'The company\'s current balance in the bank', 'Taxes refunded to it by the government'],
    'Payable = the company must pay. Receivable = the company will receive. Many BPO finance roles (procure-to-pay, order-to-cash) are built around these.'),
  m('Finance Basics', 'C', 'What does depreciation represent?',
    'Spreading an asset\'s cost over its useful life', ['A fall in the company\'s share price over a year', 'Money the company has lost to fraud or theft', 'A discount offered to loyal or bulk customers'],
    'A laptop bought for ₹60,000 and used for 3 years might be charged as ₹20,000 a year, matching its cost to the years it earns money.'),

  // ---------- Business Communication ----------
  m('Business Communication', 'A', 'Which subject line is best for an email asking your manager for leave?',
    'Leave request: 12–13 Dec', ['Hi, a quick question', 'URGENT!!! PLEASE READ NOW', 'Need something from you'],
    'A good subject line says what the email is about and anything time-bound, so the reader can act without opening it first.'),
  m('Business Communication', 'A', 'When should you use "Reply all"?',
    'Only when everyone needs your reply', ['Always, so that nobody feels left out', 'Never, because it is considered rude', 'Only when you are replying to customers'],
    'Reply all fills many inboxes. Use it when the whole group needs the information; otherwise reply only to the sender.'),
  m('Business Communication', 'B', 'Which closing line is most professional for an email to a client?',
    'Happy to help with any questions.', ['Reply fast, I am waiting on this.', 'That\'s all for now, bye bye!!', 'Whatever works for you guys, idk.'],
    'A clear, polite closing invites the next step. Avoid slang, demands and excess punctuation in client emails.'),
  m('Business Communication', 'B', 'You need a reply by Friday. Where should that request go in your email?',
    'Near the top, stated clearly with the date', ['Hidden at the end of the last paragraph', 'Only as the last word of the subject line', 'Nowhere, because deadlines sound rude'],
    'Busy readers skim. Put the action and deadline early ("Could you confirm the numbers by Friday, 15 December?").'),
  m('Business Communication', 'B', 'What does "CC" mean when sending an email?',
    'Copying someone who should know but need not act', ['A confidential copy hidden from the other recipients', 'A request for urgent action from everyone in the list', 'An automatic reply sent while you are on leave'],
    'CC keeps people informed. BCC hides recipients from each other, which suits mass emails to people who don\'t know each other.'),
  m('Business Communication', 'C', 'You made a mistake in a report sent to a client. What is the best email response?',
    'Own the error, give the correction and say how you\'ll prevent it', ['Wait and hope that the client does not notice the mistake', 'Explain that a teammate prepared the numbers, not you', 'Send a long apology, without the corrected figures'],
    'Own it, fix it, prevent it. A short, factual correction keeps trust; hiding or blaming damages it.'),
  m('Business Communication', 'B', 'Which sentence is the most concise?',
    'Please send the report by Monday.', ['I am writing this email to kindly request that you please send me the report by Monday if possible.', 'It would be appreciated if the report could possibly be sent by Monday.', 'Report Monday send please kindly.'],
    'Short, direct sentences in the active voice are clearer and still polite.'),

  // ---------- Customer Service ----------
  m('Customer Service', 'A', 'A customer is angry because their order is late. What should you do first?',
    'Listen, acknowledge their frustration and apologise', ['Explain that delays like this are common for everyone', 'Transfer the call immediately to another department', 'Tell them to check the tracking page on the website'],
    'An upset customer first needs to feel heard. Then find the facts and offer a solution. Jumping to excuses usually makes it worse.'),
  m('Customer Service', 'B', 'What is "first call resolution"?',
    'Solving the issue in the first contact, with no follow-up', ['Answering the phone within the first ring, every time', 'The first call that each agent takes in a shift', 'Calling the customer before they have to call you'],
    'It is a key support KPI: customers are happier and costs fall when issues are fixed in one go.'),
  m('Customer Service', 'B', 'A customer asks for something your company\'s policy does not allow. What is the best response?',
    'Explain politely and offer the closest alternative', ['Say no firmly and end the conversation politely', 'Promise it anyway, so the customer stays happy', 'Tell them the policy is not your fault and move on'],
    'Customers accept a "no" better when they understand why and get a useful option. Never promise what you cannot deliver.'),
  m('Customer Service', 'C', 'Which metric asks customers how likely they are to recommend the company?',
    'Net Promoter Score (NPS)', ['Average handling time', 'First call resolution', 'Service level'],
    'NPS asks for a 0–10 rating. Promoters (9–10) minus detractors (0–6), as percentages, gives the score.'),
  m('Customer Service', 'B', 'You don\'t know the answer to a customer\'s question. What should you say?',
    'That you\'ll find out and reply by a set time', ['Give your best guess so the call ends quickly', 'Say it is not your department and end the call', 'Tell them to search online for the answer'],
    'Honesty plus a committed follow-up builds trust. A wrong guess creates a second, bigger problem.'),
  m('Customer Service', 'C', 'Average handling time (AHT) in a support team is rising. What is the most useful first step?',
    'Find which call types take longest', ['Tell every agent to end their calls faster', 'Stop taking new calls in the afternoon', 'Hire more managers to watch the agents'],
    'Data first: perhaps one new issue type needs a script or tool. Pushing agents to rush can lower AHT but hurt resolution and satisfaction.'),

  // ---------- Situational Judgement ----------
  m('Situational Judgement', 'B', 'You are new and your manager gives you a task with unclear instructions. What do you do?',
    'Ask specific questions to confirm the goal', ['Start immediately and guess what is probably wanted', 'Wait until the manager comes back to explain it again', 'Ask a more experienced colleague to do it instead'],
    'Clarifying early saves rework. Specific questions ("Is this for the client or internal?") show initiative without seeming lost.'),
  m('Situational Judgement', 'B', 'A teammate keeps missing their part of a shared task, putting the deadline at risk. What is the best first step?',
    'Talk to them privately and agree a plan together', ['Complain to the manager about them straight away', 'Quietly do their part of the work yourself every time', 'Tell the rest of the team about the problem in a meeting'],
    'A private conversation often reveals a fixable problem. Escalate if it continues, with facts.'),
  m('Situational Judgement', 'C', 'You notice an error in data that your senior has already sent to a client. What do you do?',
    'Tell your senior promptly, with the correct figures', ['Email the client yourself with the corrected data', 'Say nothing, since the data has already been sent', 'Mention the mistake in the next weekly team meeting'],
    'Raise it quickly with the person accountable, and bring the solution. Going around them or staying silent both cause bigger problems.'),
  m('Situational Judgement', 'B', 'Two urgent tasks arrive at once from two different managers. What should you do?',
    'Tell both and ask them to agree a priority', ['Pick the task you find more interesting', 'Work on both slowly at the same time', 'Wait until one manager asks again'],
    'Conflicting priorities are for the people who set them to resolve. Making it visible early protects you and the work.'),
  m('Situational Judgement', 'C', 'A customer offers you a gift for solving their problem quickly. What should you do?',
    'Follow the company\'s gift policy', ['Accept it, since you earned it with good work', 'Accept it, but keep it secret from your team', 'Ask whether they could give cash instead'],
    'Most companies limit gifts to avoid conflicts of interest. Follow the policy, and thank the customer for the kind thought.'),
  m('Situational Judgement', 'B', 'You will miss a deadline because of a problem you couldn\'t foresee. When should you tell your manager?',
    'As soon as you know, with a new estimate', ['On the morning of the deadline day', 'After the deadline has already passed', 'Only if your manager asks about it'],
    'Early warning gives the manager options (more help, a new date, a reduced scope). Late surprises remove them.'),
  m('Situational Judgement', 'C', 'You find that a colleague is sharing confidential client data on a personal messaging app. What should you do?',
    'Report it to your manager or the compliance team', ['Ignore it, since it is their own responsibility', 'Post about it in the team chat so everyone knows', 'Copy the data yourself so you have evidence of it'],
    'Data protection breaches put clients and the company at risk. Use the official route; do not spread or copy the data yourself.'),
];

function seededShuffle(list, seed) {
  const a = [...list]; let s = seed;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807 + 11) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

module.exports = QUESTIONS.map((q, i) => ({
  module: 'business',
  type: 'mcq',
  topic: q.topic,
  companyTier: q.companyTier,
  companyTags: TAGS,
  questionText: q.questionText,
  options: seededShuffle([q.answer, ...q.wrong], i * 41 + 7),
  correctAnswer: q.answer,
  explanation: q.explanation,
}));
