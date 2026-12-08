const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');
const GIFEncoder = require("gif-encoder-2");

const { resizeBox } = require("../../util/resize-png.js");
const hasTransparency = require("../../util/has-transparency.js");

const GifSingleCommand = require('../../classes/gif-single.js');

class Command extends GifSingleCommand {
    constructor() {
        super();
        this.name = "makegif";
        this.description = "Makes a static image into a GIF so you can favorite it.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.alias = ["togif", "makeagif", "gif"];

        this.commandScript = path.join(__dirname, "./makegif.js");
    }

    async execute() {
        const { input } = await this.loadImage();
        const inputBuffer = await this.getBuffer();
        const resizedBox = resizeBox(input, 350 * 350);

        const canvas = new Canvas.Canvas(resizedBox.width, resizedBox.height);
        const ctx = canvas.getContext("2d");

        const encoder = new GIFEncoder(canvas.width, canvas.height);
        encoder.start();
        encoder.setRepeat(0); // 0 means "to repeat"
        encoder.setDelay(Math.round(1000 / 1)); // 1 FPS?
        if (await hasTransparency(inputBuffer))
            encoder.setTransparent();
        
        ctx.drawImage(input, 0, 0, resizedBox.width, resizedBox.height);
        encoder.addFrame(ctx);
        return await this.render(encoder);
    }
}

module.exports = Command;