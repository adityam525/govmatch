import { buildExample, exampleJobs } from '../lib/import/example';
import { readPostRules } from '../lib/import/post-rules';
import { KIND_CODES } from '../lib/schedule';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };

const JOB_KEYS = ['title', 'organization', 'officialLink', 'advertisementNo', 'applicationMode', 'status', 'state', 'notificationDate', 'applicationStartDate', 'applicationEndDate', 'examDate', 'howToApply', 'directEligibility', 'selectionProcess', 'fees', 'links', 'importantDates', 'schedule', 'faqs', 'posts'];
const POST_KEYS = ['title', 'vacancies', 'minAge', 'maxAge', 'ageCutoffDate', 'payScale', 'employmentType', 'qualifications', 'role', 'genderRestriction', 'domicileStateCode', 'minExperienceYears', 'requiredCertifications', 'minDrivingYears', 'minHeightCm', 'minChestCm', 'physicalRules', 'shorthandWpm', 'typingOptions', 'minMarksPercent', 'minMarksByCategory', 'maxQualificationLevel', 'relaxationRules', 'pwdVacancies', 'pwdTypes'];
const MODES = ['ONLINE', 'OFFLINE', 'BOTH'];
const STATUSES = ['UPCOMING', 'LIVE', 'CLOSED', 'CANCELLED'];
const EMPLOYMENT = ['PERMANENT', 'CONTRACT', 'APPRENTICE', 'INTERNSHIP', 'TEMPORARY', 'DEPUTATION'];
const LINK_TYPES = ['APPLY_ONLINE', 'NOTIFICATION_PDF', 'OFFICIAL_WEBSITE', 'ADMIT_CARD', 'RESULT', 'SYLLABUS', 'SHORT_NOTICE', 'OTHER'];
const real = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;

const jobs = exampleJobs(Date.parse('2026-12-20T00:00:00Z'));
const job = jobs[0] as Record<string, any>;
const posts = (job.posts ?? []) as Record<string, any>[];

check('the example has one job', jobs.length === 1);
check('the job shows every job key the importer reads', JOB_KEYS.every((k) => k in job));
check('the job has no key the importer ignores', Object.keys(job).every((k) => JOB_KEYS.includes(k)));
check('across its posts the example shows every post key', POST_KEYS.every((k) => posts.some((p) => k in p)));
check('no post has a key the importer ignores', posts.every((p) => Object.keys(p).every((k) => POST_KEYS.includes(k))));
posts.forEach((p, i) => { const r = readPostRules(p); check('example post ' + (i + 1) + ' passes the importer rule checks' + (r.errors.length ? ' (' + r.errors[0] + ')' : ''), r.errors.length === 0); });

check('the title is short enough', typeof job.title === 'string' && job.title.length <= 250);
check('the four main dates are real and in order', [job.notificationDate, job.applicationStartDate, job.applicationEndDate, job.examDate].every(real) && job.notificationDate <= job.applicationStartDate && job.applicationStartDate <= job.applicationEndDate);
check('application mode and status are allowed values', MODES.includes(job.applicationMode) && STATUSES.includes(job.status));
check('every employment type is allowed', posts.every((p) => EMPLOYMENT.includes(p.employmentType)));
check('every link has an address and an allowed type', (job.links as any[]).every((l) => /^https?:\/\//.test(l.url) && LINK_TYPES.includes(l.type)));
check('every fee has a category and an amount', (job.fees as any[]).every((f) => f.category && f.amount));
check('every FAQ has a question and an answer', (job.faqs as any[]).every((f) => f.question && f.answer));
check('every important date has a label and a real date', (job.importantDates as any[]).every((d) => d.label && real(d.date)));
check('every schedule event has an allowed kind, a real date and a valid time', (job.schedule as any[]).every((e) => KIND_CODES.has(e.kind) && real(e.date) && (e.time === undefined || /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))));
check('no schedule day repeats an important date', (() => { const s = new Set((job.schedule as any[]).map((e) => e.date)); return (job.importantDates as any[]).every((d) => !s.has(d.date)); })());
check('every qualification entry is an object with a name', posts.every((p) => (p.qualifications as any[]).every((q) => q && typeof q.name === 'string')));
check('the sample text is valid JSON with one job and plain ASCII', (() => { const t = buildExample(); return JSON.parse(t).jobs.length === 1 && /^[\x20-\x7e\n]*$/.test(t); })());

const rows = readPostRules({ physicalRules: [{ gender: 'MALE', minHeightCm: 170 }, { gender: 'FEMALE', minHeightCm: 157 }] });
check('physicalRules rows are read and kept', rows.errors.length === 0 && rows.rules.physicalRules.length === 2);
check('a post with no physicalRules has none', readPostRules({}).rules.physicalRules.length === 0);
check('a bad gender is refused', readPostRules({ physicalRules: [{ gender: 'BOTH', minHeightCm: 170 }] }).errors.length > 0);
check('a male row and an ST row with no male ST row are refused', readPostRules({ physicalRules: [{ gender: 'MALE', minHeightCm: 168 }, { category: 'ST', minHeightCm: 160 }] }).errors.some((m) => m.includes('male candidate in ST')));
check('the single height field plus a row for everyone is refused', readPostRules({ minHeightCm: 165, physicalRules: [{ minHeightCm: 160 }] }).errors.length > 0);
check('the single fields plus gender rows are accepted', readPostRules({ minHeightCm: 168, minChestCm: 81, physicalRules: [{ gender: 'FEMALE', minHeightCm: 152 }] }).errors.length === 0);

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
