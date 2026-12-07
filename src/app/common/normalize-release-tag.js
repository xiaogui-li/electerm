/**
 * Normalize an upgrade tag coming from the renderer into a comparable tag.
 * Fork builds use a 4-segment version (e.g. v6.3.6.2) while upstream uses 3;
 * both must be accepted or startDesktopUpdate rejects with "版本号无效".
 * Mirrors the client-side copy in src/client/common/normalize-release-tag.js.
 *
 * @author xiaogui
 * @since 2026-12-07 15:42:03
 * @param {string} value - Raw release tag or version string
 * @returns {string} Tag with a leading v, or an empty string when invalid
 */
module.exports = function normalizeReleaseTag (value) {
  if (typeof value !== 'string') return ''
  const match = /^v?(\d+\.\d+\.\d+(?:\.\d+)?)$/.exec(value.trim())
  return match ? 'v' + match[1] : ''
}
