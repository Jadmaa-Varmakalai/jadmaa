import assert from 'node:assert/strict';
import test from 'node:test';
import { workshopSectionCopy } from '../src/lib/workshopLocalizedCopy.js';
import { workshopContentSchema } from '../server/modules/offers/workshopContent.js';

test('admin Tamil and English text round trips without changing workshop structure', () => {
  const base = { id: 'guidelines', type: 'guidelines' as const, title: 'Guidelines', body: 'First\nSecond' };
  const fallback = { ...base, body: 'முதல்\nஇரண்டாவது' };
  const parsed = workshopContentSchema.parse({
    sections: [base],
    tamil: { sections: { guidelines: { title: 'Guidelines', body: 'Admin விதிகள்\n\nDo not add this third line' } } },
  });
  const localized = workshopSectionCopy(base, fallback, parsed.tamil?.sections?.guidelines);
  assert.deepEqual(localized, { ...base, body: 'Admin விதிகள்\nஇரண்டாவது' });
  assert.equal(parsed.sections?.[0].body, 'First\nSecond');
});
