import { expect, it } from 'vitest'
import { getBuildHash } from './build-manifest-plugin'

// It was a hash of the time and a random number, so a rebuild of one commit offered every tab a reboot.
it('names a build by its commit, so a rebuild of one commit is not an update', () => {
  const env = { VERCEL_GIT_COMMIT_SHA: '0123456789abcdef0123456789abcdef01234567' }
  expect(getBuildHash(env)).toBe('0123456789ab')
  expect(getBuildHash({})).toBe(getBuildHash({}))
})
