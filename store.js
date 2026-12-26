/* Somewhere to keep things, other than this browser.
 *
 * This file is empty on purpose and the page works perfectly well with it
 * that way. Progress goes into localStorage, which is the right answer for
 * something that has to run off a file path, off a share, and on a machine
 * with no route to the internet.
 *
 * It exists so that a deployment which wants more than that has a slot to put
 * it in without editing index.html or app.js. Serve your own copy of this
 * path, set window.ORIENTATION_STORE before app.js is parsed, and the engine
 * uses it. Leave any of the five out and that part behaves as it does here.
 *
 *   window.ORIENTATION_STORE = {
 *
 *     // The state to start from. Must be there before this script finishes,
 *     // which is why this is a generated file and not a fetch: the page
 *     // reads it synchronously so the map never flashes up empty.
 *     initial: { explored: [], steps: [], badges: [],
 *                quiz: { passed: false, best: 0, attempts: 0, passedOn: '' } },
 *
 *     // Called after every change. Send it wherever you like. Do not throw
 *     // for a network failure: queue it and retry, or the change is lost.
 *     // A synchronous throw drops through to localStorage as a backstop.
 *     save: function (state) { },
 *
 *     // Who this is. Fills the name on the certificate and takes the text
 *     // field away, so what prints is a name somebody else stands behind.
 *     user: { displayName: 'Firstname Lastname' },
 *
 *     // Called once, the first time the quiz is passed and never again, so
 *     // that issuing something permanent off the back of it is safe.
 *     onPass: function (result) { },  // { score, questions, passedOn }
 *
 *     // A reference that means something because there is a record of it
 *     // somewhere other than the printout. Replaces the derived code.
 *     certificate: { id: 'ABCD-1234-5678' }
 *   };
 *
 * Two things worth knowing if you build one.
 *
 * Serve the static files directly rather than through your application. Then
 * a stopped service means this file fails to load, the global is never set,
 * and the page falls back to the browser instead of going down with you.
 *
 * And on the first visit, send up whatever is already in localStorage before
 * you overwrite it. People have been using the page. Losing their progress on
 * the day you improve it is a poor trade.
 */
