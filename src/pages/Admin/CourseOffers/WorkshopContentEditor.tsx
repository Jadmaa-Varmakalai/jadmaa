import type { WorkshopTamilCopy } from '../../../lib/workshopContentTypes';
import { useState } from 'react';
import { resolveWorkshopContent, WORKSHOP_COPY_FIELDS, type WorkshopContent, type WorkshopSection } from '../../../lib/workshopContent';

type SectionType = WorkshopSection['type'];

const OPTIONS: Array<{ type: SectionType; label: string }> = [
  { type: 'topics', label: 'Topics' },
  { type: 'guidelines', label: 'Guidelines & terms' },
  { type: 'batches', label: 'Batches' },
  { type: 'faq', label: 'FAQ' },
  { type: 'text', label: 'Custom text' },
];

const input = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-red-600';
const action = 'min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50';

function WorkshopTamilFields({ sections, value, onChange }: {
  sections: WorkshopSection[];
  value?: WorkshopTamilCopy;
  onChange: (value: WorkshopTamilCopy) => void;
}) {
  const update = (patch: Partial<WorkshopTamilCopy>) => onChange({ ...value, ...patch });
  const setSection = (id: string, patch: Partial<WorkshopSection>) => update({
    sections: { ...value?.sections, [id]: { ...value?.sections?.[id], ...patch } },
  });
  return <details className="rounded-xl border border-gray-200 bg-white p-3">
    <summary className="cursor-pointer text-sm font-bold text-gray-900">Tamil / Tanglish copy</summary>
    <p className="my-2 text-xs text-gray-600">Paste Tamil and English exactly as written. These fields only change text. The English section order, dates, price, seats and checkout stay shared. English copy is edited below.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      {([
        ['heroDescription', 'Hero description', 600], ['intro', 'Workshop introduction', 2000], ['venue', 'Venue wording', 160],
      ] as const).map(([key, label, limit]) => <label key={key} className="min-w-0 text-xs font-semibold">
        <span>{label} (Tamil / Tanglish)</span>
        <textarea className={input} maxLength={limit} rows={2} value={value?.[key] ?? ''} onChange={e => update({ [key]: e.target.value })} />
      </label>)}
      {WORKSHOP_COPY_FIELDS.map(({ key, label, maxLength }) => <label key={key} className="min-w-0 text-xs font-semibold">
        <span>{label} (Tamil / Tanglish)</span>
        {maxLength > 160
          ? <textarea className={input} rows={2} maxLength={maxLength} value={value?.copy?.[key] ?? ''} onChange={e => update({ copy: { ...value?.copy, [key]: e.target.value } })} />
          : <input className={input} maxLength={maxLength} value={value?.copy?.[key] ?? ''} onChange={e => update({ copy: { ...value?.copy, [key]: e.target.value } })} />}
      </label>)}
      {[0, 1, 2].map(index => <label key={index} className="text-xs font-semibold">
        <span>Batch {index + 1} timing wording (display only)</span>
        <input className={input} maxLength={80} value={value?.batchTimes?.[index] ?? ''} onChange={e => {
          const times: [string, string, string] = [...(value?.batchTimes ?? ['', '', ''])]; times[index] = e.target.value;
          update({ batchTimes: times });
        }} />
      </label>)}
    </div>
    <div className="mt-3 space-y-3">
      {sections.map(base => {
        const saved = value?.sections?.[base.id];
        return <fieldset className="min-w-0 space-y-2 rounded-lg border p-3" key={base.id}>
          <legend>{base.title}</legend>
          <label className="block text-xs font-semibold">Section title (Tamil / Tanglish)
            <input className={input} maxLength={120} placeholder={base.title} value={saved?.title ?? ''} onChange={e => setSection(base.id, { title: e.target.value })} />
          </label>
          {(base.body !== undefined || base.type === 'batches') && <label className="block text-xs font-semibold">Section text (Tamil / Tanglish) {base.type === 'guidelines' && '— one line for each existing guideline'}
            <textarea className={input} maxLength={5000} rows={3} placeholder={base.body} value={saved?.body ?? ''} onChange={e => setSection(base.id, { body: e.target.value })} />
          </label>}
          {base.topics?.map((topic, i) => <label className="block text-xs font-semibold" key={i}>Topic {i + 1}
            <input className={input} maxLength={240} placeholder={topic} value={saved?.topics?.[i] ?? ''}
              onChange={e => setSection(base.id, { topics: base.topics!.map((_, j) => j === i ? e.target.value : saved?.topics?.[j] ?? '') })} />
          </label>)}
          {base.questions?.map((row, i) => <div className="space-y-1" key={i}>
            <label className="block text-xs font-semibold">Question {i + 1}
              <input className={input} maxLength={200} placeholder={row.question} value={saved?.questions?.[i]?.question ?? ''}
                onChange={e => setSection(base.id, { questions: base.questions!.map((_, j) => ({ question: i === j ? e.target.value : saved?.questions?.[j]?.question ?? '', answer: saved?.questions?.[j]?.answer ?? '' })) })} />
            </label>
            <label className="block text-xs font-semibold">Answer {i + 1}
              <textarea className={input} maxLength={1200} rows={2} placeholder={row.answer} value={saved?.questions?.[i]?.answer ?? ''}
                onChange={e => setSection(base.id, { questions: base.questions!.map((_, j) => ({ question: saved?.questions?.[j]?.question ?? '', answer: i === j ? e.target.value : saved?.questions?.[j]?.answer ?? '' })) })} />
            </label>
          </div>)}
        </fieldset>;
      })}
    </div>
  </details>;
}

