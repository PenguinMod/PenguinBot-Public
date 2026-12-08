/**
 * @fileoverview centralizing `ffmpeg.setFfmpegPath` so not every file needs to do it
 */
/** */
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

module.exports = ffmpeg;
