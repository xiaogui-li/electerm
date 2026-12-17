/**
 * Normalize a release version string into the tag used by update comparison.
 * Accepts both three-segment upstream tags and four-segment fork tags so an
 * update check never fails just because the published version has an extra
 * segment. The full string is preserved for correct version comparison.
 *
 * @author xiaogui
 * @since 2026-12-17 17:56:00
 * @param {string} value - Raw version text from version.html
 * @returns {string} Normalized tag (e.g. v6.6.6.2), or empty if invalid
 */
export default function normalizeReleaseTag (value) {
  if (typeof value !== 'string') return ''
  const match = /^v?(\d+\.\d+\.\d+(?:\.\d+)?)$/.exec(value.trim())
  return match ? 'v' + match[1] : ''
}