export function WorkshopContentEditor({ value, onChange }: {
  value: WorkshopContent | null;
  onChange: (value: WorkshopContent) => void;
}) {
  const [newType, setNewType] = useState<SectionType>('text');
  const resolved = resolveWorkshopContent(value);
  const batchTimes = value?.batchTimes ?? resolved.batchTimes;
  const update = (patch: Partial<WorkshopContent>) => onChange({ ...value, ...patch });
  const writeSections = (sections: WorkshopSection[]) => update({ sections });
  const updateSection = (id: string, patch: Partial<WorkshopSection>) =>
    writeSections(resolved.sections.map(section => section.id === id ? { ...section, ...patch } : section));
  const available = OPTIONS.filter(option => option.type === 'text' || !resolved.sections.some(section => section.type === option.type));
  const selectedType = available.some(option => option.type === newType) ? newType : 'text';

  function addSection() {
    const defaultSection = resolveWorkshopContent().sections.find(section => section.type === selectedType);
    const fallback = { id: '', type: selectedType, title: OPTIONS.find(option => option.type === selectedType)?.label || 'Section' };
    const next = defaultSection || fallback;
    writeSections([...resolved.sections, { ...next, id: next.id && !resolved.sections.some(section => section.id === next.id) ? next.id : crypto.randomUUID() }]);
    setNewType('text');
  }

  function setDisplayCopy(key: (typeof WORKSHOP_COPY_FIELDS)[number]['key'], text: string) {
    const copy = { ...value?.copy };
    if (text === '') delete copy[key];
    else copy[key] = text;
    update({ copy });
  }

  function setBatchTime(index: number, time: string) {
    const next: [string, string, string] = [...batchTimes];
    next[index] = time;
    update({ batchTimes: next });
  }

  return (
    <section aria-label="Workshop page content" className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
      <header>
        <h3 className="text-sm font-bold text-gray-900">Workshop page content</h3>
        <p className="mt-1 text-xs text-gray-600">Edit the introduction and dropdown sections below the workshop banner. All fields are plain text.</p>
      </header>
      <WorkshopTamilFields sections={resolved.sections} value={value?.tamil} onChange={tamil => update({ tamil })} />
      <h4 className="text-sm font-bold text-gray-900">English content and shared section order</h4>
      <label className="block space-y-1 text-xs font-semibold text-gray-700">
        <span>Workshop introduction</span>
        <textarea className={input} rows={3} maxLength={2000} value={resolved.intro} onChange={event => update({ intro: event.target.value })} />
      </label>
      <label className="block space-y-1 text-xs font-semibold text-gray-700">
        <span>Workshop venue</span>
        <input className={input} maxLength={160} value={value?.venue ?? ''} placeholder="To be announced" onChange={event => update({ venue: event.target.value })} />
      </label>
      <fieldset className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
        <legend className="px-1 text-xs font-semibold text-gray-900">Batch timings</legend>
        <p className="text-xs text-gray-600">Enter a time range for each batch (IST). Participant capacity is unchanged. Removing the Batches section only hides it from the landing page.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {batchTimes.map((time, index) => (
            <label key={index} className="block space-y-1 text-xs font-semibold text-gray-700">
              <span>Batch {String(index + 1).padStart(2, '0')} time</span>
              <input className={input} maxLength={80} value={time} onChange={event => setBatchTime(index, event.target.value)} />
            </label>
          ))}
        </div>
      </fieldset>

      <details className="rounded-xl border border-gray-200 bg-white p-3">
        <summary className="cursor-pointer text-xs font-semibold text-gray-900">Workshop display copy</summary>
        <p className="my-2 text-xs text-gray-600">Edit the wording on this workshop page. Leave any field blank to keep its default wording.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {WORKSHOP_COPY_FIELDS.map(({ key, label, maxLength }) => (
            <label className="block min-w-0 space-y-1 text-xs font-semibold text-gray-700" key={key}>
              <span>{label}</span>
              {maxLength > 160 ? (
                <textarea className={input} rows={3} maxLength={maxLength}
                  value={value?.copy?.[key] ?? ''} placeholder={resolved.copy[key]}
                  onChange={event => setDisplayCopy(key, event.target.value)} />
              ) : (
                <input className={input} maxLength={maxLength}
                  value={value?.copy?.[key] ?? ''} placeholder={resolved.copy[key]}
                  onChange={event => setDisplayCopy(key, event.target.value)} />
              )}
            </label>
          ))}
        </div>
      </details>

      <div className="space-y-3">
        {!resolved.sections.length && <p className="text-xs text-gray-600">No dropdown sections. Add one below whenever you need it.</p>}
        {resolved.sections.map(section => (
          <fieldset key={section.id} className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-white p-3">
            <legend className="px-1 text-xs font-semibold text-gray-900">{OPTIONS.find(option => option.type === section.type)?.label || 'Section'}</legend>
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 space-y-1 text-xs font-semibold text-gray-700">
                <span>Section title</span>
                <input className={input} maxLength={120} value={section.title} onChange={event => updateSection(section.id, { title: event.target.value })} />
              </label>
              <button type="button" className={action} aria-label={`Remove section: ${section.title}`} onClick={() => writeSections(resolved.sections.filter(item => item.id !== section.id))}>Remove section</button>
            </div>
            {section.type === 'topics' && (
              <label className="block space-y-1 text-xs font-semibold text-gray-700">
                <span>Topics (one per line)</span>
                <textarea className={input} rows={5} value={(section.topics ?? []).join('\n')} onChange={event => updateSection(section.id, { topics: event.target.value.split('\n') })} />
              </label>
            )}
            {(section.type === 'text' || section.type === 'guidelines' || section.type === 'batches') && (
              <label className="block space-y-1 text-xs font-semibold text-gray-700">
                <span>{section.type === 'guidelines' ? 'Guidelines, rules & terms' : section.type === 'batches' ? 'Batch information' : 'Section text'}</span>
                <textarea className={input} rows={4} maxLength={5000} value={section.body ?? ''} onChange={event => updateSection(section.id, { body: event.target.value })} />
              </label>
            )}
            {section.type === 'faq' && (
              <div className="space-y-2">
                {(section.questions ?? []).map((item, index) => (
                  <div className="grid min-w-0 gap-2 rounded-lg bg-gray-50 p-2" key={index}>
                    <label className="space-y-1 text-xs font-semibold text-gray-700">
                      <span>Question {index + 1}</span>
                      <input className={input} maxLength={200} value={item.question} onChange={event => updateSection(section.id, { questions: (section.questions ?? []).map((row, i) => i === index ? { ...row, question: event.target.value } : row) })} />
                    </label>
                    <label className="space-y-1 text-xs font-semibold text-gray-700">
                      <span>Answer {index + 1}</span>
                      <textarea className={input} rows={2} maxLength={1200} value={item.answer} onChange={event => updateSection(section.id, { questions: (section.questions ?? []).map((row, i) => i === index ? { ...row, answer: event.target.value } : row) })} />
                    </label>
                    <button type="button" className={`${action} justify-self-start`} aria-label={`Remove question ${index + 1}`} onClick={() => updateSection(section.id, { questions: (section.questions ?? []).filter((_, i) => i !== index) })}>Remove question</button>
                  </div>
                ))}
                <button type="button" className={action} disabled={(section.questions?.length ?? 0) >= 16} onClick={() => updateSection(section.id, { questions: [...(section.questions ?? []), { question: '', answer: '' }] })}>Add question</button>
              </div>
            )}
          </fieldset>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 space-y-1 text-xs font-semibold text-gray-700">
          <span>Section type</span>
          <select className={input} value={selectedType} onChange={event => setNewType(event.target.value as SectionType)}>
            {available.map(option => <option key={option.type} value={option.type}>{option.label}</option>)}
          </select>
        </label>
        <button type="button" className={action} disabled={resolved.sections.length >= 20} onClick={addSection}>Add section</button>
      </div>
    </section>
  );
}
