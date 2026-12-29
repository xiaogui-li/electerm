const resolutions = ['auto', '1080p', '720p', '540p']
const frameRates = [15, 30, 60]
const defaultResolution = '1080p'
const defaultFrameRate = 30

function normalizeQuality (value = {}) {
  return {
    resolution: resolutions.includes(value?.resolution) ? value.resolution : defaultResolution,
    frameRate: frameRates.includes(value?.frameRate) ? value.frameRate : defaultFrameRate
  }
}

module.exports = {
  resolutions,
  frameRates,
  defaultResolution,
  defaultFrameRate,
  normalizeQuality
}
