/*
  The saved game. It is already loaded the first time someone opens the site,
  and their own save takes over from there as they play.

  To update it: in the app, Share > Save game file, then replace this file
  with the download. Or add a line to "rounds" by hand: one score per player,
  in the same order as "players".

  To offer no preloaded game, set window.CURRENT_GAME = null;
*/
window.CURRENT_GAME = {
  "id": "family-game",
  "players": [
    { "name": "MJ" },
    { "name": "SJ" },
    { "name": "AJ" },
    { "name": "VJ" },
    { "name": "RJ" }
  ],
  "rounds": [
    [16, 14, 16, 11, 0],
    [12, 22, 27, 25, 0],
    [15, 32, 16, 0, 38]
  ]
};
