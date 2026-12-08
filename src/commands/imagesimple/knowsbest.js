const discord = require("discord.js");

const Canvas = require('skia-canvas');
const sharp = require("sharp");

const SkiaCanvasUtil = require("../../util/canvas-util-skia.js");

const BaseCommand = require("../../classes/base-command.js");

class LicenseCommand extends BaseCommand {
    constructor() {
        super();
        this.name = "knowsbest";
        this.description = "Stop using Anti-PenguinBot language";
        this.descriptionLong = "Makes a \"Stop Using Anti-(Subject) Language\" image."
            + "\n" + "-" + " " + "The first line is used as the subject."
            + "\n" + "-" + " " + "Any other line is used as the \"bad\" example in the image."
            + "\n" + "You can have a maximum of 10 lines.";
        this.attributes = {
            unlisted: false,
            permission: 0,
            lockedToCommands: true,
        };

        this.example = [
            { text: "{{prefix}}knowsbest PenguinBot\nWhy are my commands so delayed?\nWhy does the bot randomly stop working?" },
        ];
        this.alias = ["antilanguage", "stopusinganti"];
    }

    /**
     * @param {import("discord.js").Message} message 
     * @param {string[]} args 
     * @param {import("../../util/utility-command.js")} util 
     */
    async invoke(message, args, util) {
        // the first line is the subject, anything else is in the "Instead of:" column
        const depictedLines = args.join(" ").split("\n");
        const subjectText = depictedLines.shift();
        depictedLines.splice(10, Infinity);
        if (!subjectText)
            return this.reject(message, `You need to specify a focus for this command, see \`${util.prefix}help knowsbest\`.`);

        // NOTE: The total height should be header + all segments for depictedLines; though each segment is split by 7 pixels
        const templateHeader = await Canvas.loadImage('assets/knowsbest/header.png');
        const templateSegment = await Canvas.loadImage('assets/knowsbest/segment.png');
        const totalSegmentHeight = Math.max(0, ((templateSegment.height + 7) * depictedLines.length) - 7);

        // Create a canvas
        const canvas = new Canvas.Canvas(templateHeader.width, templateHeader.height + totalSegmentHeight);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(templateHeader, 0, 0, templateHeader.width, templateHeader.height);

        // draw the subject text
        ctx.font = 'bold 72px Arial';
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = "middle";
        SkiaCanvasUtil.fillText(ctx, `Stop Using Anti-${subjectText} Language`, canvas.width / 2, 56, canvas.width - 16);

        // draw each segment
        const sayTextEmoji = await Canvas.loadImage('assets/knowsbest/salute.png');
        for (let i = 0; i < depictedLines.length; i++) {
            const lineText = depictedLines[i];
            const boxY = templateHeader.height + ((templateSegment.height * i) + (i * 7));
            ctx.drawImage(templateSegment, 0, boxY, templateSegment.width, templateSegment.height);

            // draw the segment text
            ctx.font = 'bold 40px Arial';
            ctx.fillStyle = "#ffffff";
            ctx.textAlign = 'center';
            SkiaCanvasUtil.fillText(ctx, `${lineText}`, 222, boxY + 79, 445 - 32);

            ctx.fillStyle = '#000000';
            SkiaCanvasUtil.fillText(ctx, `${subjectText} knows best`, 681 - 40, boxY + 79, 445 - (32 + 80));
            ctx.drawImage(sayTextEmoji, 811, (boxY + 79) - (80 / 2), 80, 80);
        }
        
        // Convert the canvas to a Discord attachment; downscale to 600 width for jpeg comp
        const intermediateBuffer = await canvas.toBuffer("jpeg");
        const jpegDownscale = await sharp(intermediateBuffer).resize({ width: 600 }).jpeg().toBuffer();
        const attachment = new discord.MessageAttachment(jpegDownscale, 'knowsbest.jpeg');
        message.reply({ files: [attachment] });
    }
}

module.exports = LicenseCommand;
