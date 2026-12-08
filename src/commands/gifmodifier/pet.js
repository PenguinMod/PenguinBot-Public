/**
 * @fileoverview PenguinBot implementation of https://github.com/aDu/pet-pet-gif
 */
/** */
const path = require("path");

const Canvas = require("skia-canvas");
const GIFEncoder = require("gif-encoder-2");

// DISCLOSURE: 11/9/2026, ported with ai from GifModifierCommand to GifSingleCommand
const GifSingleCommand = require('../../classes/gif-single.js');

// frameSet should align with petpet-sheet.png
const frameSet = [
    { x: 0, y: 0, },
    { x: 1, y: 0, },
    { x: 2, y: 0, },
    { x: 3, y: 0, },
    { x: 0, y: 1, },
    { x: 1, y: 1, },
    { x: 2, y: 1, },
    { x: 3, y: 1, },
    { x: 0, y: 2, },
    { x: 1, y: 2, },
];

class Command extends GifSingleCommand {
    constructor() {
        super();
        this.name = "pet";
        this.description = "make a pet pet gif";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["petpet", "petgif"];

        this.commandScript = path.join(__dirname, "./pet.js");
    }

    async execute() {
        const { input } = await this.loadImage();
        const frameSheetImage = await Canvas.loadImage(path.join(__dirname, "../../../assets/petpet-sheet.png"));

        const canvas = new Canvas.Canvas(112, 112);
        const ctx = canvas.getContext("2d");

        const encoder = new GIFEncoder(canvas.width, canvas.height);
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"
        encoder.setDelay(20);
        encoder.setTransparent(); // for transparent avatars/images

        for (let i = 0; i < frameSet.length; i++) {
            const frame = frameSet[i];
            ctx.clearRect(0, 0, 112, 112);

            // https://github.com/aDu/pet-pet-gif
            const j = i < 10 / 2 ? i : 10 - i;

            const width = 0.8 + j * 0.02;
            const height = 0.8 - j * 0.05;
            const offsetX = (1 - width) * 0.5 + 0.1;
            const offsetY = (1 - height) - 0.08;

            ctx.drawImage(input, 112 * offsetX, 112 * offsetY, 112 * width, 112 * height);

            const xMult = 112; // width of each frame
            const yMult = 112; // height of each frame
            ctx.drawImage(frameSheetImage, frame.x * xMult, frame.y * yMult, xMult, yMult, 0, 0, 112, 112);

            encoder.addFrame(ctx);
        }

        return await this.render(encoder);
    }
}

module.exports = Command;
