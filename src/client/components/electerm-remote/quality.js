export const resolutions = ['auto', '1080p', '720p', '540p']
export const frameRates = [15, 30, 60]
export const defaultResolution = '1080p'
export const defaultFrameRate = 30

const size = {
  '1080p': [1920, 1080],
  '720p': [1280, 720],
  '540p': [960, 540]
}

const bitrate = {
  auto: 12000000,
  '1080p': 8000000,
  '720p': 4000000,
  '540p': 2000000
}

/**
 * Normalize quality preferences to supported resolution and frame rate.
 * @author xiaogui
 * @since 2026-12-29 12:03:02
 * @param {object} value - stored quality preferences
 * @returns {{resolution: string, frameRate: number}} normalized quality
 */
export function normalizeQuality (value = {}) {
  return {
    resolution: resolutions.includes(value?.resolution) ? value.resolution : defaultResolution,
    frameRate: frameRates.includes(value?.frameRate) ? value.frameRate : defaultFrameRate
  }
}

/**
 * Build getDisplayMedia constraints for the selected quality.
 * @author xiaogui
 * @since 2026-12-29 12:03:19
 * @param {object} value - quality preferences
 * @returns {object} media constraints
 */
export function captureConstraints (value) {
  const { resolution, frameRate } = normalizeQuality(value)
  const video = { frameRate: { ideal: frameRate, max: frameRate } }
  const dimensions = size[resolution]
  if (dimensions) {
    video.width = { ideal: dimensions[0] }
    video.height = { ideal: dimensions[1] }
  }
  return { video, audio: false }
}

/**
 * Build WebRTC sender encoding parameters and track content hint.
 * @author xiaogui
 * @since 2026-12-29 12:03:38
 * @param {object} value - quality preferences
 * @returns {{maxBitrate: number, maxFramerate: number, degradationPreference: string, contentHint: string}} encoder settings
 */
export function encodingParameters (value) {
  const { resolution, frameRate } = normalizeQuality(value)
  return {
    maxBitrate: Math.min(20000000, Math.round(bitrate[resolution] * frameRate / 30)),
    maxFramerate: frameRate,
    degradationPreference: frameRate >= 60 ? 'maintain-framerate' : 'balanced',
    contentHint: frameRate >= 60 ? 'motion' : 'detail'
  }
}
