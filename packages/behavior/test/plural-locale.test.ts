import { conditionLimitText } from '../src/data/conditions';
import { createEventLog, eventLogPlural, eventLogStatus } from '../src/data/event-log';
import { settingsErrorsTitle, settingsSaveBarStatus } from '../src/data/settings-layout';
import { createLiveIndicatorAnnouncer } from '../src/widgets/live-indicator';
import { saveStatusLabel } from '../src/widgets/save-status';

const forms = 'zero|one|two|few {count}|many {count}|other {count}';
const locales = { locale: 'en-US', pluralLocale: 'ar' };

describe('catalogue language independent of the display locale', () => {
  it('uses the catalogue for event rates, paused counts and the new-events button', () => {
    const state = { rate: 1, paused: false, pausedBy: [], pending: 0, grouping: false };
    expect(eventLogStatus(state, { rate: forms }, 'en-US', 'ar')).toBe('one');
    expect(
      eventLogStatus(
        { ...state, paused: true, pausedBy: ['user'], pending: 12_311 },
        { pausedNew: forms },
        'en-US',
        'ar',
      ),
    ).toBe('many 12,311');
    expect(eventLogPlural({ showNewFew: 'few' }, 'showNew', 3, 'en-US', {}, 'ar')).toBe('few');
  });

  it('keeps Arabic display digits when the catalogue is English', () => {
    const state = { rate: 0, paused: true, pending: 2, grouping: false };
    const text = eventLogStatus(
      { ...state, pausedBy: ['pointer'] },
      { readingNew: 'one|other {count}' },
      'ar-EG',
      'en-US',
    );
    expect(text).toBe(`other ${new Intl.NumberFormat('ar-EG').format(2)}`);
    expect(eventLogPlural({ rate: forms }, 'rate', 2, 'ar-EG')).toBe('two');
  });

  it('uses the same category for a group template and its entry label', () => {
    const log = createEventLog({
      ...locales,
      groupAbove: 0,
      strings: { groupTwo: 'pair: {label}' },
    });
    const entry = { time: Date.now(), type: 'view', label: 'view', pluralLabel: { two: 'views' } };
    try {
      log.push([
        { ...entry, id: 1 },
        { ...entry, id: 2 },
      ]);
      log.showNew();
      expect(log.getState().rows[0]?.label).toBe('pair: views');
    } finally {
      log.destroy();
    }
  });

  it('selects both settings counts and the error title in the catalogue language', () => {
    const options = {
      ...locales,
      changes: 2,
      errors: 3,
      strings: { changes: forms, errorsFew: 'fix {count}', errorsTitle: forms },
    };
    expect(settingsSaveBarStatus(options)).toBe('two · fix 3');
    expect(settingsErrorsTitle(options)).toBe('few 3');
  });

  it('keeps the display digits for queued changes and retry seconds', () => {
    const strings = { queued: forms, announceError: forms.replace(/\{count\}/g, '{seconds}') };
    expect(saveStatusLabel('offline', { ...locales, strings, queued: 1 })).toBe('one');
    expect(saveStatusLabel('offline', { ...locales, strings, queued: 12_311 })).toBe('many 12,311');
    const live = createLiveIndicatorAnnouncer();
    expect(live.update('error', { ...locales, strings, retryIn: 12_311 })).toBe('many 12,311');
  });

  it('uses the catalogue for One overrides and defaults to the display locale', () => {
    const options = { locale: 'en-US', pluralLocale: 'ru_RU' };
    const live = createLiveIndicatorAnnouncer();
    expect(
      live.update('error', { ...options, retryIn: 21, strings: { announceErrorOne: 'one' } }),
    ).toBe('one');
    expect(
      saveStatusLabel('offline', { ...options, queued: 21, strings: { queuedOne: 'one' } }),
    ).toBe('one');
    const strings = { limit: 'other', limitOne: 'one' };
    expect(conditionLimitText(21, strings, 'en-US', 'ru_RU')).toBe('one');
    expect(conditionLimitText(21, strings, 'en-US')).toBe('other');
    expect(conditionLimitText(2, { limit: forms }, 'en-US', 'ar')).toBe('two');
  });
});
