/**
 * ConditionBuilder's data (#183, D-084): the filterable registry, operators
 * and value controls by type, adding and removing within min and max,
 * changing a property, untrusted input, validation and the text.
 */
import {
  addCondition,
  CONDITION_OPERATORS,
  CONDITION_SELECT_LIMIT,
  conditionId,
  conditionLimitText,
  conditionMin,
  conditionOperatorLabel,
  conditionOperators,
  conditionProperties,
  type ConditionProperty,
  conditionRemoveLabel,
  conditionRowLabel,
  conditionValueControl,
  createCondition,
  describeCondition,
  padConditions,
  removeCondition,
  repairConditions,
  sanitizeConditions,
  updateCondition,
  validateConditions,
} from '../src/data/conditions';

const PROPERTIES: ConditionProperty[] = [
  {
    key: 'plan',
    label: 'Plan',
    type: 'enum',
    values: [
      { value: 'pro', label: 'Pro' },
      { value: 'team', label: 'Team' },
    ],
  },
  { key: 'seats', label: 'Seats', type: 'number' },
  { key: 'referrer', label: 'Referrer', type: 'url' },
  { key: 'coupon', label: 'Coupon' },
  { key: 'trial', label: 'Trial', type: 'boolean' },
  { key: 'raw_payload', label: 'Payload', filterable: false },
];

describe('conditionProperties', () => {
  it('keeps filterable, well-formed properties, the first of a key winning', () => {
    const merged = conditionProperties(PROPERTIES, [
      { key: 'plan', label: 'Other plan' },
      { key: 'bad key', label: 'Spaces' },
      { key: 'nolabel' } as unknown as ConditionProperty,
      null,
      { key: 'source', label: 'Source', package: 'artisanpack-ui/forms' },
    ]);
    expect(merged.map((p) => p.key)).toEqual([
      'plan',
      'seats',
      'referrer',
      'coupon',
      'trial',
      'source',
    ]);
    expect(merged[0]!.label).toBe('Plan');
  });
});

describe('operators and controls', () => {
  it('defaults operators by type and honors a property list', () => {
    expect(conditionOperators(PROPERTIES[1])).toEqual(CONDITION_OPERATORS.number);
    expect(conditionOperators(PROPERTIES[3])).toEqual(CONDITION_OPERATORS.text);
    expect(conditionOperators({ key: 'x', label: 'X', operators: ['completed'] })).toEqual([
      'completed',
    ]);
    expect(conditionOperators(undefined)).toEqual([]);
    expect(conditionOperatorLabel('is_not')).toBe('is not');
    expect(
      conditionOperatorLabel('completed', {
        key: 'x',
        label: 'X',
        operatorLabels: { completed: 'completed a' },
      }),
    ).toBe('completed a');
    expect(conditionOperatorLabel('gt', undefined, { operators: { gt: 'ist größer als' } })).toBe(
      'ist größer als',
    );
  });

  it('chooses the value control by type', () => {
    expect(conditionValueControl(undefined)).toEqual({ control: 'none' });
    expect(conditionValueControl(PROPERTIES[0]).control).toBe('select');
    expect(conditionValueControl(PROPERTIES[1])).toEqual({ control: 'input', inputType: 'number' });
    expect(conditionValueControl(PROPERTIES[2])).toEqual({
      control: 'input',
      inputType: 'url',
      dir: 'ltr',
    });
    expect(conditionValueControl(PROPERTIES[3])).toEqual({ control: 'input', inputType: 'text' });
    expect(conditionValueControl(PROPERTIES[4]).options?.map((o) => o.value)).toEqual([
      'true',
      'false',
    ]);
    const many = Array.from({ length: CONDITION_SELECT_LIMIT + 1 }, (_, i) => ({
      value: `v${i}`,
      label: `V${i}`,
    }));
    expect(
      conditionValueControl({ key: 'c', label: 'C', type: 'enum', values: many }).control,
    ).toBe('combobox');
  });
});

