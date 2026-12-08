const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');

const isGif = require("../util/is-gif.js");
const decodeGif = require("../util/decode-gif.js");

const MediaModifierCommand = require('./media-modifier.js');

/**
 * Represents commands that only take 1 image/GIF input and output 1 final GIF.
 */
class GifSingleCommand extends MediaModifierCommand {
    constructor() {
        super();

        /**
         * Should be set to the current script's path like so:
         * ```js
         * this.commandScript = path.join(__dirname, "./my-command.js");
         * ```
         * @type {string}
         */
        this.commandScript = path.join(__dirname, "./gif-single.js");
        /**
         * Whether or not this command supports GIF input images from the user.
         * @type {boolean}
         */
        this.supportsGif = false;
    }

    // NOTE: PREMADE OVERRIDES
    /**
     * **DO NOT OVERRIDE.**
     * @param {import("../util/utility-command.js")} util
     * @returns {Promise<object|false>|object|false}
     */
    async prepare(_, __, util) {
        const [imageBuffer] = await util.getInputImagesForCommand(1, this.supportsGif);
        if (!imageBuffer) return false;
        return {
            imageBuffer,
            usingGif: this.supportsGif ? isGif(imageBuffer) : false,
        };
    }
    /**
     * **DO NOT OVERRIDE.**
     * @param {MediaModifierNativeBridgeData} bridgeData Information about the current invocation.
     * @param {object} preparedData `this.prepare`
     * @returns {Promise<object>|object}
     */
    async createBridge(_, __, ___, bridgeData, preparedData) {
        const imagePath = path.join(bridgeData.tempDir, "input.bin");
        await fs.writeFile(imagePath, preparedData.imageBuffer);
        return {
            imagePath,
            usingGif: preparedData.usingGif,
        };
    }

    /**
     * Gets the raw input image buffer. Avoid using this in cases where `this.loadImage()` works better.
     * @returns {Promise<Buffer>}
     */
    async getBuffer() {
        return await fs.readFile(this.serializableData.imagePath);
    }
    /**
     * Loads a skia-canvas image when an image is provided,
     * and decoded GIF frames when a GIF is provided.
     * @returns {Promise<{ input:(import("skia-canvas").Image|{ frames:[import("skia-canvas").Image], reader:import("omggif").GifReader }), isGif:boolean }>}
     */
    async loadImage() {
        const buffer = await this.getBuffer();
        if (this.supportsGif && this.serializableData.usingGif)
            return { isGif: true, input: await decodeGif(buffer, "canvas") };
        return { isGif: false, input: await Canvas.loadImage(buffer) };
    }

    /**
     * Renders the GIF
     * @param {import("gif-encoder-2")} encoder
     * @returns {Promise<{files:[string]}>}
     */
    async render(encoder) {
        const tempDir = this.bridgeData.tempDir;
        const outputPath = path.join(tempDir, "output-single.gif");

        encoder.finish();
        await fs.writeFile(outputPath, encoder.out.getData());
        return { files: [outputPath] };
    }
}

module.exports = GifSingleCommand;
