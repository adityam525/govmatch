import { evaluatePhysical, parsePhysicalRows, physicalLines, validatePhysical, type PhysicalPost, type PhysicalWho } from '../lib/physical-rules';

const results: [string, boolean][] = [];
const check = (n: string, ok: boolean) => { results.push([n, ok]); };
const status = (p: PhysicalPost, w: PhysicalWho) => evaluatePhysical(p, w).status;

const police: PhysicalPost = {
  physicalRules: [
    { gender: 'MALE', minHeightCm: 168, minChestCm: 81 },
    { gender: 'MALE', category: 'ST', minHeightCm: 160, minChestCm: 77 },
    { gender: 'FEMALE', minHeightCm: 152 },
    { gender: 'FEMALE', category: 'ST', minHeightCm: 147 },
  ],
};
check('a normal set of rows raises no problems', validatePhysical(police).length === 0);
check('male, general, tall enough: yes', status(police, { gender: 'MALE', category: 'GENERAL', heightCm: 170, chestCm: 82 }) === 'yes');
check('male, general, too short: no', status(police, { gender: 'MALE', category: 'GENERAL', heightCm: 165, chestCm: 82 }) === 'no');
check('male, ST gets the lower standard: yes', status(police, { gender: 'MALE', category: 'ST', heightCm: 161, chestCm: 78 }) === 'yes');
check('male, ST, below even that: no', status(police, { gender: 'MALE', category: 'ST', heightCm: 159, chestCm: 78 }) === 'no');
check('male, ST, chest below the ST minimum: no', status(police, { gender: 'MALE', category: 'ST', heightCm: 170, chestCm: 76 }) === 'no');
check('female, general, height alone is enough: yes', status(police, { gender: 'FEMALE', category: 'GENERAL', heightCm: 153, chestCm: null }) === 'yes');
check('female, general, too short: no', status(police, { gender: 'FEMALE', category: 'GENERAL', heightCm: 150, chestCm: null }) === 'no');
check('female, ST: yes at 148, no at 146', status(police, { gender: 'FEMALE', category: 'ST', heightCm: 148, chestCm: null }) === 'yes' && status(police, { gender: 'FEMALE', category: 'ST', heightCm: 146, chestCm: null }) === 'no');
check('an unknown category that passes only the relaxed standard is not certain', status(police, { gender: 'MALE', category: null, heightCm: 165, chestCm: 82 }) === 'unknown');
check('an unknown category that fails every standard is no', status(police, { gender: 'MALE', category: null, heightCm: 158, chestCm: 82 }) === 'no');
check('an unknown category that passes every standard is yes', status(police, { gender: 'MALE', category: null, heightCm: 170, chestCm: 90 }) === 'yes');
check('a missing height is unknown', status(police, { gender: 'MALE', category: 'GENERAL', heightCm: null, chestCm: 82 }) === 'unknown');
check('an unknown gender that passes both rows is yes', status(police, { gender: null, category: 'ST', heightCm: 165, chestCm: 82 }) === 'yes');
check('an unknown gender that passes only one row is unknown', status(police, { gender: 'OTHER', category: 'GENERAL', heightCm: 160, chestCm: 80 }) === 'unknown');
check('with one standard the result lists height and chest separately', (() => { const c = evaluatePhysical(police, { gender: 'MALE', category: 'GENERAL', heightCm: 170, chestCm: 82 }).checks; return c.length === 2 && c[0].label === 'Height' && c[1].label === 'Chest'; })());
check('with several possible standards the result gives one summary line', (() => { const c = evaluatePhysical(police, { gender: null, category: null, heightCm: 165, chestCm: 82 }).checks; return c.length === 1 && c[0].label === 'Physical standard'; })());

const base: PhysicalPost = { minHeightCm: 165, minChestCm: 79 };
check('a post with only the old fields still works', status(base, { gender: 'MALE', category: 'GENERAL', heightCm: 170, chestCm: 80 }) === 'yes' && status(base, { gender: 'MALE', category: 'GENERAL', heightCm: 160, chestCm: 80 }) === 'no');
check('the failing line says what is needed', evaluatePhysical(base, { gender: 'MALE', category: 'GENERAL', heightCm: 160, chestCm: 80 }).checks.some((c) => c.state === 'fail' && c.text === 'Needs at least 165 cm height; you have 160 cm.'));
check('a post with no standard lets everyone through', (() => { const r = evaluatePhysical({}, { gender: 'MALE', category: 'GENERAL', heightCm: 150, chestCm: 70 }); return r.status === 'yes' && r.checks.length === 0; })());

check('older posts never ask a woman for a chest figure', status(base, { gender: 'Female', category: 'GENERAL', heightCm: 166, chestCm: null }) === 'yes');
check('older posts still check height for women', status(base, { gender: 'FEMALE', category: 'GENERAL', heightCm: 160, chestCm: null }) === 'no');
check('older posts with an unknown gender and no chest figure are not certain', status(base, { gender: null, category: 'GENERAL', heightCm: 170, chestCm: null }) === 'unknown');
check('older posts with an unknown gender are met when height and chest are enough', status(base, { gender: null, category: 'GENERAL', heightCm: 170, chestCm: 80 }) === 'yes');
check('a woman is shown only the height line on an older post', (() => { const c = evaluatePhysical(base, { gender: 'Female', category: 'GENERAL', heightCm: 166, chestCm: null }).checks; return c.length === 1 && c[0].label === 'Height'; })());