describe('editing rows', () => {
  it('creates, adds within max and removes within min', () => {
    const first = createCondition(PROPERTIES, 'a');
    expect(first).toEqual({ id: 'a', property: 'plan', operator: 'is', value: '' });
    let rows = addCondition([first], PROPERTIES, { max: 2, id: 'b' });
    expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
    expect(addCondition(rows, PROPERTIES, { max: 2 })).toHaveLength(2);
    rows = removeCondition(rows, 'a', { min: 1 });
    expect(rows.map((r) => r.id)).toEqual(['b']);
    expect(removeCondition(rows, 'b', { min: 1 })).toHaveLength(1);
    expect(createCondition([], 'z')).toEqual({ id: 'z', property: '', operator: '', value: '' });
  });

  it('resets the operator and value when the property changes type', () => {
    const rows = [{ id: 'a', property: 'seats', operator: 'gt', value: '5' }];
    const toPlan = updateCondition(rows, 'a', { property: 'plan' }, PROPERTIES);
    expect(toPlan[0]).toEqual({ id: 'a', property: 'plan', operator: 'is', value: '' });
    const toCoupon = updateCondition(
      [{ id: 'a', property: 'referrer', operator: 'contains', value: 'google' }],
      'a',
      { property: 'coupon' },
      PROPERTIES,
    );
    // The operator carries over; url to text is another type, so the value clears.
    expect(toCoupon[0]).toEqual({ id: 'a', property: 'coupon', operator: 'contains', value: '' });
    const value = updateCondition(toPlan, 'a', { value: 'pro' }, PROPERTIES);
    expect(value[0]!.value).toBe('pro');
    expect(updateCondition(value, 'missing', { value: 'x' }, PROPERTIES)).toEqual(value);
  });

  it('makes unique ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => conditionId()));
    expect(ids.size).toBe(50);
  });
});

describe('padding to min', () => {
  it('clamps min to a whole number from 0 to max', () => {
    expect(conditionMin(3, 2)).toBe(2);
    expect(conditionMin(Infinity, 2)).toBe(2);
    expect(conditionMin(Infinity)).toBe(0);
    expect(conditionMin(NaN, 5)).toBe(0);
    expect(conditionMin(-1)).toBe(0);
    expect(conditionMin(2.7)).toBe(2);
    expect(conditionMin(undefined)).toBe(0);
    expect(conditionMin(1, -3)).toBe(0);
  });

  it('pads up to min and never past max, so min over max, Infinity and NaN end', () => {
    expect(padConditions([], PROPERTIES, { min: 3, max: 2 })).toHaveLength(2);
    expect(padConditions([], PROPERTIES, { min: Infinity, max: 1 })).toHaveLength(1);
    expect(padConditions([], PROPERTIES, { min: Infinity })).toHaveLength(0);
    expect(padConditions([], PROPERTIES, { min: NaN })).toHaveLength(0);
    expect(padConditions([], PROPERTIES, { min: -1 })).toHaveLength(0);
    const rows = padConditions([], PROPERTIES, { min: 2 });
    expect(rows[0]).toMatchObject({ property: 'plan', operator: 'is', value: '' });
    expect(padConditions(rows, PROPERTIES, { min: 1 })).toEqual(rows);
  });

  it('repairs a bound value: ids for rows without one, padding, and the same array when fine', () => {
    const fine = [{ id: 'a', property: 'plan', operator: 'is', value: 'pro' }];
    expect(repairConditions(fine, PROPERTIES)).toBe(fine);
    expect(repairConditions(fine, PROPERTIES, { min: 1 })).toBe(fine);
    expect(repairConditions('nope', PROPERTIES)).toEqual([]);
    const repaired = repairConditions(
      [{ property: 'plan', operator: 'is', value: 'pro' }],
      PROPERTIES,
      {
        min: 2,
      },
    );
    expect(repaired).toHaveLength(2);
    expect(repaired.every((row) => typeof row.id === 'string' && row.id !== '')).toBe(true);
    expect(repaired[0]).toMatchObject({ property: 'plan', operator: 'is', value: 'pro' });
  });
});

