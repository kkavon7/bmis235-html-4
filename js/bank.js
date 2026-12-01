// Question generators. Every call makes a fresh problem with new numbers.
// Each question: { topic, type, label, prompt, kind:'num'|'mc', answer, unit,
//                  choices, steps[], traps[{value, why}] }

const R = {
  int: (a, b, step = 1) => a + step * Math.floor(Math.random() * (Math.floor((b - a) / step) + 1)),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  shuffle: arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
};
const $ = n => {
  const a = Math.round(Math.abs(n) * 100) / 100;
  const s = Number.isInteger(a) ? a.toLocaleString("en-US") : a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (n < 0 ? "-$" : "$") + s;
};
const r2 = n => Math.round(n * 100) / 100;
const r1 = n => Math.round(n * 10) / 10;
const NAMES = ["Jordan", "Maya", "Tyler", "Sofia", "Marcus", "Ella", "Devin", "Priya", "Luis", "Hannah"];

function taxOn(ti) {
  let tax = 0, low = 0;
  const parts = [];
  for (const [top, rate] of TAX.brackets) {
    if (ti <= low) break;
    const slice = Math.min(ti, top) - low;
    tax += slice * rate;
    parts.push({ low, high: Math.min(ti, top), slice, rate, amt: slice * rate });
    low = top;
  }
  return { tax: r2(tax), parts };
}
function marginalRate(ti) {
  for (const [top, rate] of TAX.brackets) if (ti <= top) return rate;
}
function bracketSteps(ti) {
  const { tax, parts } = taxOn(ti);
  const lines = parts.map(p => `${(p.rate * 100).toFixed(0)}% × ${$(p.slice)} (from ${$(p.low)} to ${$(p.high)}) = ${$(p.amt)}`);
  lines.push(`Add them up: total tax = ${$(tax)}`);
  return lines;
}

