import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  escapeRegex,
  isNonEmptyString,
  isValidEmail,
  isValidObjectId,
  isValidPassword,
  parsePositiveInt,
} from '../src/utils/validation.js';

describe('validation helpers', () => {
  test('isNonEmptyString enforces trimmed min and max lengths', () => {
    assert.equal(isNonEmptyString('  hi  ', 2, 10), true);
    assert.equal(isNonEmptyString('   ', 1, 10), false);
    assert.equal(isNonEmptyString('abcdef', 1, 5), false);
    assert.equal(isNonEmptyString({ $ne: '' }, 1, 10), false);
  });

  test('isValidEmail validates basic email format and rejects objects', () => {
    assert.equal(isValidEmail('user@example.test'), true);
    assert.equal(isValidEmail('not-an-email'), false);
    assert.equal(isValidEmail(''), false);
    assert.equal(isValidEmail({ $gt: '' }), false);
  });

  test('isValidPassword rejects blank spaces, short inputs, and >72 UTF-8 bytes', () => {
    assert.equal(isValidPassword('StrongPass1!'), true);
    assert.equal(isValidPassword('        '), false);
    assert.equal(isValidPassword('short1'), false);
    assert.equal(isValidPassword('a'.repeat(73)), false);
    assert.equal(isValidPassword('é'.repeat(37)), false); // 74 bytes in UTF-8
  });

  test('isValidObjectId accepts 24-hex ObjectId strings only', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidObjectId('invalid-id'), false);
    assert.equal(isValidObjectId(12345), false);
  });

  test('escapeRegex neutralizes regex metacharacters', () => {
    const escaped = escapeRegex('error (500)? [api].*');
    const regex = new RegExp(escaped);
    assert.equal(regex.test('error (500)? [api].*'), true);
    assert.equal(regex.test('error X500Y ZapiWabc'), false);
  });

  test('parsePositiveInt clamps invalid, negative, and oversized values', () => {
    assert.equal(parsePositiveInt('3', 1, 10), 3);
    assert.equal(parsePositiveInt('-5', 1, 10), 1);
    assert.equal(parsePositiveInt('abc', 2, 10), 2);
    assert.equal(parsePositiveInt('999', 1, 50), 50);
  });
});
