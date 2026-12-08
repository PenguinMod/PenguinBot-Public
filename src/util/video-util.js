const ffmpeg = require("./ffmpeg.js");

class VideoUtil {
    /**
     * Retrieves the properties of a video, including its dimensions, frame rate,
     * and total number of frames.
     * @param {import("fluent-ffmpeg").FfmpegCommand} video - The FFmpeg video command instance.
     * @returns {Promise<{width: number, height: number, frameRate: number, frameCount: number|string}>}
     */
    static async getVideoProperties(video) {
        return new Promise((resolve, reject) => {
            video.ffprobe((err, metadata) => {
                if (err) return reject(err);

                const stream = metadata.streams.find(s => s.codec_type === 'video');
                if (!stream) return reject('No video stream found');

                const [numerator, denominator] = stream.avg_frame_rate.split('/');
                const frameRate = Number(numerator) / Number(denominator);
                const frameCount = Number(stream.nb_frames);
                const { width, height } = stream;
                resolve({ width, height, frameRate, frameCount });
            });
        });
    }
}

module.exports = VideoUtil;
