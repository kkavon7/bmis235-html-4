// ===== Class numbers live here =====
// If ACT 261 uses a different tax year or different numbers, change them here
// and every tool updates. Source: IRS 2025 tax year (returns filed in 2026),
// standard deduction as raised by the 2025 tax law (One Big Beautiful Bill Act).
const TAX = {
  year: 2025,
  standardDeduction: 15750, // single filer
  // Single filer brackets: [upper limit of bracket, rate]
  brackets: [
    [11925, 0.10],
    [48475, 0.12],
    [103350, 0.22],
    [197300, 0.24],
    [250525, 0.32],
    [626350, 0.35],
    [Infinity, 0.37]
  ],
  ficaRate: 0.0765, // employee share: 6.2% Social Security + 1.45% Medicare
  studentLoanInterestMax: 2500
};

// Careers in accounting: concept questions (multiple choice).
// Each: q, answer, wrong[3], why
const CAREER_QS = [
  { q: "Which credential is the only one that lets you sign an audit opinion on a company's financial statements?",
    answer: "CPA (Certified Public Accountant)",
    wrong: ["CMA (Certified Management Accountant)", "CIA (Certified Internal Auditor)", "EA (Enrolled Agent)"],
    why: "Only licensed CPAs can perform the external audit (attest) work and sign the audit opinion." },
  { q: "An accountant who works inside one company preparing its budgets and cost reports is working in...",
    answer: "Private (managerial / corporate) accounting",
    wrong: ["Public accounting", "Government accounting", "Forensic accounting"],
    why: "Private accounting means you work for one employer, not for many clients like a public accounting firm." },
  { q: "A firm that sells audit, tax and advisory services to many outside clients is...",
    answer: "A public accounting firm",
    wrong: ["A private accounting department", "A government agency", "An internal audit department"],
    why: "Public accounting firms (like the Big 4) serve the public, meaning outside clients." },
  { q: "The CMA credential is most closely tied to which kind of work?",
    answer: "Management accounting: budgeting, cost analysis, decision support inside a company",
    wrong: ["Signing audit opinions", "Representing taxpayers before the IRS", "Investigating fraud for the FBI"],
    why: "CMA = Certified Management Accountant, offered by the IMA, focused on internal planning and decisions." },
  { q: "The CIA credential is for...",
    answer: "Internal auditors who review a company's own controls and risks",
    wrong: ["External auditors of public companies", "Federal intelligence analysts", "Tax preparers"],
    why: "CIA = Certified Internal Auditor, offered by the IIA." },
  { q: "An Enrolled Agent (EA) is licensed by...",
    answer: "The IRS, to represent taxpayers on tax matters",
    wrong: ["The state board of accountancy, to do audits", "The SEC, to review filings", "The IMA, to do budgeting"],
    why: "EAs are federally licensed by the IRS and specialize only in taxes." },
  { q: "Which job is the best example of governmental accounting?",
    answer: "An IRS agent or an accountant for a city or state",
    wrong: ["A staff auditor at Deloitte", "A cost accountant at Boeing", "A tax preparer at a local CPA firm"],
    why: "Government accountants work for a government unit (federal, state, or local)." },
  { q: "Forensic accountants mainly...",
    answer: "Investigate fraud and analyze financial records for legal cases",
    wrong: ["Prepare individual tax returns", "Set product prices", "Design accounting software"],
    why: "Forensic accounting is accounting used in legal disputes and fraud investigations." },
  { q: "The three main service areas at most public accounting firms are...",
    answer: "Audit (assurance), tax, and advisory (consulting)",
    wrong: ["Budgeting, payroll, and sales", "Marketing, audit, and HR", "Banking, insurance, and tax"],
    why: "Public firms are organized around assurance/audit, tax, and advisory." },
  { q: "To become a CPA you generally need three things, often called the 'three Es'. They are...",
    answer: "Education, Exam, Experience",
    wrong: ["Education, Ethics, Employment", "Exam, Endorsement, Enrollment", "Experience, Evaluation, Ethics"],
    why: "Meet the education requirement, pass the CPA Exam, and get supervised experience." },
  { q: "Under Washington's newer CPA pathway (effective Nov 2025), a candidate with a bachelor's degree can get licensed after passing the exam and...",
    answer: "Two years of work experience",
    wrong: ["Six months of experience", "A master's degree and no experience", "Five years of experience"],
    why: "WA added a bachelor's + 2 years of experience pathway, alongside the 150 hours + 1 year pathway." },
  { q: "What is the traditional '150-hour' CPA education requirement?",
    answer: "A bachelor's degree (about 120 credits) plus 30 more semester credits",
    wrong: ["150 hours of on-the-job training", "150 hours of continuing education per year", "150 hours of CPA exam study"],
    why: "150 semester hours of college credit, which is roughly a bachelor's plus one more year." },
  { q: "Which group does an external auditor mainly serve?",
    answer: "Outside users like investors and creditors who rely on the financial statements",
    wrong: ["The company's managers only", "The IRS only", "The company's employees only"],
    why: "External auditors give an independent opinion so outside users can trust the statements." },
  { q: "Which organization writes the U.S. accounting rules (GAAP) for companies?",
    answer: "FASB (Financial Accounting Standards Board)",
    wrong: ["IRS", "AICPA", "IMA"],
    why: "FASB sets GAAP for private-sector companies. The SEC oversees public companies and relies on FASB." }
];
