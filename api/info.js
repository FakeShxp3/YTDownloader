const ytdl = require('@distube/ytdl-core');

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    try {
        const { url } = req.query;

        if (!url || !ytdl.validateURL(url)) {
            return res.status(400).json({ error: 'Invalid YouTube URL' });
        }

        const info = await ytdl.getInfo(url);

        // Get ALL formats with video
        const allFormats = info.formats.filter(f => f.hasVideo && f.qualityLabel);

        // Sort by quality (highest first)
        allFormats.sort((a, b) => {
            const aHeight = parseInt(a.qualityLabel) || 0;
            const bHeight = parseInt(b.qualityLabel) || 0;
            return bHeight - aHeight;
        });

        // Deduplicate, prioritize formats WITH audio
        const formatsMap = new Map();

        for (const format of allFormats) {
            const key = `${format.qualityLabel}-${format.container}`;
            const existing = formatsMap.get(key);

            if (!existing || (format.hasAudio && !existing.hasAudio)) {
                formatsMap.set(key, {
                    itag: format.itag,
                    qualityLabel: format.qualityLabel,
                    container: format.container,
                    hasAudio: format.hasAudio,
                    hasVideo: format.hasVideo
                });
            }
        }

        const uniqueFormats = Array.from(formatsMap.values());

        const videoDetails = {
            title: info.videoDetails.title,
            thumbnail: info.videoDetails.thumbnails[info.videoDetails.thumbnails.length - 1].url,
            lengthSeconds: info.videoDetails.lengthSeconds,
            formats: uniqueFormats
        };

        res.status(200).json(videoDetails);
    } catch (error) {
        console.error('Error fetching video info:', error);
        res.status(500).json({ error: 'Failed to fetch video information', details: error.message });
    }
};
