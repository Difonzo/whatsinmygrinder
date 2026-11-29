import { describe, expect, it } from 'vitest';
import { assertPublicUrl, isPrivateAddress } from './http';

describe('isPrivateAddress', () => {
  const privateAddresses = [
    '10.0.0.1',
    '127.0.0.1',
    '169.254.10.20',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '100.64.0.1',
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    '::',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1'
  ];
  for (const address of privateAddresses) {
    it(`blocks ${address}`, () => {
      expect(isPrivateAddress(address)).toBe(true);
    });
  }

  const publicAddresses = ['8.8.8.8', '172.32.0.1', '1.1.1.1', '2001:4860:4860::8888'];
  for (const address of publicAddresses) {
    it(`allows ${address}`, () => {
      expect(isPrivateAddress(address)).toBe(false);
    });
  }
});

describe('assertPublicUrl', () => {
  it('rejects non-HTTPS URLs', async () => {
    await expect(assertPublicUrl(new URL('http://example.com'))).rejects.toThrow('Only HTTPS URLs are supported.');
  });

  it('rejects local hostnames', async () => {
    for (const url of ['https://localhost', 'https://printer.local', 'https://service.internal']) {
      await expect(assertPublicUrl(new URL(url))).rejects.toThrow('This address is not public.');
    }
  });

  it('rejects private IP literals without a DNS lookup', async () => {
    for (const url of ['https://127.0.0.1', 'https://[::1]', 'https://192.168.0.10']) {
      await expect(assertPublicUrl(new URL(url))).rejects.toThrow('This address is not public.');
    }
  });

  it('accepts public IP literals', async () => {
    await expect(assertPublicUrl(new URL('https://8.8.8.8'))).resolves.toBeUndefined();
  });
});
