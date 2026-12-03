// Keep raster loading ahead of publication: 50 ms paced frames measured smoother
// than an unpaced 28–29 fps stream (which could replace images before load).
// Consumer acknowledgements bound work naturally; see docs/BROWSER.md for host results.
module.exports = { FRAME_INTERVAL_MS: 50, FRAME_FORMAT: 'jpeg', BUFFER_OVERLAP_MS: 500 };