// ---------------- INDIVIDUAL INCOME TAXES ----------------
const TAX_GENS = {
  agi() {
    const n = R.pick(NAMES), wages = R.int(38000, 90000, 500), interest = R.int(200, 2400, 50),
      gift = R.int(1000, 8000, 500), ira = R.int(1000, 6000, 500), sli = R.int(400, 2500, 100);
    const gross = wages + interest, agi = gross - ira - sli;
    return {
      topic: "Taxes", type: "agi", label: "Adjusted gross income (AGI)", kind: "num", unit: "$",
      prompt: `${n} earned ${$(wages)} in wages and ${$(interest)} of bank interest. ${n}'s grandparents also gave a ${$(gift)} cash gift. ${n} put ${$(ira)} into a traditional IRA and paid ${$(sli)} of student loan interest. What is ${n}'s AGI?`,
      answer: agi,
      steps: [
        `Gross income = wages + interest = ${$(wages)} + ${$(interest)} = ${$(gross)}. The gift is NOT income for the person receiving it, so leave it out.`,
        `Adjustments (above-the-line) = traditional IRA ${$(ira)} + student loan interest ${$(sli)} = ${$(ira + sli)}`,
        `AGI = ${$(gross)} − ${$(ira + sli)} = ${$(agi)}`
      ],
      traps: [
        { value: agi + gift, why: "You counted the gift as income. Gifts received are excluded from gross income." },
        { value: gross, why: "You found gross income but forgot to subtract the adjustments (IRA + student loan interest)." },
        { value: agi - TAX.standardDeduction, why: "You subtracted the standard deduction. That comes AFTER AGI, it's how you get taxable income." },
        { value: gross - ira, why: "You forgot the student loan interest adjustment." },
        { value: gross - sli, why: "You forgot the traditional IRA adjustment." }
      ]
    };
  },
  taxableIncome() {
    const n = R.pick(NAMES), agi = R.int(42000, 120000, 500);
    const itemizeBigger = Math.random() < 0.4;
    const mort = itemizeBigger ? R.int(9000, 14000, 100) : R.int(2000, 6000, 100);
    const salt = R.int(2500, 6000, 100), charity = R.int(300, 3000, 100);
    const itemized = mort + salt + charity, ded = Math.max(itemized, TAX.standardDeduction);
    const ti = agi - ded;
    return {
      topic: "Taxes", type: "taxableIncome", label: "Taxable income (standard vs itemized)", kind: "num", unit: "$",
      prompt: `${n} is single with an AGI of ${$(agi)}. Possible itemized deductions: mortgage interest ${$(mort)}, state and local taxes ${$(salt)}, charitable gifts ${$(charity)}. The ${TAX.year} standard deduction for a single filer is ${$(TAX.standardDeduction)}. What is ${n}'s taxable income?`,
      answer: ti,
      steps: [
        `Itemized total = ${$(mort)} + ${$(salt)} + ${$(charity)} = ${$(itemized)}`,
        `Compare to the standard deduction ${$(TAX.standardDeduction)}. Take the BIGGER one: ${$(ded)} (${itemized > TAX.standardDeduction ? "itemize" : "standard"})`,
        `Taxable income = AGI ${$(agi)} − ${$(ded)} = ${$(ti)}`
      ],
      traps: [
        { value: agi - Math.min(itemized, TAX.standardDeduction), why: "You used the SMALLER deduction. You always take whichever is bigger, standard or itemized." },
        { value: agi - itemized - TAX.standardDeduction, why: "You subtracted both. It's one or the other, not both." },
        { value: agi, why: "You didn't subtract any deduction." }
      ]
    };
  },
  taxLiability() {
    const ti = R.int(25000, 140000, 250);
    const { tax } = taxOn(ti), m = marginalRate(ti);
    return {
      topic: "Taxes", type: "taxLiability", label: "Tax from the brackets", kind: "num", unit: "$",
      prompt: `A single filer has taxable income of ${$(ti)}. Using the ${TAX.year} brackets below, what is the income tax (before credits)?` + bracketTable(),
      answer: tax,
      steps: ["Each rate only applies to the slice of income inside that bracket:", ...bracketSteps(ti)],
      traps: [
        { value: ti * m, why: `You multiplied ALL the income by the top rate (${m * 100}%). Brackets are progressive, each rate only hits its own slice.` },
        { value: (ti - TAX.standardDeduction > 0) ? taxOn(ti - TAX.standardDeduction).tax : null, why: "You subtracted the standard deduction again. This is already TAXABLE income, deductions are already taken out." }
      ]
    };
  },
  effectiveRate() {
    const ti = R.int(30000, 150000, 500);
    const { tax } = taxOn(ti), m = marginalRate(ti), eff = r1(tax / ti * 100);
    return {
      topic: "Taxes", type: "effectiveRate", label: "Average (effective) vs marginal rate", kind: "num", unit: "%",
      prompt: `A single filer has taxable income of ${$(ti)} and owes ${$(tax)} in income tax. What is the average (effective) tax rate? Answer as a percent, one decimal (like 11.4).`,
      answer: eff,
      steps: [`Average tax rate = total tax ÷ taxable income = ${$(tax)} ÷ ${$(ti)} = ${eff}%`, `The marginal rate (the rate on the next dollar) would be ${m * 100}%. That's a different thing.`],
      traps: [{ value: m * 100, why: `That's the MARGINAL rate (the top bracket the person reaches). Average rate = total tax ÷ taxable income.` }]
    };
  },
  marginalRate() {
    const ti = R.int(20000, 220000, 500), m = marginalRate(ti) * 100;
    return {
      topic: "Taxes", type: "marginalRate", label: "Average (effective) vs marginal rate", kind: "num", unit: "%",
      prompt: `A single filer has taxable income of ${$(ti)}. What is their MARGINAL tax rate? (Enter the percent, like 22.)` + bracketTable(),
      answer: m,
      steps: [`Find the bracket that ${$(ti)} lands in. The marginal rate is the rate on the last (next) dollar earned: ${m}%`],
      traps: [{ value: r1(taxOn(ti).tax / ti * 100), why: "That's the AVERAGE rate. The marginal rate is just the rate of the highest bracket you reach." }]
    };
  },
  refund() {
    const ti = R.int(30000, 95000, 500), { tax } = taxOn(ti), m = marginalRate(ti);
    const credit = R.pick([500, 1000, 1500, 2000, 2500]);
    const owed = Math.max(0, tax - credit);
    const withheld = Math.round((owed + R.int(-1800, 1800, 50)) / 10) * 10;
    const ans = r2(withheld - owed);
    return {
      topic: "Taxes", type: "refund", label: "Refund or amount owed", kind: "num", unit: "$",
      prompt: `A single filer's tax before credits is ${$(tax)}. They qualify for a ${$(credit)} tax credit, and their employer withheld ${$(withheld)} during the year. Do they get a refund or owe? Enter a REFUND as a positive number and an amount OWED as a negative number.`,
      answer: ans,
      steps: [
        `A credit comes off the tax dollar for dollar: ${$(tax)} − ${$(credit)} = ${$(owed)} actual tax`,
        `Compare to what was already paid through withholding: ${$(withheld)} − ${$(owed)} = ${$(ans)}`,
        ans >= 0 ? `Positive, so it's a refund of ${$(ans)}.` : `Negative, so they owe ${$(-ans)}.`
      ],
      traps: [
        { value: r2(withheld - tax), why: "You forgot to subtract the tax credit." },
        { value: r2(withheld - (tax - credit * m)), why: `You treated the credit like a deduction (credit × ${m * 100}%). Credits come off the tax dollar for dollar.` },
        { value: -ans, why: "Right size, wrong sign. Withholding bigger than the tax = refund (positive). Tax bigger than withholding = you owe (negative)." }
      ]
    };
  },
  deductionVsCredit() {
    const amt = R.pick([1000, 1500, 2000, 2500, 3000, 4000]), m = R.pick([0.12, 0.22, 0.24]);
    return {
      topic: "Taxes", type: "deductionVsCredit", label: "Deduction vs credit", kind: "num", unit: "$",
      prompt: `Someone in the ${m * 100}% marginal bracket gets a ${$(amt)} tax DEDUCTION. How much tax does it actually save them?`,
      answer: amt * m,
      steps: [`A deduction lowers taxable income, so it saves deduction × marginal rate = ${$(amt)} × ${m * 100}% = ${$(amt * m)}`, `A ${$(amt)} CREDIT would save the full ${$(amt)}. That's why a credit is worth more than a deduction of the same size.`],
      traps: [{ value: amt, why: "That's what a CREDIT would save. A deduction only saves deduction × your marginal rate." }]
    };
  },
  fica() {
    const wages = R.int(20000, 90000, 500), ans = r2(wages * TAX.ficaRate);
    return {
      topic: "Taxes", type: "fica", label: "FICA (Social Security + Medicare)", kind: "num", unit: "$",
      prompt: `An employee earns ${$(wages)} in wages. How much FICA tax is withheld from the employee's pay? (Social Security 6.2% + Medicare 1.45%)`,
      answer: ans,
      steps: [`Employee FICA = 6.2% + 1.45% = 7.65%`, `${$(wages)} × 7.65% = ${$(ans)}`],
      traps: [
        { value: r2(wages * 0.153), why: "15.3% is the employee AND employer share together (or a self-employed person). The employee only pays 7.65%." },
        { value: r2(wages * 0.062), why: "You only did Social Security. Add Medicare (1.45%)." }
      ]
    };
  },
  taxConcept() {
    const bank = [
      { q: "Which of these is EXCLUDED from gross income?", answer: "A cash gift from a relative", wrong: ["Wages from a part-time job", "Interest from a savings account", "Tips from a restaurant job"], why: "Gifts and inheritances received are not taxable income to the person who gets them." },
      { q: "Which is an adjustment to income (subtracted to get AGI)?", answer: "Student loan interest paid", wrong: ["Mortgage interest", "Charitable donations", "State and local taxes"], why: "Student loan interest (up to $2,500) is above the line. The other three are itemized deductions, taken after AGI." },
      { q: "The U.S. federal income tax is progressive. That means...", answer: "Higher slices of income are taxed at higher rates", wrong: ["Everyone pays the same percent", "Rates go down as income goes up", "Only wages are taxed"], why: "Progressive = the rate goes up as income goes up, slice by slice." },
      { q: "Which is worth more to a taxpayer in the 22% bracket?", answer: "A $1,000 tax credit", wrong: ["A $1,000 tax deduction", "They're worth the same", "It depends on withholding"], why: "The credit saves $1,000. The deduction saves only $1,000 × 22% = $220." },
      { q: "Getting a big tax refund usually means...", answer: "Too much tax was withheld during the year", wrong: ["You earned less money", "The government gave you a bonus", "You paid less tax than you owed"], why: "A refund is just your own overpaid money coming back, like an interest-free loan to the government." },
      { q: "A traditional IRA contribution versus a Roth IRA contribution:", answer: "Traditional can lower taxes now; Roth withdrawals are tax-free later", wrong: ["Roth lowers taxes now; traditional is tax-free later", "Both lower taxes now", "Neither has tax benefits"], why: "Traditional = tax-deferred (deduct now, taxed later). Roth = after-tax now, qualified withdrawals tax-free." },
      { q: "You should itemize deductions when...", answer: "Your itemized total is bigger than your standard deduction", wrong: ["You own a home, always", "Your income is over $100,000", "You have any charitable gifts"], why: "Pick whichever is bigger. Most people take the standard deduction." },
      { q: "Taxable income is found by...", answer: "AGI minus the standard or itemized deduction", wrong: ["Gross income minus withholding", "Wages minus FICA", "AGI minus tax credits"], why: "Gross income → minus adjustments = AGI → minus deductions = taxable income → apply brackets → minus credits." }
    ];
    return mcQ("Taxes", "taxConcept", "Tax concepts", R.pick(bank));
  }
};