describe('untrusted input', () => {
  it('keeps only known properties and their operators, as strings, with unique ids', () => {
    const rows = sanitizeConditions(
      [
        { id: 'a', property: 'plan', operator: 'is', value: 'pro' },
        { id: 'a', property: 'seats', operator: 'DROP TABLE', value: 3 },
        { property: '__proto__', operator: 'is', value: { evil: true } },
        'nonsense',
        null,
      ],
      PROPERTIES,
    );
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual({ id: 'a', property: 'plan', operator: 'is', value: 'pro' });
    expect(rows[1]!.id).not.toBe('a');
    expect(rows[1]).toMatchObject({ property: 'seats', operator: '', value: '3' });
    expect(rows[2]).toMatchObject({ property: '', operator: '', value: '' });
    expect(sanitizeConditions('x', PROPERTIES)).toEqual([]);
  });

  it('replaces ids that are unsafe or names an object already has', () => {
    const rows = sanitizeConditions(
      [
        { id: '__proto__', property: 'plan', operator: 'is', value: 'pro' },
        { id: 'a b<script>', property: 'plan', operator: 'is', value: 'pro' },
        { id: 'x'.repeat(65), property: 'plan', operator: 'is', value: 'pro' },
        { id: 'ok-1_A', property: 'plan', operator: 'is', value: 'pro' },
      ],
      PROPERTIES,
    );
    expect(rows[0]!.id).not.toBe('__proto__');
    expect(rows[1]!.id).not.toBe('a b<script>');
    expect(rows[2]!.id).toMatch(/^c-/);
    expect(rows[3]!.id).toBe('ok-1_A');
    const named = sanitizeConditions(
      ['constructor', 'toString'].map((id) => ({
        id,
        property: 'plan',
        operator: 'is',
        value: 'pro',
      })),
      PROPERTIES,
    );
    expect(named.map((row) => row.id)).not.toContain('constructor');
    expect(named.map((row) => row.id)).not.toContain('toString');
    for (const row of rows) expect(row.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });

  it('keeps at most max rows and cuts each value to maxLength', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: `r${i}`,
      property: 'coupon',
      operator: 'is',
      value: 'v'.repeat(20),
    }));
    const rows = sanitizeConditions(many, PROPERTIES, { max: 2, maxLength: 8 });
    expect(rows.map((row) => row.id)).toEqual(['r0', 'r1']);
    expect(rows[0]!.value).toBe('vvvvvvvv');
    expect(sanitizeConditions(many, PROPERTIES)[0]!.value).toHaveLength(20);
    expect(
      sanitizeConditions(
        [{ property: 'coupon', operator: 'is', value: 'v'.repeat(2000) }],
        PROPERTIES,
      )[0]!.value,
    ).toHaveLength(1000);
  });
});

describe('validateConditions', () => {
  it("reports each row's problems by id, and nothing when complete", () => {
    const errors = validateConditions(
      [
        { id: 'ok', property: 'plan', operator: 'is', value: 'pro' },
        { id: 'none', property: '', operator: '', value: '' },
        { id: 'op', property: 'plan', operator: 'gt', value: 'pro' },
        { id: 'num', property: 'seats', operator: 'gt', value: 'ten' },
        { id: 'enum', property: 'plan', operator: 'is', value: 'free' },
        { id: 'empty', property: 'coupon', operator: 'is', value: '  ' },
        { id: 'bool', property: 'trial', operator: 'is', value: 'maybe' },
      ],
      PROPERTIES,
    );
    expect(errors.ok).toBeUndefined();
    expect(errors.none).toEqual({ property: 'Choose a property.' });
    expect(errors.op).toEqual({ operator: 'Choose a condition this property takes.' });
    expect(errors.num).toEqual({ value: 'Enter a number.' });
    expect(errors.enum).toEqual({ value: 'Choose one of the listed values.' });
    expect(errors.empty).toEqual({ value: 'Enter a value.' });
    expect(errors.bool).toEqual({ value: 'Choose one of the listed values.' });
    expect(
      validateConditions([{ id: 'x', property: '', operator: '', value: '' }], PROPERTIES, {
        propertyRequired: 'Eigenschaft wählen.',
      }).x,
    ).toEqual({ property: 'Eigenschaft wählen.' });
  });

  it('reports rows whose ids are object names, never hiding them on the prototype', () => {
    const rows = ['__proto__', 'constructor', 'toString'].map((id) => ({
      id,
      property: '',
      operator: '',
      value: '',
    }));
    const errors = validateConditions(rows, PROPERTIES);
    expect(Object.keys(errors).sort()).toEqual(['__proto__', 'constructor', 'toString']);
    expect(JSON.stringify(errors)).toContain('__proto__');
    expect(Object.getPrototypeOf(errors)).toBeNull();
    expect(Object.keys(validateConditions([], PROPERTIES))).toEqual([]);
  });

  it('reports a value longer than maxLength', () => {
    const row = { id: 'long', property: 'coupon', operator: 'is', value: 'v'.repeat(11) };
    expect(validateConditions([row], PROPERTIES, {}, { maxLength: 10 }).long).toEqual({
      value: 'Use 10 characters or fewer.',
    });
    expect(validateConditions([row], PROPERTIES).long).toBeUndefined();
  });
});

