const fs = require('fs/promises');
const path = require('path');

const Canvas = require('skia-canvas');

const ffmpeg = require("../../util/ffmpeg.js");
const VideoUtil = require("../../util/video-util.js");

const VideoOverlayCommand = require('../../classes/video-overlay.js');

class Command extends VideoOverlayCommand {
    constructor() {
        super();
        this.name = "testvideo";
        this.description = "Test video command";
        this.attributes = {
            unlisted: true,
            exclusive: true,
        };
        
        this.commandScript = path.join(__dirname, "./testvideo.js");
    }

    /**
     * Executes within the new thread.
     * @returns {Promise<{files:[string]}>} Object; should at least contain `files` with the final filePaths created
     */
    async execute() {
        // load el video
        const video = ffmpeg(path.join(__dirname, "../../../assets/test.mp4"));
        const { width, height, frameRate, frameCount } = await VideoUtil.getVideoProperties(video);

        // draw frames
        const image = await this.loadImage();
        const canvas = new Canvas.Canvas(width, height);
        const ctx = canvas.getContext('2d');
        for (let i = 0; i < frameCount; i++) {
            ctx.drawImage(image, i, 0, 128, 128);
            await this.pushFrame(canvas);
        }

        return await this.render(video);
    }
}

// needs to do new Command() in index.js because typing static every time STINKS!
module.exports = Command;