function bracketTable() {
  let low = 0, rows = "";
  for (const [top, rate] of TAX.brackets) {
    if (top > 300000) { rows += `<tr><td>${(rate * 100).toFixed(0)}%</td><td>over ${$(low)}</td></tr>`; break; }
    rows += `<tr><td>${(rate * 100).toFixed(0)}%</td><td>${$(low)} to ${$(top)}</td></tr>`;
    low = top;
  }
  return `<table class="brackets"><caption>${TAX.year} single filer brackets (partial)</caption><tr><th>Rate</th><th>Taxable income</th></tr>${rows}</table>`;
}

// ---------------- PERSONAL FINANCIAL PLANNING ----------------
const PFP_GENS = {
  netWorth() {
    const n = R.pick(NAMES);
    const checking = R.int(800, 6000, 100), car = R.int(4000, 18000, 500), retire = R.int(2000, 25000, 500),
      stuff = R.int(1500, 6000, 250), cc = R.int(300, 4000, 50), carLoan = R.int(2000, 14000, 250),
      student = R.int(8000, 40000, 500), rent = R.int(700, 1400, 25);
    const assets = checking + car + retire + stuff, liab = cc + carLoan + student, nw = assets - liab;
    return {
      topic: "Financial planning", type: "netWorth", label: "Net worth (balance sheet)", kind: "num", unit: "$",
      prompt: `${n} has: checking ${$(checking)}, car worth ${$(car)}, 401(k) ${$(retire)}, furniture & electronics ${$(stuff)}, credit card balance ${$(cc)}, car loan ${$(carLoan)}, student loans ${$(student)}, and pays ${$(rent)}/month rent. What is ${n}'s net worth? (Can be negative.)`,
      answer: nw,
      steps: [
        `Assets = ${$(checking)} + ${$(car)} + ${$(retire)} + ${$(stuff)} = ${$(assets)}`,
        `Liabilities = ${$(cc)} + ${$(carLoan)} + ${$(student)} = ${$(liab)}`,
        `Rent is a monthly EXPENSE (cash flow statement), not a liability. Leave it out.`,
        `Net worth = assets − liabilities = ${$(assets)} − ${$(liab)} = ${$(nw)}`
      ],
      traps: [
        { value: nw - rent, why: "You counted rent as a liability. Rent is a living expense on the cash flow statement, not a debt you owe." },
        { value: nw - rent * 12, why: "You counted a year of rent as a liability. Rent is an expense, not a debt." },
        { value: liab - assets, why: "You flipped it. Net worth = assets − liabilities." },
        { value: nw - retire, why: "You left out the 401(k). Retirement accounts are assets too." }
      ]
    };
  },
  cashFlow() {
    const takeHome = R.int(2200, 4800, 50), rent = R.int(700, 1500, 25), food = R.int(250, 600, 10),
      car = R.int(150, 450, 10), phone = R.int(40, 120, 5), fun = R.int(100, 400, 10), loan = R.int(100, 400, 10);
    const exp = rent + food + car + phone + fun + loan, ans = takeHome - exp;
    return {
      topic: "Financial planning", type: "cashFlow", label: "Cash flow surplus / deficit", kind: "num", unit: "$",
      prompt: `Monthly take-home pay is ${$(takeHome)}. Monthly spending: rent ${$(rent)}, food ${$(food)}, car & gas ${$(car)}, phone ${$(phone)}, entertainment ${$(fun)}, student loan payment ${$(loan)}. What is the monthly cash surplus (positive) or deficit (negative)?`,
      answer: ans,
      steps: [`Total outflows = ${$(exp)}`, `Net cash flow = inflows − outflows = ${$(takeHome)} − ${$(exp)} = ${$(ans)}`],
      traps: [{ value: -ans, why: "Sign is flipped. Income − expenses: positive means surplus." }, { value: ans + loan, why: "You left out the loan payment. Debt payments are cash outflows too." }]
    };
  },
  emergencyFund() {
    const exp = R.int(1500, 3500, 50), months = R.pick([3, 4, 6]), ans = exp * months;
    return {
      topic: "Financial planning", type: "emergencyFund", label: "Emergency fund", kind: "num", unit: "$",
      prompt: `Monthly living expenses are ${$(exp)}. A planner recommends an emergency fund covering ${months} months of expenses. How much should be in the emergency fund?`,
      answer: ans,
      steps: [`Emergency fund = monthly expenses × months = ${$(exp)} × ${months} = ${$(ans)}`],
      traps: [{ value: exp * 12, why: `That's a full year. The target was ${months} months.` }]
    };
  },
  liquidity() {
    const liquid = R.int(2000, 12000, 100), exp = R.int(1200, 3000, 50), ans = r1(liquid / exp);
    return {
      topic: "Financial planning", type: "liquidity", label: "Liquidity ratio", kind: "num", unit: "months",
      prompt: `Liquid assets (cash, checking, savings) total ${$(liquid)}. Monthly expenses are ${$(exp)}. What is the liquidity ratio (how many months could they cover)? One decimal.`,
      answer: ans,
      steps: [`Liquidity ratio = liquid assets ÷ monthly expenses = ${$(liquid)} ÷ ${$(exp)} = ${ans} months`],
      traps: [{ value: r1(exp / liquid), why: "Upside down. Liquid assets go on top, monthly expenses on the bottom." }]
    };
  },
  debtRatio() {
    const gross = R.int(3500, 7000, 100), net = Math.round(gross * R.pick([0.72, 0.75, 0.78]) / 10) * 10,
      debt = R.int(250, 1200, 10), ans = r1(debt / net * 100);
    return {
      topic: "Financial planning", type: "debtRatio", label: "Debt payments-to-income ratio", kind: "num", unit: "%",
      prompt: `Monthly gross pay is ${$(gross)} and take-home (net) pay is ${$(net)}. Monthly debt payments (car loan, student loan, credit card minimums) are ${$(debt)}. What is the debt payments-to-income ratio? Use take-home pay. Percent, one decimal.`,
      answer: ans,
      steps: [`Debt payments ratio = monthly debt payments ÷ monthly take-home pay = ${$(debt)} ÷ ${$(net)} = ${ans}%`, `Common guideline: keep it under about 20%.`],
      traps: [{ value: r1(debt / gross * 100), why: "You used GROSS pay. This ratio uses take-home (after-tax) pay." }]
    };
  },
  savingsRatio() {
    const net = R.int(2500, 5000, 50), saved = R.int(100, 900, 25), ans = r1(saved / net * 100);
    return {
      topic: "Financial planning", type: "savingsRatio", label: "Savings ratio", kind: "num", unit: "%",
      prompt: `Monthly take-home pay is ${$(net)} and ${$(saved)} goes into savings each month. What is the savings ratio? Percent, one decimal.`,
      answer: ans,
      steps: [`Savings ratio = amount saved ÷ take-home pay = ${$(saved)} ÷ ${$(net)} = ${ans}%`],
      traps: [{ value: r1(net / saved), why: "Upside down. Savings goes on top." }]
    };
  },
  futureValue() {
    const pv = R.int(1000, 10000, 500), rate = R.pick([4, 5, 6, 7, 8]), yrs = R.pick([5, 10, 15, 20]);
    const ans = Math.round(pv * Math.pow(1 + rate / 100, yrs));
    return {
      topic: "Financial planning", type: "futureValue", label: "Future value (compound interest)", kind: "num", unit: "$",
      prompt: `You invest ${$(pv)} today at ${rate}% interest compounded annually. What will it be worth in ${yrs} years? Round to the nearest dollar.`,
      answer: ans,
      steps: [`FV = PV × (1 + r)^n = ${$(pv)} × (1.${String(rate).padStart(2, "0")})^${yrs}`, `(1.${String(rate).padStart(2, "0")})^${yrs} = ${Math.pow(1 + rate / 100, yrs).toFixed(4)}`, `FV = ${$(ans)}`],
      traps: [{ value: Math.round(pv * (1 + rate / 100 * yrs)), why: "You used simple interest (just rate × years). Compound interest earns interest on the interest: PV × (1+r)^n." }]
    };
  },
  ruleOf72() {
    const rate = R.pick([3, 4, 6, 8, 9, 12]), ans = r1(72 / rate);
    return {
      topic: "Financial planning", type: "ruleOf72", label: "Rule of 72", kind: "num", unit: "years",
      prompt: `Using the rule of 72, about how many years will it take money to double at ${rate}% per year?`,
      answer: ans,
      steps: [`Years to double ≈ 72 ÷ interest rate = 72 ÷ ${rate} = ${ans} years`],
      traps: [{ value: r1(rate / 72), why: "Upside down. It's 72 ÷ the rate." }, { value: r1(100 / rate), why: "Close, but the rule uses 72, not 100." }]
    };
  },
  pfpConcept() {
    const bank = [
      { q: "Which item is a LIQUID asset?", answer: "Money in a savings account", wrong: ["A car", "A house", "A 401(k) retirement account"], why: "Liquid = cash or something you can turn into cash fast without losing value." },
      { q: "A personal balance sheet shows...", answer: "What you own and owe at one point in time (net worth)", wrong: ["Income and spending over a month", "Your tax bracket", "Your credit score history"], why: "Balance sheet = snapshot of assets, liabilities, net worth. Cash flow statement = over a period." },
      { q: "A personal cash flow statement shows...", answer: "Money coming in and going out over a period of time", wrong: ["Assets minus liabilities today", "Only your investment returns", "Your total debt"], why: "Cash flow = inflows and outflows for a period (like a month)." },
      { q: "What's usually the FIRST step in the personal financial planning process?", answer: "Figure out your current financial situation", wrong: ["Pick investments", "Buy insurance", "File your taxes"], why: "You start by gathering where you are now (balance sheet, cash flow), then set goals." },
      { q: "Good financial goals should be...", answer: "Specific, measurable, and have a time frame", wrong: ["Vague so they're flexible", "Only long-term", "Set by your bank"], why: "Think SMART goals: specific, measurable, action-oriented, realistic, time-based." },
      { q: "Opportunity cost in personal finance means...", answer: "What you give up when you choose one option over another", wrong: ["The interest rate on a loan", "Hidden fees on a purchase", "The cost of insurance"], why: "Every choice gives up the next best alternative, like spending now vs. investing." },
      { q: "Paying a $1,000 credit card balance with $1,000 from checking does what to net worth?", answer: "Nothing. Assets and liabilities both drop $1,000", wrong: ["Lowers it by $1,000", "Raises it by $1,000", "Lowers it by $2,000"], why: "Both sides go down by the same amount, so assets − liabilities doesn't change." },
      { q: "Compared to a 3-month emergency fund, a 6-month fund makes the most sense for someone who...", answer: "Has unstable income, like commission sales", wrong: ["Has a very steady salary and no dependents", "Has no monthly bills", "Just got a raise"], why: "Less predictable income or more people depending on you = bigger cushion." }
    ];
    return mcQ("Financial planning", "pfpConcept", "Financial planning concepts", R.pick(bank));
  }
};

