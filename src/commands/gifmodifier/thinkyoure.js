const fs = require("fs/promises");
const path = require("path");

const Canvas = require("skia-canvas");
const GIFEncoder = require("gif-encoder-2");

const isGif = require("../../util/is-gif.js");
const decodeGif = require("../../util/decode-gif.js");
const SkiaCanvasUtil = require("../../util/canvas-util-skia.js");

// DISCLOSURE: 11/9/2026, ported with ai from GifModifierCommand to MediaModifierCommand
const MediaModifierCommand = require("../../classes/media-modifier.js");

// frameSet should align with you-are-nuts-sheet.png
const frameSet = [
    { x: 0, y: 0, },
    { x: 1, y: 0, },
    { x: 2, y: 0, },
    { x: 3, y: 0, },
    { x: 4, y: 0, },
    { x: 5, y: 0, },
    { x: 0, y: 1, },
    { x: 1, y: 1, },
    { x: 2, y: 1, },
    { x: 3, y: 1, },
    { x: 4, y: 1, },
    { x: 5, y: 1, },
    { x: 0, y: 2, },
    { x: 1, y: 2, },
    { x: 2, y: 2, },
    { x: 3, y: 2, },
    { x: 4, y: 2, },
    { x: 5, y: 2, },
    { x: 0, y: 3, },
    { x: 1, y: 3, },
    { x: 2, y: 3, },
    { x: 3, y: 3, },
    { x: 4, y: 3, },
    { x: 5, y: 3, },
    { x: 0, y: 4, },
    { x: 1, y: 4, },
    { x: 2, y: 4, },
    { x: 3, y: 4, },
    { x: 4, y: 4, },
    { x: 5, y: 4, },
    { x: 0, y: 5, },
    { x: 1, y: 5, },
    { x: 0, y: 0, },
    { x: 0, y: 0, },
];

const strokeText = (ctx, text, x, y) => {
    const orgFill = ctx.fillStyle;
    ctx.fillStyle = ctx.strokeStyle;

    ctx.fillText(text, x - 2, y - 2);
    ctx.fillText(text, x + 2, y - 2);
    ctx.fillText(text, x - 2, y + 2);
    ctx.fillText(text, x + 2, y + 2);

    ctx.fillStyle = orgFill;
};

class ThinkYoureCommand extends MediaModifierCommand {
    constructor() {
        super();
        this.name = "thinkyoure";
        this.description = "Adds the text and image into the \"I think you're nuts.\" scene in the SMMV.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["thinkyour", "ithinkyour", "ithinkyoure"];

        this.commandScript = path.join(__dirname, "./thinkyoure.js");
    }

    /**
     * @param {import("../util/utility-command.js")} util
     * @returns {Promise<object|false>|object|false}
     */
    async prepare(message, args, util) {
        const [imageBuffer] = await util.getInputImagesForCommand(1, true);
        if (!imageBuffer) return false;

        let memeText = message.author.username;
        const argumentText = String(args.join(' ')).trim();
        const hasArgumentText = argumentText.length > 0;
        if (hasArgumentText)
            memeText = argumentText;

        const mention = message.mentions.users.first();
        if (mention && (!hasArgumentText || argumentText === `<@${mention.id}>`))
            memeText = mention.username;

        return {
            imageBuffer,
            usingGif: isGif(imageBuffer),
            memeText,
        };
    }

    /**
     * @param {MediaModifierNativeBridgeData} bridgeData
     * @param {object} preparedData `this.prepare`
     * @returns {Promise<object>|object}
     */
    async createBridge(_, __, ___, bridgeData, preparedData) {
        const imagePath = path.join(bridgeData.tempDir, "input.bin");
        await fs.writeFile(imagePath, preparedData.imageBuffer);
        return {
            imagePath,
            usingGif: preparedData.usingGif,
            memeText: preparedData.memeText,
        };
    }

