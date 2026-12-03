// One publication interval. Started at upstream's 250 ms; measured down to zero.
// Consumer acknowledgements bound work naturally; see docs/BROWSER.md for host results.
module.exports = { FRAME_INTERVAL_MS: 0, FRAME_FORMAT: 'jpeg', BUFFER_OVERLAP_MS: 500 };
