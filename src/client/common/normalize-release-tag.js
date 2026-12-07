/**
 * Normalize the version file content into a comparable release tag.
 * Fork builds use a 4-segment version (e.g. 5.15.0.1) while upstream uses 3;
 * both must be accepted or the update check reports "Can not get version info".
 *
 * @author xiaogui
 * @since 2026-12-07 15:00:39
 * @param {string} value - Raw text of version.html
 * @returns {string} Tag with a leading v, or an empty string when invalid
 */
export default function normalizeReleaseTag (value) {
  if (typeof value !== 'string') return ''
  const match = /^v?(\d+\.\d+\.\d+(?:\.\d+)?)$/.exec(value.trim())
  return match ? 'v' + match[1] : ''
}
