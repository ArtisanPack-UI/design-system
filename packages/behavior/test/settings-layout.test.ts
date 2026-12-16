/**
 * SettingsLayout's text and state (#184, D-085): the save bar's state and
 * line, the error summary's title, the leave confirmation's description,
 * the announcement and a change's line, in English, with translations and
 * plural forms, and with bad input.
 */
import {
  SETTINGS_LAYOUT_STRINGS,
  settingsAnnouncement,
  settingsChangesText,
  settingsChangeText,
  settingsCount,
  settingsErrorsTitle,
  settingsLayoutPlural,
  settingsLeaveDescription,
  settingsSaveBarState,
  settingsSaveBarStatus,
} from '../src/data/settings-layout';

describe('settingsCount', () => {
  it('counts numbers, numeric strings and lists', () => {
    expect(settingsCount(2)).toBe(2);
    expect(settingsCount(2.9)).toBe(2);
    expect(settingsCount('3')).toBe(3);
    expect(settingsCount(['a', 'b'])).toBe(2);
  });

  it('reads anything else as none', () => {
    for (const value of [undefined, null, '', ' ', 'two', -1, Number.NaN, Infinity, {}, true]) {
      expect(settingsCount(value)).toBe(0);
    }
  });
});

describe('settingsSaveBarState', () => {
  it('is clean with no changes, whatever else is set', () => {
    expect(settingsSaveBarState()).toBe('clean');
    expect(settingsSaveBarState({ changes: 0, errors: 3, saving: true })).toBe('clean');
  });

  it('is dirty, invalid or saving with changes', () => {
    expect(settingsSaveBarState({ changes: 2 })).toBe('dirty');
    expect(settingsSaveBarState({ changes: 2, errors: 1 })).toBe('invalid');
    expect(settingsSaveBarState({ changes: 2, errors: 1, saving: true })).toBe('saving');
  });
});

describe('settingsSaveBarStatus', () => {
  it('says the changes, then the errors to fix', () => {
    expect(settingsSaveBarStatus({ changes: 2, locale: 'en' })).toBe('2 unsaved changes');
    expect(settingsSaveBarStatus({ changes: 1, locale: 'en' })).toBe('1 unsaved change');
    expect(settingsSaveBarStatus({ changes: 2, errors: 2, locale: 'en' })).toBe(
      '2 unsaved changes · 2 to fix',
    );
  });

  it('says saving while a save is in flight, and nothing when clean', () => {
    expect(settingsSaveBarStatus({ changes: 2, saving: true, locale: 'en' })).toBe('Saving…');
    expect(settingsSaveBarStatus({ changes: 0, locale: 'en' })).toBe('');
  });

  it('counts lists and formats the numbers for the locale', () => {
    expect(settingsSaveBarStatus({ changes: Array(1200).fill(0), locale: 'en' })).toBe(
      '1,200 unsaved changes',
    );
    expect(settingsSaveBarStatus({ changes: 1200, locale: 'de' })).toBe('1.200 unsaved changes');
  });

  it('takes translations, with plural forms by category', () => {
    const strings = {
      changes: '{count} změn',
      changesOne: '{count} změna',
      changesFew: '{count} změny',
      errors: '{count} k opravě',
      status: '{changes} – {errors}',
    };
    expect(settingsSaveBarStatus({ changes: 1, strings, locale: 'cs' })).toBe('1 změna');
    expect(settingsSaveBarStatus({ changes: 3, strings, locale: 'cs' })).toBe('3 změny');
    expect(settingsSaveBarStatus({ changes: 5, errors: 2, strings, locale: 'cs' })).toBe(
      '5 změn – 2 k opravě',
    );
  });

  it("doesn't let an English singular shadow a translated base", () => {
    expect(settingsChangesText({ changes: 1, strings: { changes: '{count} cambios' } })).toBe(
      '1 cambios',
    );
  });

  it('ignores an unknown locale', () => {
    expect(settingsSaveBarStatus({ changes: 2, locale: 'not a locale' })).toBe('2 unsaved changes');
  });
});

describe('settingsErrorsTitle', () => {
  it('titles the summary by count', () => {
    expect(settingsErrorsTitle({ errors: 2, locale: 'en' })).toBe('2 things to fix before saving');
    expect(settingsErrorsTitle({ errors: 1, locale: 'en' })).toBe('1 thing to fix before saving');
    expect(settingsErrorsTitle({ errors: 0, locale: 'en' })).toBe('');
  });
});

describe('settingsLeaveDescription', () => {
  it('names the section when given', () => {
    expect(
      settingsLeaveDescription({ changes: 2, section: 'What gets tracked', locale: 'en' }),
    ).toBe('2 unsaved changes in What gets tracked.');
    expect(settingsLeaveDescription({ changes: 1, section: '  ', locale: 'en' })).toBe(
      '1 unsaved change.',
    );
    expect(settingsLeaveDescription({ changes: 0, section: 'Privacy', locale: 'en' })).toBe('');
  });

  it('keeps braces in a section name as text', () => {
    expect(settingsLeaveDescription({ changes: 1, section: '{changes}' })).toBe(
      '1 unsaved change in {changes}.',
    );
  });
});

describe('settingsAnnouncement', () => {
  it('reads the count and where the bar is', () => {
    expect(settingsAnnouncement({ changes: 2, locale: 'en' })).toBe(
      '2 unsaved changes. Save or discard them with the bar at the bottom of the page.',
    );
    expect(settingsAnnouncement({ changes: 0, locale: 'en' })).toBe('');
  });
});

describe('settingsChangeText', () => {
  it('joins the label and summary', () => {
    expect(settingsChangeText({ label: 'Video tracking', summary: 'off' })).toBe(
      'Video tracking: off',
    );
    expect(settingsChangeText({ label: 'Video tracking' })).toBe('Video tracking');
    expect(settingsChangeText({ label: '', summary: 'added ref' })).toBe('added ref');
  });

  it('takes a translated line', () => {
    expect(
      settingsChangeText(
        { label: 'Vidéo', summary: 'désactivée' },
        { change: '{label} : {summary}' },
      ),
    ).toBe('Vidéo : désactivée');
  });

  it('ignores values that are not text', () => {
    expect(settingsChangeText({ label: 3 as never, summary: {} as never })).toBe('');
  });
});

describe('SETTINGS_LAYOUT_STRINGS', () => {
  it('has every string the helpers read', () => {
    expect(settingsLayoutPlural(undefined, 'errorsTitle', 2, 'en')).toBe(
      '2 things to fix before saving',
    );
    for (const value of Object.values(SETTINGS_LAYOUT_STRINGS)) expect(value).not.toBe('');
  });
});

describe('Laravel-style locales', () => {
  it('uses the Portuguese digits for pt_BR', () => {
    expect(settingsLayoutPlural(undefined, 'changes', 1000, 'pt_BR')).toBe('1.000 unsaved changes');
  });
});
