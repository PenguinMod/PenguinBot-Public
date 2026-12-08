const fs = require('fs/promises');
const path = require('path');

const uuid = require('uuid');

const botEmojis = require("../util/bot-emojis.js");
const OptionType = require('../util/optiontype.js');
const TempFolder = require("../util/temp-folder.js");
const runNewThread = require('../util/multi-thread.js');

const BaseCommand = require("./base-command.js");

/**
 * This class shouldnt do anything really in constructor,
 * as a new instance will be made each time the "Editing media" thread is made.
 * 
 * New instances are made by the "Editing media" thread to reduce performance impact when running `MediaModifierCommand`.
 * 
 * Despite FFmpeg being used externally for video commands, most commands will draw images for each frame so we still
 * need to run them in separate processes for performance.
 */
// TODO: Should add a switch in MediaModifierCommand to disable multi-threading
class MediaModifierCommand extends BaseCommand {
    constructor() {
        super();

        /**
         * Should be set to the current script's path like so:
         * ```js
         * this.commandScript = path.join(__dirname, "./my-command.js");
         * ```
         * @type {string}
         */
        this.commandScript = path.join(__dirname, "./media-modifier.js");
        /**
         * The worker script to use. Not recommended you change this.
         * @type {string}
         */
        this.workerScript = path.join(__dirname, "../resources/worker/media-modifier.worker.js");
        /**
         * Is only `true` inside of `this.execute`.
         * @type {boolean}
         */
        this.isWorker = false;

        /** @private Only accessible when `this.isWorker === true` */
        this._bridgeData = undefined;
        /** @private Only accessible when `this.isWorker === true` */
        this._serializableData = undefined;
    }

    /**
     * @typedef MediaModifierNativeBridgeData
     * @property {string} tempDir the temporary directory for this invocation
     */
    /**
     * **Only accessible within `this.execute()`.**
     * 
     * Information about the current invocation.
     * @type {MediaModifierNativeBridgeData}
     */
    get bridgeData() {
        if (this.isWorker)
            return this._bridgeData;
        throw new Error("Not accessible outside of worker");
    }
    /**
     * **Only accessible within `this.execute()`.**
     * 
     * Can be used to pass custom data to the new thread when it is created.
     * @type {object}
     */
    get serializableData() {
        if (this.isWorker)
            return this._serializableData;
        throw new Error("Not accessible outside of worker");
    }

    /**
     * Prepares invocation-specific data before the command starts.
     * Should gather user inputs like `util.getInputImagesForCommand`.
     * 
     * This should return `false` if this function itself has rejected the command early before running.
     * @param {import("discord.js").Message} message
     * @param {string[]} args
     * @param {import("../util/utility-command.js")} util
     * @returns {Promise<object|false>|object|false} If the command was cancelled and the message was already replied to, then this should return `false`.
     */
    async prepare(message, args, util) {
        // should be overridden if used
        return {};
    }
    /**
     * Can be used to pass custom data to the new thread when it is created.
     * 
     * Files to use in the new thread can also be made in the `tempDir` provided here.
     * @param {import("discord.js").Message} message 
     * @param {string[]} args 
     * @param {import("../util/utility-command.js")} util 
     * @param {MediaModifierNativeBridgeData} bridgeData Information about the current invocation.
     * @param {object} preparedData `this.prepare`
     * @returns {Promise<object>|object}
     */
    async createBridge(message, args, util, bridgeData, preparedData) {
        // should be overridden if used
        return {};
    }
    /**
     * Executes within the new thread.
     * @returns {Promise<{files:[string]}>} Object; should at least contain `files` with the final filePaths created
     */
    async execute() {
        // should be overridden all the time
        throw new Error("Not implemented");
    }

    /**
     * Runs when the command is called
     * @param {import("discord.js").Message} message 
     * @param {string[]} args 
     * @param {import("../util/utility-command.js")} util 
     * @returns {Promise<any>}
     */
    async invoke(message, args, util) {
        // NOTE: `this.prepare` can reject early, so if it is `false`, then it rejected early and we should return
        const preparedData = await this.prepare(message, args, util);
        if (preparedData === false) return;

        // start making the media
        const loadingMessage = await message.reply({ content: `-# Creating media... ${botEmojis.loading}` });
        try {
            const tempName = TempFolder.makeTempName(this.name);
            const tempFolder = new TempFolder(tempName);
            await tempFolder.createAndDestroy(async (tempDir) => {
                // create the data for this thread
                const bridgeData = { tempDir };
                const serializableData = await this.createBridge(message, args, util, bridgeData, preparedData);

                // run the thread
                const { files } = await runNewThread(this.workerScript, this.commandScript, { bridgeData, serializableData });
                await loadingMessage.edit({
                    // NOTE: removing the -# at the start here since -# puts the edited mark on a new line, which in turn makes it larger than a usual message edit
                    content: `Rendered by <@${message.author.id}>`,
                    files,
                });
            });
        } catch (err) {
            console.error(err);
            loadingMessage.edit({
                content: `An error occurred while creating media. ❌\n${err}`.substring(0, 2000)
            });
        }
    }
}

module.exports = MediaModifierCommand;
