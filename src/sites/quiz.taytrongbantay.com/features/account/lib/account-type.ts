/** Loại tài khoản — khớp enum backend `AccountType` (Identity): `youth` = Thiếu niên, `mentor` = ACHD. */
export const AccountType = { Youth: "youth", Mentor: "mentor" } as const;
export type AccountType = (typeof AccountType)[keyof typeof AccountType];

export const ACCOUNT_TYPES: readonly AccountType[] = [AccountType.Youth, AccountType.Mentor];
