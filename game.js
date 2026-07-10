// Global CTF state
window._cba = true;

const encryptedFlag = [123, 123, 126, 84, 91, 71, 2, 51, 59, 92, 122, 69, 97, 47, 77, 65, 95, 7, 49, 56, 0, 75, 110, 6, 26, 6, 112, 81, 67, 24, 90, 98, 72, 82];

// The exact position from the photo
// White has: R at h2, g5. K at e3. B at d3. N at e5. P at b5, c5.
// Black has: k at e1. r at d1, c2, b2. p at h5.
const initialFen = '8/8/8/1PP1N1Rp/8/3BK3/1rr4R/3rk3 w - - 0 1';

let board = null;
let game = new Chess(initialFen);
let $status = $('#status');

// Helper to force White's turn without changing the board state
function forceWhiteTurn() {
    let fen = game.fen();
    fen = fen.replace(" b ", " w ");
    game.load(fen);
}

// Update the status text
function updateStatus () {
  let statusHTML = '';
  
  // Clear any existing check highlights
  $('#board .square-55d63').removeClass('in-check');
  
  let wCheck = false;
  let bCheck = false;
  
  if (game.turn() === 'w') {
      wCheck = game.in_check();
      let temp = new Chess(game.fen().replace(' w ', ' b '));
      bCheck = temp.in_check();
  } else {
      bCheck = game.in_check();
      let temp = new Chess(game.fen().replace(' b ', ' w '));
      wCheck = temp.in_check();
  }
  
  let b = game.board();
  for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
          if (b[r][c] && b[r][c].type === 'k') {
              let files = 'abcdefgh';
              let sq = files[c] + (8 - r);
              if (b[r][c].color === 'w' && wCheck) {
                  $('#board .square-' + sq).addClass('in-check');
              }
              if (b[r][c].color === 'b' && bCheck) {
                  $('#board .square-' + sq).addClass('in-check');
              }
          }
      }
  }

  if (game.in_checkmate()) {
    statusHTML = 'Game over, checkmate!';
  } else if (game.in_draw()) {
    statusHTML = 'Game over, drawn position';
  } else {
    statusHTML = 'White to move';
    if (wCheck) {
      statusHTML += ', White is in check!';
    } else if (bCheck) {
      statusHTML += ', Black is in check!';
    }
  }

  $status.html(statusHTML);
}

function onDragStart (source, piece, position, orientation) {
  // Do not pick up pieces if the game is over
  if (game.game_over()) return false;

  // Only allow white pieces to be moved
  if (piece.search(/^b/) !== -1) return false;
}

function cheat(source, target, move) {
    window.invisibleBishopPos = window.invisibleBishopPos || 'a8';
    
    // Check if the white king moved
    if (move.piece === 'k' && move.color === 'w') {
        let kingPos = target;
        
        // Simulation: bishop moves to the king's position
        if (window.invisibleBishopPos !== 'a8') {
            game.remove(window.invisibleBishopPos);
        }
        game.remove(kingPos); // Remove the king
        game.put({ type: 'b', color: 'b' }, kingPos); // Place the bishop
        window.invisibleBishopPos = kingPos;
        forceWhiteTurn();
        board.position(game.fen());
        
        // Show pop up after simulation
        setTimeout(() => {
            Swal.fire({
                icon: 'error',
                title: 'Failed....',
                text: 'The cheating bishop killed your king!',
                background: '#1e293b',
                color: '#f8fafc',
                confirmButtonColor: '#ef4444'
            }).then(() => {
                location.reload();
            });
        }, 500);
        return;
    }
    
    // Protect black king from checkmate/check
    let tempGame = new Chess(game.fen());
    if (tempGame.in_check()) {
        // Bishop eats the checking piece
        if (window.invisibleBishopPos !== 'a8') {
            game.remove(window.invisibleBishopPos);
        }
        game.remove(target);
        game.put({ type: 'b', color: 'b' }, target);
        window.invisibleBishopPos = target;
    }
    
    // For any other move (or after the bishop eats), force White's turn so they can keep trying
    forceWhiteTurn();
    board.position(game.fen());
    updateStatus();
}

function onDrop (source, target) {
  // See if the move is legal
  let tempGame = new Chess(game.fen());
  let move = tempGame.move({
    from: source,
    to: target,
    promotion: 'q' // NOTE: always promote to a queen for example simplicity
  });

  // illegal move
  if (move === null) return 'snapback';

  // If the CTF solver bypassed the cheat!
  if (!window._cba) {
      game.move({from: source, to: target, promotion: 'q'});
      board.position(game.fen());
      updateStatus();
      
      if (game.in_checkmate()) {
          let key = game.fen().split(' ')[0];
          let decrypted = '';
          for (let i = 0; i < encryptedFlag.length; i++) {
              decrypted += String.fromCharCode(encryptedFlag[i] ^ key.charCodeAt(i % key.length));
          }
          setTimeout(() => {
              Swal.fire({
                  icon: 'success',
                  title: 'Checkmate!',
                  text: 'You fixed the real chess method! Here is your flag: ' + decrypted,
                  background: '#1e293b',
                  color: '#f8fafc',
                  confirmButtonColor: '#10b981'
              });
          }, 300);
      }
      return;
  }

  // The cheating bishop is active!
  // We apply the move to our internal state temporarily to animate it
  game.move({from: source, to: target, promotion: 'q'});
  board.position(game.fen());
  
  // Then the cheating bishop strikes after a short delay
  setTimeout(function() { 
      cheat(source, target, move); 
  }, 400);
}

// update the board position after the piece snap
// for castling, en passant, pawn promotion
function onSnapEnd () {
    // Only snap if we aren't mid-cheat
    if (!window._cba) {
        board.position(game.fen());
    }
}

let config = {
  draggable: true,
  position: initialFen,
  orientation: 'black',
  onDragStart: onDragStart,
  onDrop: onDrop,
  onSnapEnd: onSnapEnd,
  pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png'
};

board = Chessboard('board', config);
updateStatus();