    /**
     * Loads a Skia Canvas image or decoded GIF frames.
     * @returns {Promise<{ input:(import("skia-canvas").Image|{ frames:[import("skia-canvas").Image], reader:import("omggif").GifReader }), isGif:boolean }>}
     */
    async loadImage() {
        const buffer = await fs.readFile(this.serializableData.imagePath);
        if (this.serializableData.usingGif)
            return { isGif: true, input: await decodeGif(buffer, "canvas") };
        return { isGif: false, input: await Canvas.loadImage(buffer) };
    }

    async execute() {
        const { input, isGif } = await this.loadImage();
        const memeText = this.serializableData.memeText;

        const canvas = new Canvas.Canvas(256, 256);
        const ctx = canvas.getContext("2d");

        const encoder = new GIFEncoder(canvas.width, canvas.height);
        const frameSheetImage = await Canvas.loadImage(path.join(__dirname, "../../../assets/you-are-nuts-sheet.png"));

        // gif stuff
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"
        encoder.setDelay(Math.round(1000 / 24)); // 24 FPS?

        ctx.textAlign = "top";
        ctx.textDrawingMode = "glyph";
        ctx.strokeStyle = "#223";

        for (let idx = 0; idx < frameSet.length; idx++) {
            const frame = frameSet[idx];
            const xMult = 442 / 2; // width of each frame
            const yMult = 338 / 2; // height of each frame

            ctx.drawImage(frameSheetImage, frame.x * xMult, frame.y * yMult, xMult, yMult, 0, 0, 256, 256);

            ctx.fillStyle = "white";
            ctx.textBaseline = "top";
            ctx.font = "bold 42px Arial";

            if (idx > 2 && idx < 9) {
                strokeText(ctx, "I", 15, 9);
                ctx.fillText("I", 15, 9);
            }

            if (idx >= 9) {
                strokeText(ctx, "I Think..", 15, 9);
                ctx.fillText("I Think..", 15, 9);
            }

            if (idx > 14) {
                strokeText(ctx, "You're", 3, 197);
                ctx.fillText("You're", 3, 197);
            }

            if (idx >= 23) {
                ctx.fillStyle = "#111";
                ctx.textBaseline = "middle";
                ctx.font = "32px \"Times New Roman\"";
                ctx.fillRect(118, 175, 134, 77);

                ctx.fillStyle = "yellow";
                SkiaCanvasUtil.fillText(ctx, memeText, 118, 175 + 38, 134);
            }

            encoder.addFrame(ctx);
        }

        ctx.fillStyle = "white";

        for (let i = 0; i < 11; i++) {
            const yPos = Math.round((i / 10) * 256);
            ctx.fillRect(0, -256 + yPos, 256, 256);

            if (!isGif) {
                ctx.drawImage(input, 0, -256 + yPos, 256, 256);
            } else {
                ctx.drawImage(input.frames[0], 0, -256 + yPos, 256, 256);
            }

            encoder.addFrame(ctx);
        }

        // just repeat last frame a few times
        let repeatCount = 12;
        ctx.fillRect(0, 0, 256, 256);

        if (!isGif) {
            ctx.drawImage(input, 0, 0, 256, 256);
        } else {
            const numFrames = input.reader.numFrames();
            repeatCount = 12 - numFrames;

            for (let i = 0; i < input.frames.length; i++) {
                if (i > 191) break; // if the gif is 192+ frames, just dont render more than 192 frames

                const frame = input.frames[i];
                const frameInfo = input.reader.frameInfo(i);

                encoder.setDelay(frameInfo.delay * 10);
                ctx.fillRect(0, 0, 256, 256);
                ctx.drawImage(frame, 0, 0, 256, 256);

                encoder.addFrame(ctx);
            }
        }

        if (repeatCount >= 1) {
            for (let i = 0; i < repeatCount; i++)
                encoder.addFrame(ctx);
        }

        return await this.render(encoder);
    }

    /**
     * Exports the rendered GIF.
     * @param {import("gif-encoder-2")} encoder
     * @returns {Promise<{files:[string]}>}
     */
    async render(encoder) {
        const tempDir = this.bridgeData.tempDir;
        const outputPath = path.join(tempDir, "output-thinkyoure.gif");

        encoder.finish();
        await fs.writeFile(outputPath, encoder.out.getData());
        return { files: [outputPath] };
    }
}

module.exports = ThinkYoureCommand;
