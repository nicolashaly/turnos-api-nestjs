import { shiftSchema } from './shifts.schemas';

describe('shiftSchema', () => {
  const base = { employeeId: 1, startsAt: '2027-01-01T08:00:00Z' };

  it('accepts a shift that ends after it starts', () => {
    expect(
      shiftSchema.safeParse({ ...base, endsAt: '2027-01-01T12:00:00Z' })
        .success,
    ).toBe(true);
  });

  it.each(['2027-01-01T08:00:00Z', '2027-01-01T07:00:00Z'])(
    'rejects endsAt %s (not after startsAt)',
    (endsAt) => {
      expect(shiftSchema.safeParse({ ...base, endsAt }).success).toBe(false);
    },
  );

  it('compares instants, not local times', () => {
    // 09:00-03:00 is 12:00 UTC, after 08:00 UTC.
    expect(
      shiftSchema.safeParse({ ...base, endsAt: '2027-01-01T09:00:00-03:00' })
        .success,
    ).toBe(true);
  });

  it('rejects a datetime without offset', () => {
    expect(
      shiftSchema.safeParse({ ...base, endsAt: '2027-01-01T12:00:00' }).success,
    ).toBe(false);
  });
});
