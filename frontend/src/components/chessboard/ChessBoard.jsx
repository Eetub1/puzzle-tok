import { useState, useImperativeHandle, forwardRef } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import './css/ChessBoard.css'
import EvalBar from './EvalBar.jsx'
import { useStockfish } from '../../hooks/useStockfish.js'
import { PromotionChooser } from './PromotionChooser.jsx'
import { getSquareStyles } from './SquareStyles.jsx'

// ChessBoard component, renders the chessboard and handles game logic
const ChessBoard = forwardRef(function ChessBoard({ showEvalBar = false, boardOrientation = 'white' }, ref) {
	const [game, setGame] = useState(() => new Chess())

	// Get live engine evaluation from Stockfish hook
	const { evalScore, mateIn } = useStockfish(game.fen(), showEvalBar)

	const [selectedSquare, setSelectedSquare] = useState(null)
	const [lastMove, setLastMove] = useState(null)
	const [pendingPromotion, setPendingPromotion] = useState(null)
	const [positions, setPositions] = useState([{
		fen: new Chess().fen(),
		lastMove: null
	}])
	const [moveIndex, setmoveIndex] = useState(0)

	// Moves back in move history
	const moveBack = () => {
		if (moveIndex === 0) return
		const newIndex = moveIndex - 1
		setmoveIndex(newIndex)
		setGame(new Chess(positions[newIndex].fen))
		setLastMove(positions[newIndex].lastMove)
	}

	// Moves forward in move history
	const moveForward = () => {
		if (moveIndex >= positions.length - 1) return
		const newIndex = moveIndex + 1
		setmoveIndex(newIndex)
		setGame(new Chess(positions[newIndex].fen))
		setLastMove(positions[newIndex].lastMove)
	}

	// Expose methods to parent component: ChessReels
	useImperativeHandle(ref, () => ({
		moveBack,
		moveForward,
	}))

	// Completes pawn promotion and make move
	const completePromotion = promotionPiece => {
		if (!pendingPromotion) return
		makeMove(pendingPromotion.from, pendingPromotion.to, promotionPiece)
	}

	// Determines if the move is pawn promotion
	const isPromotionMove = (sourceSquare, targetSquare) => {
		const piece = game.get(sourceSquare)
		if (!piece || piece.type !== 'p') {
			return false // Not pawn or piece doesn't exist
		}
		const targetRank = targetSquare[1] // 1 is first target square.
		// Is pawn moving last rank for its color
		return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1')
	}

	// Is move legal
	const isLegalMove = (sourceSquare, targetSquare) => {
		const legalMoves = game.moves({ square: sourceSquare, verbose: true })
		return legalMoves.some(({ to }) => to === targetSquare)
	}

	// Handles piece drop events
	const onPieceDrop = ({ sourceSquare, targetSquare }) => {
		// If the piece was not dropped on square, the move is not accepted.
		if (!sourceSquare || !targetSquare || pendingPromotion) {
			return false
		}
		// Check if move is promotion move and if it is legal
		if (isPromotionMove(sourceSquare, targetSquare) && isLegalMove(sourceSquare, targetSquare)) {
			setPendingPromotion({ from: sourceSquare, to: targetSquare, color: game.turn() })
			return true
		}
		return makeMove(sourceSquare, targetSquare) // Try to make the move and return the result.
	}

	// Handles square click events
	const onSquareClick = ({ square }) => {
		if(game.isGameOver() || pendingPromotion) {
			return
		}
		// No square is selected yet -> select this one
		if (!selectedSquare) {
			const piece = game.get(square)

			// Select only pieces with the current turn's color
			if (piece && piece.color === game.turn()) {
				setSelectedSquare(square)
			}

			return
		}

		// Clicked the same square -> remove selection
		if (selectedSquare === square) {
			setSelectedSquare(null)
			return
		}

		// Check if move is a promotion move and if it is legal
		if (isPromotionMove(selectedSquare, square) && isLegalMove(selectedSquare, square)) {
			setPendingPromotion({ from: selectedSquare, to: square, color: game.turn() })
			return
		}

		// Try to make a move
		const moveSuccessful = makeMove(selectedSquare, square)

		// If the move was not successful, check if another piece of the same color was selected
		if (!moveSuccessful) {
			const piece = game.get(square)

			if (piece && piece.color === game.turn()) {
				setSelectedSquare(square)
			} else {
				setSelectedSquare(null)
			}
		}
	}

	// Handles piece drag events
	const onPieceDrag = ({ square }) => {
		const piece = game.get(square)
		if (piece && piece.color === game.turn()) {
			setSelectedSquare(square)
		}
	}

	// Attempts to make a move and returns whether it was successful.
	const makeMove = (sourceSquare, targetSquare, promotionPiece) => {
		const move = sourceSquare + targetSquare + (promotionPiece ?? "")
		const gameCopy = new Chess(game.fen()) // Make copy of the current game

		try {
			gameCopy.move({
				from: sourceSquare,
				to: targetSquare,
				promotion: promotionPiece, // Your chosen promotion piece ('q', 'r', 'b', 'n')
			})
			setPendingPromotion(null)

			// Stockfish automatically evaluates the new FEN via the useStockfish hook!
			setGame(gameCopy)
			setLastMove(move)
			setSelectedSquare(null)
			setPositions([ // If new move is made remove all future positions and add new one
				...positions.slice(0, moveIndex + 1),
				{
					fen: gameCopy.fen(),
					lastMove: move,
				},
			])
			setmoveIndex(moveIndex + 1)
			return true

		} catch {
			return false
		}
	}

	// Determines if a piece can be dragged from the given square
	const canDragPiece = ({ square }) => {
		const piece = game.get(square)
		if(game.isGameOver() || pendingPromotion) {
			return false
		}
		return piece && piece.color === game.turn()
	}

	return (
	//Render the chessboard with handlers.
		<div className="chessboard-with-eval" style={{ display: 'flex', alignItems: 'stretch' }}>
			{showEvalBar && (
				<EvalBar
					evalScore={evalScore}
					mateIn={mateIn}
					orientation={boardOrientation}
				/>
			)}
			<div className="chessboard-container">
				<Chessboard
					options={{
						position: game.fen(), // FEN representing current game state
						boardOrientation, // Board orientation ('white' or 'black')
						alphaNotationStyle: { fontSize: 'clamp(0.65rem, 3vw, 1.2rem)' }, // Font size for square notation
						boardStyle: { borderRadius: '10px'}, // Board style with rounded corners
						onPieceDrag, // Handle piece drag events
						onPieceDrop,  // Handle piece drop events
						onSquareClick, // Handle square click events
						canDragPiece,  // Determine if piece can be dragged
						numericNotationStyle: { fontSize: 'clamp(0.65rem, 3vw, 1.2rem)' }, // Font size for numeric notation
						squareStyles: getSquareStyles(game, selectedSquare, lastMove), // Apply styles to squares
					}}
				/>
				<PromotionChooser
					pendingPromotion={pendingPromotion}
					onSelect={completePromotion}
				/>
			</div>
		</div>
	)
})
export default ChessBoard