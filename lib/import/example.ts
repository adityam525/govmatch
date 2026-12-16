// The sample file on the admin import page, and the reference example in the AI prompt.
// Every key the importer reads appears at least once. prisma/check-import-example.ts keeps it valid.
export function exampleJobs(now: number = Date.now()): Record<string, unknown>[] {
  const day = (offset: number) => new Date(now + offset * 86400000).toISOString().slice(0, 10);
  return [
    {
      title: 'EXAMPLE Recruitment 2026 (replace every value before use)',
      organization: 'SSC',
      officialLink: 'https://example.com/recruitment',
      advertisementNo: 'EXAMPLE-01/2026',
      applicationMode: 'ONLINE',
      status: 'LIVE',
      state: 'Bihar',
      notificationDate: day(0),
      applicationStartDate: day(1),
      applicationEndDate: day(30),
      examDate: day(60),
      howToApply: 'Replace with the real application steps.',
      directEligibility: 'Use this only when the notice has no separate posts: who can apply, in plain words.',
      selectionProcess: ['Written Exam', 'Physical Test', 'Document Verification'],
      fees: [
        { category: 'General/OBC/EWS', amount: 'Rs 100' },
        { category: 'SC/ST/PwD/Women', amount: 'Rs 0' },
      ],
      links: [
        { label: 'Apply Online', url: 'https://example.com/apply', type: 'APPLY_ONLINE' },
        { label: 'Official Notification (PDF)', url: 'https://example.com/notification.pdf', type: 'NOTIFICATION_PDF' },
        { label: 'Official Website', url: 'https://example.com', type: 'OFFICIAL_WEBSITE' },
        { label: 'Syllabus', url: 'https://example.com/syllabus.pdf', type: 'SYLLABUS' },
        { label: 'Short Notice', url: 'https://example.com/short-notice.pdf', type: 'SHORT_NOTICE' },
      ],
      importantDates: [
        { label: 'Last date for fee payment', date: day(32) },
        { label: 'Correction window closes', date: day(35) },
      ],
      schedule: [
        { kind: 'APPLICATION_CLOSE', date: day(30), time: '17:00', label: 'Last date to apply (17:00 IST)' },
        { kind: 'OTHER', date: day(45), label: 'Document verification starts' },
        { kind: 'ADMIT_CARD', date: day(55), label: 'Admit card release' },
        { kind: 'RESULT', date: day(90), label: 'Result (expected)' },
      ],
      faqs: [
        { question: 'Replace this question?', answer: 'Replace this answer.' },
        { question: 'Is there negative marking?', answer: 'Replace with what the notice says.' },
      ],
      posts: [
        {
          title: 'Example Constable (GD) - age, reservation and physical standards',
          vacancies: 120,
          minAge: 18,
          maxAge: 23,
          ageCutoffDate: '2026-01-01',
          payScale: 'Level 3 (Rs 21,700 - 69,100)',
          employmentType: 'PERMANENT',
          qualifications: [{ name: 'Diploma', branches: [] }],
          role: 'Clerk',
          relaxationRules: [
            { category: 'OBC_NCL', status: 'NONE', years: 3 },
            { category: 'SC', status: 'NONE', years: 5 },
            { category: 'ST', status: 'NONE', years: 5 },
            { category: 'ANY', status: 'PWD', years: 10 },
            { category: 'ANY', status: 'EX_SERVICEMAN', years: 3, note: 'after deducting the service rendered' },
          ],
          pwdVacancies: { VISUAL: 1, HEARING: 1, LOCOMOTOR: 2 },
          pwdTypes: ['VISUAL', 'HEARING', 'LOCOMOTOR'],
          physicalRules: [
            { gender: 'MALE', minHeightCm: 170, minChestCm: 80, note: 'Chest must expand by at least 5 cm' },
            { gender: 'MALE', category: 'ST', minHeightCm: 162, minChestCm: 76 },
            { gender: 'FEMALE', minHeightCm: 157 },
            { gender: 'FEMALE', category: 'ST', minHeightCm: 154 },
          ],
        },
        {
          title: 'Example Junior Stenographer - marks, typing and shorthand',
          vacancies: 15,
          minAge: 18,
          maxAge: 27,
          payScale: 'Level 4',
          employmentType: 'PERMANENT',
          qualifications: [{ name: 'B.Tech / B.E', branches: ['Mechanical'] }],
          role: 'Clerk',
          requiredCertifications: ['CCC'],
          minMarksPercent: 50,
          minMarksByCategory: { OBC: 47.5, OBC_NCL: 47.5, SC: 45, ST: 45, EWS: 50 },
          shorthandWpm: 80,
          typingOptions: [{ lang: 'EN', wpm: 35 }, { lang: 'HI', wpm: 30 }],
          maxQualificationLevel: 6,
        },
        {
          title: 'Example Driver - gender, home state, experience and licence',
          vacancies: 8,
          minAge: 21,
          maxAge: 35,
          payScale: 'Level 2',
          employmentType: 'CONTRACT',
          qualifications: [{ name: 'Diploma', branches: ['Civil'] }],
          role: 'Clerk',
          genderRestriction: 'MALE',
          domicileStateCode: 'BR',
          minExperienceYears: 2,
          requiredCertifications: ['DL_HMV'],
          minDrivingYears: 3,
          minHeightCm: 165,
          minChestCm: 79,
        },
      ],
    },
  ];
}

export function buildExample(now?: number): string {
  return JSON.stringify({ jobs: exampleJobs(now) }, null, 2);
}