// ---------------- CAREERS IN ACCOUNTING ----------------
const CAREER_GENS = {
  careers() { return mcQ("Careers in accounting", "careers", "Careers in accounting", R.pick(CAREER_QS)); }
};

function mcQ(topic, type, label, item) {
  return {
    topic, type, label, kind: "mc", prompt: item.q, answer: item.answer,
    choices: R.shuffle([item.answer, ...item.wrong]),
    steps: [item.why], traps: []
  };
}

const ALL_GENS = { ...TAX_GENS, ...PFP_GENS, ...CAREER_GENS };
const TOPICS = {
  "Taxes": Object.keys(TAX_GENS),
  "Financial planning": Object.keys(PFP_GENS),
  "Careers in accounting": Object.keys(CAREER_GENS)
};
const TYPE_LABELS = {};
for (const k of Object.keys(ALL_GENS)) TYPE_LABELS[k] = ALL_GENS[k]().label;

function makeQ(type) { return ALL_GENS[type](); }
function randomQ(topic) {
  const types = topic && TOPICS[topic] ? TOPICS[topic] : Object.keys(ALL_GENS);
  return makeQ(R.pick(types));
}

// Check an answer. Returns { correct, trap } where trap explains a common mistake.
function parseNum(s) {
  if (s == null) return NaN;
  s = String(s).trim().replace(/[$,%\s]/g, "");
  if (/^\(.*\)$/.test(s)) s = "-" + s.slice(1, -1);
  return s === "" ? NaN : Number(s);
}
function close(a, b, unit) {
  const tol = unit === "$" ? Math.max(1, Math.abs(b) * 0.002) : 0.15;
  return Math.abs(a - b) <= tol;
}
function checkAnswer(q, input) {
  if (q.kind === "mc") return { correct: input === q.answer, trap: null };
  const v = parseNum(input);
  if (isNaN(v)) return { correct: false, trap: null, invalid: true };
  if (close(v, q.answer, q.unit)) return { correct: true, trap: null };
  const trap = q.traps.find(t => t.value != null && !close(t.value, q.answer, q.unit) && close(v, t.value, q.unit));
  return { correct: false, trap: trap ? trap.why : null };
}
function fmtAnswer(q) {
  if (q.kind === "mc") return q.answer;
  if (q.unit === "$") return $(q.answer);
  if (q.unit === "%") return q.answer + "%";
  return q.answer + " " + q.unit;
}

