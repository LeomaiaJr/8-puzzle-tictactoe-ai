/*
 * image-slicer.js — turn an uploaded photo into puzzle tiles.
 *
 * Accepts .jpg/.jpeg/.png, center-crops to a square, and slices it into a
 * size x size grid. Returns an array of data-URL pieces indexed by GOAL
 * position (piece 0 = top-left of the solved image), so a tile holding value v
 * renders piece v-1 and the puzzle image reassembles exactly when solved.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var WORK_SIZE = 420; // working square resolution before slicing

  var ImageSlicer = {
    isValidType: function (file) {
      if (!file) return false;
      var name = (file.name || '').toLowerCase();
      var okExt = /\.(jpe?g|png)$/.test(name);
      var okMime = /image\/(jpeg|png)/.test(file.type || '');
      return okExt || okMime;
    },

    // Resolves with an HTMLImageElement or rejects with an Error.
    loadFile: function (file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('Could not read the file.')); };
        reader.onload = function () {
          var img = new Image();
          img.onload = function () { resolve(img); };
          img.onerror = function () { reject(new Error('That file is not a valid image.')); };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    },

    // Resolves with an array of data-URL strings (length size*size).
    slice: function (img, size) {
      var side = Math.min(img.width, img.height);
      var sx = (img.width - side) / 2;
      var sy = (img.height - side) / 2;

      var square = document.createElement('canvas');
      square.width = WORK_SIZE; square.height = WORK_SIZE;
      square.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, WORK_SIZE, WORK_SIZE);

      var tile = WORK_SIZE / size;
      var pieces = [];
      for (var r = 0; r < size; r++) {
        for (var c = 0; c < size; c++) {
          var canvas = document.createElement('canvas');
          canvas.width = tile; canvas.height = tile;
          canvas.getContext('2d').drawImage(
            square, c * tile, r * tile, tile, tile, 0, 0, tile, tile);
          pieces.push(canvas.toDataURL('image/png'));
        }
      }
      return Promise.resolve(pieces);
    },

    // Convenience: validate + load + slice. Rejects with a friendly message.
    fromFile: function (file, size) {
      if (!this.isValidType(file)) {
        return Promise.reject(new Error('Please upload a .jpg or .png image.'));
      }
      var self = this;
      return this.loadFile(file).then(function (img) { return self.slice(img, size); });
    }
  };

  App.ImageSlicer = ImageSlicer;
})(typeof window !== 'undefined' ? window : globalThis);