describe('text', () => {
  it('describes rows and names rows, remove and the limit', () => {
    const row = { id: 'a', property: 'plan', operator: 'is', value: 'pro' };
    expect(describeCondition(row, PROPERTIES)).toBe('Plan is Pro');
    expect(describeCondition({ ...row, property: '' }, PROPERTIES)).toBe('empty');
    expect(conditionRowLabel(1)).toBe('Condition 2');
    expect(conditionRemoveLabel(0, row, PROPERTIES)).toBe('Remove condition 1: Plan is Pro');
    expect(conditionLimitText(5)).toBe('Up to 5 conditions.');
    expect(conditionRowLabel(0, { row: 'Bedingung {index}' })).toBe('Bedingung 1');
  });
});

describe('unknown property types', () => {
  const dated = { key: 'when', label: 'When', type: 'date' } as unknown as ConditionProperty;

  it('treats a type it doesn’t know as text', () => {
    expect(conditionOperators(dated)).toEqual(CONDITION_OPERATORS.text);
    expect(createCondition([dated])).toMatchObject({ property: 'when', operator: 'is' });
    expect(conditionValueControl(dated)).toEqual({ control: 'input', inputType: 'text' });
    expect(conditionProperties([dated])[0]?.type).toBe('text');
  });

  it('validates and sanitizes rows on such a property without throwing', () => {
    const rows = [{ id: 'a', property: 'when', operator: 'is', value: 'today' }];
    expect(() => validateConditions(rows, [dated])).not.toThrow();
    expect(Object.keys(validateConditions(rows, [dated]))).toEqual([]);
    expect(sanitizeConditions(rows, [dated])[0]?.operator).toBe('is');
    const proto = { key: 'p', label: 'P', type: 'constructor' } as unknown as ConditionProperty;
    expect(conditionOperators(proto)).toEqual(CONDITION_OPERATORS.text);
  });
});

describe('inherited names', () => {
  it('never reads an operator label off Object.prototype', () => {
    expect(conditionOperatorLabel('toString')).toBe('toString');
    expect(conditionOperatorLabel('constructor', PROPERTIES[0])).toBe('constructor');
  });

  it('leaves a placeholder named after an inherited member as written', () => {
    expect(conditionRowLabel(0, { row: 'Row {index} {constructor}' })).toBe('Row 1 {constructor}');
  });
});

describe('number values', () => {
  const numeric: ConditionProperty[] = [{ key: 'n', label: 'N', type: 'number' }];
  const check = (value: string) =>
    validateConditions([{ id: 'x', property: 'n', operator: 'eq', value }], numeric).x;

  it.each(['0x1F', '0b11', '0o7', '1e3', 'Infinity', '1.', '--1'])('rejects %s', (value) => {
    expect(check(value)).toEqual({ value: 'Enter a number.' });
  });

  it.each(['12', '-3.5', '.5', '-.5', '0'])('accepts %s', (value) => {
    expect(check(value)).toBeUndefined();
  });
});

describe('conditionLimitText plurals', () => {
  it('uses the singular for one', () => {
    expect(conditionLimitText(1)).toBe('Up to 1 condition.');
    expect(conditionLimitText(1, {}, 'en')).toBe('Up to 1 condition.');
  });

  it('never lets the English singular shadow a translated limit', () => {
    expect(conditionLimitText(1, { limit: 'Hasta {max} condiciones.' }, 'es')).toBe(
      'Hasta 1 condiciones.',
    );
  });

  it('picks a |-separated form by the locale’s plural rules', () => {
    const limit = 'zero {max}|one|two|few {max}|many {max}|other {max}';
    expect(conditionLimitText(2, { limit, limitOne: limit }, 'ar')).toBe('two');
    expect(conditionLimitText(3, { limit, limitOne: limit }, 'ar')).toBe('few 3');
    expect(conditionLimitText(11, { limit, limitOne: limit }, 'ar')).toBe('many 11');
    expect(conditionLimitText(1, { limit, limitOne: limit }, 'ar')).toBe('one');
  });
});