if (typeof module !== "undefined") module.exports = { makeQ, randomQ, checkAnswer, taxOn, TOPICS, ALL_GENS, fmtAnswer, parseNum };

// The big idea behind each problem type, shown when you get one wrong.
const KEY_IDEAS = {
  agi: "AGI = gross income (only things that are actually taxable, so no gifts) minus adjustments like traditional IRA contributions and student loan interest. Deductions come AFTER AGI.",
  taxableIncome: "Taxable income = AGI minus the BIGGER of the standard deduction or your itemized total. One or the other, never both.",
  taxLiability: "Think of the brackets as buckets. Fill the 10% bucket first, then the 12% bucket, and so on. Each rate only touches the dollars sitting in its own bucket.",
  effectiveRate: "Marginal rate = the rate on your last dollar (your top bracket). Average rate = total tax ÷ taxable income. The average rate is always lower than the marginal rate.",
  marginalRate: "Marginal rate = the rate on your last dollar (your top bracket). Average rate = total tax ÷ taxable income. The average rate is always lower than the marginal rate.",
  refund: "Order of operations: tax before credits, minus credits = what you actually owe, then compare to what was withheld. Withheld more than you owe = refund.",
  deductionVsCredit: "A deduction saves (amount × your marginal rate). A credit saves the full amount, dollar for dollar.",
  fica: "Employee FICA = 7.65% of wages (6.2% Social Security + 1.45% Medicare). The employer pays another 7.65% on top, which is where 15.3% comes from.",
  netWorth: "Net worth = what you own minus what you owe, at one moment in time. Monthly bills like rent are expenses, not debts.",
  cashFlow: "Cash flow = money in minus money out for the period. Debt payments count as money out. Positive = surplus.",
  emergencyFund: "Emergency fund = monthly expenses × number of months.",
  liquidity: "Liquidity ratio = liquid assets ÷ monthly expenses. It tells you how many months you could cover with cash.",
  debtRatio: "Debt payments ratio = monthly debt payments ÷ monthly TAKE-HOME pay. Under about 20% is the usual guideline.",
  savingsRatio: "Savings ratio = amount saved ÷ take-home pay.",
  futureValue: "Compound interest: FV = PV × (1 + r)^years. You earn interest on your interest, so it grows faster than rate × years.",
  ruleOf72: "Years to double ≈ 72 ÷ interest rate."
};
