const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');

const ffmpeg = require("../util/ffmpeg.js");
const VideoUtil = require("../util/video-util.js");

const MediaModifierCommand = require('./media-modifier.js');

/**
 * Represents commands that only need to modify an existing video asset and render a user-provided overlay above them.
 */
class VideoOverlayCommand extends MediaModifierCommand {
    constructor() {
        super();

        /**
         * Should be set to the current script's path like so:
         * ```js
         * this.commandScript = path.join(__dirname, "./my-command.js");
         * ```
         * @type {string}
         */
        this.commandScript = path.join(__dirname, "./video-overlay.js");

        /** @private Safe to use because this is guaranteed to be per-instance within `execute` */
        this._frame = 0;
    }

    // NOTE: PREMADE OVERRIDES
    /**
     * **DO NOT OVERRIDE.**
     * @param {import("../util/utility-command.js")} util
     * @returns {Promise<object|false>|object|false}
     */
    async prepare(_, __, util) {
        const [imageBuffer] = await util.getInputImagesForCommand();
        if (!imageBuffer) return false;
        return { imageBuffer };
    }
    /**
     * **DO NOT OVERRIDE.**
     * @param {MediaModifierNativeBridgeData} bridgeData Information about the current invocation.
     * @param {object} preparedData `this.prepare`
     * @returns {Promise<object>|object}
     */
    async createBridge(_, __, ___, bridgeData, preparedData) {
        const imagePath = path.join(bridgeData.tempDir, "input.png");
        await fs.writeFile(imagePath, preparedData.imageBuffer);
        return { imagePath };
    }

    /**
     * Gets the raw input image buffer. Avoid using this in cases where `this.loadImage()` works better.
     * @returns {Promise<Buffer>}
     */
    async getBuffer() {
        return await fs.readFile(this.serializableData.imagePath);
    }
    /**
     * Loads the image into skia-canvas
     * @returns {Promise<import("skia-canvas").Image>}
     */
    async loadImage() {
        const buffer = await this.getBuffer();
        const image = await Canvas.loadImage(buffer);
        return image;
    }

    /**
     * Saves a frame to the tempDir
     * @param {import("skia-canvas").Canvas} canvas skia-canvas to get the frame from
     */
    async pushFrame(canvas) {
        const framePath = path.join(this.bridgeData.tempDir, `frame${String(this._frame).padStart(6, '0')}.png`);
        await fs.writeFile(framePath, await canvas.toBuffer("image/png"));
        this._frame += 1;
    }
    /**
     * Renders the video
     * @param {import("fluent-ffmpeg").FfmpegCommand} video
     * @returns {Promise<{files:[string]}>}
     */
    async render(video) {
        const tempDir = this.bridgeData.tempDir;
        const videoPathOutput = path.join(tempDir, 'output-overlay.mp4');
        const { width, height, frameRate, frameCount } = await VideoUtil.getVideoProperties(video);
        return new Promise((resolve, reject) => {
            video
                .input(path.join(tempDir, 'frame%06d.png')) // Input frames
                .inputFPS(frameRate)
                .complexFilter([{
                    filter: 'overlay',
                    options: {
                        x: 0,
                        y: 0,
                        eof_action: 'pass',
                        repeatlast: 0,
                    },
                }])
                .outputFPS(frameRate)
                .output(videoPathOutput)
                .on('end', () => {
                    resolve({ files: [videoPathOutput] });
                })
                .on('error', err => {
                    reject(err);
                })
                .run();
        });
    }
}

module.exports = VideoOverlayCommand;