const mixed: PhysicalPost = { minHeightCm: 168, minChestCm: 81, physicalRules: [{ gender: 'FEMALE', minHeightCm: 152 }] };
check('a female row replaces the general figures for women only', status(mixed, { gender: 'FEMALE', category: 'GENERAL', heightCm: 153, chestCm: null }) === 'yes' && status(mixed, { gender: 'FEMALE', category: 'GENERAL', heightCm: 150, chestCm: null }) === 'no' && status(mixed, { gender: 'MALE', category: 'GENERAL', heightCm: 170, chestCm: 82 }) === 'yes' && status(mixed, { gender: 'MALE', category: 'GENERAL', heightCm: 165, chestCm: 82 }) === 'no');
check('rows plus the old fields raise no problems', validatePhysical(mixed).length === 0);

const obc: PhysicalPost = { physicalRules: [{ minHeightCm: 168 }, { category: 'OBC_NCL', minHeightCm: 163 }] };
check('the OBC rows raise no problems', validatePhysical(obc).length === 0);
check('OBC non-creamy uses its own row', status(obc, { gender: 'MALE', category: 'OBC', layer: 'NON_CREAMY', heightCm: 165, chestCm: 90 }) === 'yes');
check('OBC creamy uses the general row', status(obc, { gender: 'MALE', category: 'OBC', layer: 'CREAMY', heightCm: 165, chestCm: 90 }) === 'no');
check('OBC with no layer given is not certain', status(obc, { gender: 'MALE', category: 'OBC', layer: null, heightCm: 165, chestCm: 90 }) === 'unknown');
check('an OBC row also covers OBC non-creamy', status({ physicalRules: [{ category: 'OBC', minHeightCm: 160 }] }, { gender: 'MALE', category: 'OBC', layer: 'NON_CREAMY', heightCm: 161, chestCm: 90 }) === 'yes');

const clash = [{ gender: 'MALE', minHeightCm: 168 }, { category: 'ST', minHeightCm: 160 }];
check('a male row and an ST row with no male ST row are reported', validatePhysical({ physicalRules: clash }).some((m) => m.includes('male candidate in ST')));
check('adding the male ST row clears it', validatePhysical({ physicalRules: [...clash, { gender: 'MALE', category: 'ST', minHeightCm: 160 }] }).length === 0);
check('two rows for the same group are reported', validatePhysical({ physicalRules: [{ gender: 'MALE', minHeightCm: 168 }, { gender: 'MALE', minHeightCm: 170 }] }).some((m) => m.startsWith('Two rows')));
check('the old fields and a row for everyone are reported as a repeat', validatePhysical({ minHeightCm: 165, physicalRules: [{ minHeightCm: 160 }] }).length === 1);

const p1 = parsePhysicalRows([{ gender: 'male', category: 'st', minHeightCm: '160' }]);
check('words are read in any case and numbers may be text', p1.errors.length === 0 && p1.rows[0].gender === 'MALE' && p1.rows[0].category === 'ST' && p1.rows[0].minHeightCm === 160 && p1.rows[0].minChestCm === null);
check('a missing gender and category mean everyone', (() => { const r = parsePhysicalRows([{ minHeightCm: 165 }]).rows[0]; return r.gender === 'ANY' && r.category === 'ANY'; })());
check('an unknown gender is refused', parsePhysicalRows([{ gender: 'BOTH', minHeightCm: 165 }]).errors.length === 1);
check('an unknown category is refused', parsePhysicalRows([{ category: 'XYZ', minHeightCm: 165 }]).errors.length === 1);
check('heights and chests out of range are refused', [99, 231].every((h) => parsePhysicalRows([{ minHeightCm: h }]).errors.length === 1) && [49, 151].every((c) => parsePhysicalRows([{ minChestCm: c }]).errors.length === 1));
check('a decimal height is refused', parsePhysicalRows([{ minHeightCm: 165.5 }]).errors.length === 1);
check('a row with no figures and no note is refused', parsePhysicalRows([{ gender: 'FEMALE' }]).errors.some((m) => m.includes('note')));
check('a row with no figures but a note is kept', (() => { const r = parsePhysicalRows([{ gender: 'FEMALE', note: 'No physical standard for women' }]); return r.errors.length === 0 && r.rows[0].note === 'No physical standard for women'; })());
check('anything but a list is refused', parsePhysicalRows({}).errors.length === 1);
check('nothing given means no rows and no errors', [undefined, '', null].every((v) => { const r = parsePhysicalRows(v); return r.rows.length === 0 && r.errors.length === 0; }));

check('the summary lists each group in a readable order', JSON.stringify(physicalLines(police)) === JSON.stringify(['Male: height 168 cm, chest 81 cm', 'Male, ST: height 160 cm, chest 77 cm', 'Female: height 152 cm', 'Female, ST: height 147 cm']));
check('a post with only the old fields reads as one line for everyone, with chest for men only', JSON.stringify(physicalLines(base)) === JSON.stringify(['All candidates: height 165 cm, chest 79 cm (chest for men only)']));
check('a note is shown after the figures', physicalLines({ physicalRules: [{ gender: 'FEMALE', minHeightCm: 150, note: 'relaxed for hill areas' }] })[0] === 'Female: height 150 cm (relaxed for hill areas)');

let failed = 0;
for (const [n, pass] of results) { if (!pass) failed++; console.log((pass ? 'PASS' : 'FAIL') + '  ' + n); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' cases passed.');
if (failed > 0) process.exit(1);
