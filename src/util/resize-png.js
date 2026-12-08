// DISCLOSURE: gpt-oss did this while i did dishes because mathing this out lowk less fun
const sharp = require('sharp');

const resizeBox = ({ width, height }, area) => {
    // Calculate current pixel count and compare with desired area
    const currentArea = width * height;

    // Determine scaling factor to fit within the target area while preserving aspect ratio
    const scale = Math.sqrt(area / currentArea);
    const newWidth = Math.max(1, Math.floor(width * scale));
    const newHeight = Math.max(1, Math.floor(height * scale));

    return { width: newWidth, height: newHeight };
};
const resizePng = async (buffer, area) => {
    // Get original image metadata to determine dimensions
    const metadata = await sharp(buffer).metadata();
    const { width: newWidth, height: newHeight } = resizeBox(metadata, area);

    return await sharp(buffer)
        .resize(newWidth, newHeight)
        .png()
        .toBuffer();
};

module.exports = {
    resizePng,
    resizeBox,
};
