import { useState, useEffect, useRef, useImperativeHandle, forwardRef, useId } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import './css/PuzzleBoard.css'
import { PromotionChooser } from './PromotionChooser.jsx'
import { getSquareStyles } from './SquareStyles.jsx'
import { setFailedPuzzle, removeFailedPuzzle} from "../../services/failedPuzzleService.js"
import { setPuzzleAttempt } from "../../services/puzzleAttemptService.js"
import { markOwnPuzzleSolved } from "../../services/userService.js"
import StatusRow from './StatusRow.jsx'

// PuzzleBoard component that renders chessboard for given puzzle
const PuzzleBoard = forwardRef(function PuzzleBoard({
	puzzle,
	preview = false,
	onEnded,
	streak,
	playerRating,
	onCleared,
	onPuzzleResultChange,
	isOwnPuzzle = false,
	ownPuzzleInfoText}, ref) {

	const boardId = useId()
	const savedState = puzzle.savedState
	const retryUsed = useRef(savedState?.retryUsed ?? false)
	const solutionUsed = useRef(savedState?.solutionUsed ?? false)
	const attemptRecorded = useRef(savedState?.attemptRecorded ?? (savedState?.puzzleStatus === 'solved' || savedState?.attemptFailed || false))
	const [game, setGame] = useState(() => new Chess(savedState?.fen ?? puzzle.fen))
	const [puzzleMoveIndex, setPuzzleMoveIndex] = useState(savedState?.puzzleMoveIndex ?? 0)
	const [puzzleStatus, setPuzzleStatus] = useState(savedState?.puzzleStatus ?? 'playing')
	const [attemptFailed, setAttemptFailed] = useState(savedState?.attemptFailed ?? false) // Track if the user has failed the puzzle attempt
	const [selectedSquare, setSelectedSquare] = useState(null)
	const [pendingPromotion, setPendingPromotion] = useState(null)
	const [lastMove, setLastMove] = useState(savedState?.lastMove ?? puzzle.lastMove)
	const [hintSquare, setHintSquare] = useState(null)
	const [hoveredSquare, setHoveredSquare] = useState(null)
	const [isDragging, setIsDragging] = useState(false)
	const [moveFeedback, setMoveFeedback] = useState(null)
	const [feedbackMark, setFeedbackMark] = useState(null)
	const [ratingChange, setRatingChange] = useState(savedState?.ratingChange ?? null)
	const [positions, setPositions] = useState(savedState?.positions ?? [
		{
			fen: puzzle.fen,
			lastMove: puzzle.lastMove
		}
	])
	const failedPuzzle = useRef(savedState?.failedPuzzle ?? false) // Track if puzzle has been marked as failed for this attempt
	const puzzleMoves = puzzle.moves.split(' ') ?? []
	const playerColor = puzzle.fen.split(' ')[1] ?? 'w'


	// Use effect to handle computer moves based on puzzle solution
	useEffect(() => {
		if (preview || game.turn() === playerColor || puzzleStatus !== 'playing') {
			return
		}
		const nextMove = puzzleMoves[puzzleMoveIndex]
		if(!nextMove) {
			return
		}
		setTimeout(() => {
			computerMove(nextMove, 'Computer move failed')
		}, 700) // Delay computer move

	}, [game, puzzleMoveIndex, playerColor])

	useEffect(() => {
		if (isOwnPuzzle) {
			if (puzzleStatus === 'solved' && !preview && !solutionUsed.current && !attemptFailed && !attemptRecorded.current) {
				console.log("PUZZLE MARKED AS SOLVED!!!")
				attemptRecorded.current = true
				markOwnPuzzleSolved(puzzle.id).catch(error => console.error(error))
			}
			return
		}

		if (puzzleStatus === 'solved' && !preview) {
			onCleared?.(puzzle) // Unlocks the comments once the puzzle has been cleared
		}

		if (puzzleStatus === 'solved' && !preview && !solutionUsed.current && !attemptFailed && !attemptRecorded.current) {
			attemptRecorded.current = true
			setPuzzleAttempt(puzzle.id, puzzle.rating, true, retryUsed.current).then((result) => {
				console.log(result.message)
				setRatingChange(result.ratingChange)
				onEnded?.()
			}).catch((error) => {
				console.error(error)
			})
		}
	}, [puzzleStatus])

	useEffect(() => {
		onPuzzleResultChange?.({ solved: puzzleStatus === 'solved', failed: attemptFailed })
	}, [onPuzzleResultChange, puzzleStatus, attemptFailed])

	// Move back in puzzle
	const moveBack = () => {
		if (puzzleMoveIndex <= 0) {
			return
		}
		const { fen, lastMove } = positions[puzzleMoveIndex - 1]
		const gameCopy = new Chess(fen)
		setLastMove(lastMove)
		setGame(gameCopy)
		setPuzzleMoveIndex(puzzleMoveIndex - 1)
		setSelectedSquare(null)
		setMoveFeedback(null)
		setFeedbackMark(null)
		if (puzzleStatus !== 'solved') {
			setPuzzleStatus('viewing')
		}
	}

	// Move forward in puzzle
	const moveForward = () => {
		if (puzzleMoveIndex >= positions.length - 1) {
			return
		}
		const { fen, lastMove } = positions[puzzleMoveIndex + 1]
		const gameCopy = new Chess(fen)
		setLastMove(lastMove)
		setGame(gameCopy)
		setPuzzleMoveIndex(puzzleMoveIndex + 1)
		setSelectedSquare(null)
		setMoveFeedback(null)
		if (puzzleMoveIndex + 1 === positions.length - 1 && puzzleStatus !== 'solved') {
			setPuzzleStatus('playing')
		}
	}

	// Give hint for next move
	const giveHint = () => {
		if (puzzleStatus === 'solved') {
			return
		}
		solutionUsed.current = true
		const nextMove = puzzleMoves[puzzleMoveIndex]
		if(!nextMove) {
			return
		}
		const sourceSquare = nextMove.slice(0, 2)
		setHintSquare(sourceSquare)
		setMoveFeedback(null)
	}

	// Give solution for next move
	const giveSolution = () => {
		if (puzzleStatus === 'solved' || puzzleStatus === 'viewing') {
			return
		}
		solutionUsed.current = true
		const nextMove = puzzleMoves[puzzleMoveIndex]
		if(!nextMove) {
			return
		}
		computerMove(nextMove, 'solution move failed')
		setAttemptFailed(true)
		setPuzzleStatus('playing')

		// don't record own puzzles into failed puzzles
		if(!failedPuzzle.current && !isOwnPuzzle) {
			attemptRecorded.current = true
			setFailedPuzzle(puzzle.id, puzzle.rating, retryUsed.current).then((result) => {
				console.log(result.message)
				setRatingChange(result.ratingChange)
				onEnded?.()
			}).catch((error) => {
				console.error(error)
			})
			failedPuzzle.current = true
		}
		if (puzzleMoveIndex + 1 >= puzzleMoves.length) {
			setPuzzleStatus('solved')
		}
		setHintSquare(null)
		setMoveFeedback(null)
	}

	// Expose methods to parent component: ChessReels
	useImperativeHandle(ref, () => ({
		moveBack,
		moveForward,
		giveHint,
		giveSolution,
		handleRetry,
		getPuzzleState: () => ({
			fen: game.fen(),
			lastMove,
			puzzleMoveIndex,
			puzzleStatus,
			attemptFailed,
			positions,
			solutionUsed: solutionUsed.current,
			attemptRecorded: attemptRecorded.current,
			failedPuzzle: failedPuzzle.current,
			retryUsed: retryUsed.current,
			ratingChange: ratingChange,
		}),
	}))

	// Completes pawn promotion and make move
	const completePromotion = (promotionPiece) => {
		if (!pendingPromotion) return
		if(!makeMove(pendingPromotion.from, pendingPromotion.to, promotionPiece)) {
			setPendingPromotion(null)
		}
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
		setIsDragging(false)
		setHoveredSquare(null)

		if (preview || !sourceSquare || !targetSquare || pendingPromotion || puzzleStatus !== 'playing') {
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
		if (preview || game.isGameOver() || pendingPromotion || puzzleStatus !== 'playing') {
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
			setIsDragging(true)
			setHoveredSquare(null)
			setSelectedSquare(square)
		}
	}

	// Handles mouse over square events
	const onMouseOverSquare = ({ square }) => {
		if (!isDragging || !selectedSquare) {
			return
		}
		setHoveredSquare(isLegalMove(selectedSquare, square) ? square : null)
	}

	// Handles piece drag end events
	const onPieceDragEnd = () => {
		setIsDragging(false)
		setHoveredSquare(null)
	}

	// Attempts to make a move and returns whether it was successful.
	const makeMove = (sourceSquare, targetSquare, promotionPiece) => {
		const move = sourceSquare + targetSquare + (promotionPiece ?? '')
		const gameCopy = new Chess(game.fen()) // Make copy of the current game

		try {
			gameCopy.move({
				from: sourceSquare,
				to: targetSquare,
				promotion: promotionPiece, // Your chosen promotion piece ('q', 'r', 'b', 'n')
			})
			// Check if move matches puzzle solution
			if (move !== puzzleMoves[puzzleMoveIndex]) {
				setAttemptFailed(true)
				setPuzzleStatus('viewing')
				setMoveFeedback('wrong')
				setFeedbackMark({
					square: targetSquare,
					type: 'wrong'
				})
				setGame(gameCopy)
				setSelectedSquare(null)
				setTimeout(() => {
					gameCopy.undo()
					setGame(gameCopy)
					setSelectedSquare(null)
					setHintSquare(null)
					setMoveFeedback(null)
					setFeedbackMark(null)
					setPuzzleStatus('playing')
				}, 1000)

				if(!failedPuzzle.current && !isOwnPuzzle) {
					attemptRecorded.current = true
					setFailedPuzzle(puzzle.id, puzzle.rating, retryUsed.current).then((result) => {
						console.log(result.message)
						setRatingChange(result.ratingChange)
						onEnded?.()
					}).catch((error) => {
						console.error(error)
					})
					failedPuzzle.current = true
				}
				return false
			}

			setMoveFeedback('right')

			setFeedbackMark({
				square: gameCopy.isCheckmate() ? gameCopy.findPiece({ type: 'k', color: gameCopy.turn() })[0] : targetSquare,
				type: gameCopy.isCheckmate() ? 'checkmate' : 'right',
			})
			if (!gameCopy.isCheckmate()) {
				setTimeout(() => {
					setFeedbackMark(null)
					setMoveFeedback(null)
				},700)
			}
			setPendingPromotion(null)
			setGame(gameCopy)
			setSelectedSquare(null)
			setHintSquare(null)
			setLastMove(move)
			// Update puzzle move index and check if puzzle is solved
			const nextIndex = puzzleMoveIndex + 1
			setPuzzleMoveIndex(nextIndex)
			if (nextIndex >= puzzleMoves.length) {
				setPuzzleStatus('solved')
				if(!failedPuzzle.current && !isOwnPuzzle) {
					removeFailedPuzzle(puzzle.id).then((result) => {
						console.log(result.message)
					}).catch((error) => {
						console.error(error)
					})
				}
			}

			setPositions([
				...positions,
				{
					fen: gameCopy.fen(),
					lastMove: move,
				}
			])

			return true
		} catch  {
			return false
		}
	}

	// Handles computer move based on puzzle solution
	const computerMove = (nextMove, errorText) => {
		const gameCopy = new Chess(game.fen())
		try {
			gameCopy.move({
				from: nextMove.slice(0, 2),
				to: nextMove.slice(2, 4),
				promotion: nextMove.slice(4) || undefined,
			})
			setGame(gameCopy)
			setPuzzleMoveIndex(puzzleMoveIndex + 1)
			setLastMove(nextMove)
			setPositions([
				...positions,
				{
					fen: gameCopy.fen(),
					lastMove: nextMove
				}
			])
		} catch (error){
			console.error(errorText, error)
		}
	}

	// Determines if a piece can be dragged from the given square
	const canDragPiece = ({ square }) => {
		const piece = game.get(square)
		if (preview || game.isGameOver() || pendingPromotion || puzzleStatus !== 'playing') {
			return false
		}
		return piece && piece.color === game.turn()
	}


	// Get position for feedback mark
	const getMarkPosition = (square) => {
		if(playerColor === 'b') {
			return {
				left: `${(7 - (square.charCodeAt(0) - 'a'.charCodeAt(0))) * 12.5}%`,
				top: `${((Number(square[1]) - 1) * 12.5)}%`,
			}
		}

		return {
			left: `${(square.charCodeAt(0) - 'a'.charCodeAt(0)) * 12.5}%`,
			top: `${((8 - Number(square[1])) * 12.5)}%`,
		}
	}

	const handleRetry = () => {
		console.log('Retrying puzzle:', puzzle.id)
		setPuzzleStatus('playing')
		setAttemptFailed(false)
		setPuzzleMoveIndex(0)
		setLastMove(null)
		setPositions([])
		setFeedbackMark(null)
		setMoveFeedback(null)
		setSelectedSquare(null)
		setHoveredSquare(null)
		setPendingPromotion(null)
		setHintSquare(null)
		setRatingChange(null)
		failedPuzzle.current = false
		attemptRecorded.current = false
		solutionUsed.current = false
		retryUsed.current = true
		const gameCopy = new Chess(puzzle.fen)
		setGame(gameCopy)
		setLastMove(puzzle.lastMove)

	}


	return (
	// Render the chessboard with handlers.
		<div className="chessboard-container">
			<StatusRow
				puzzle={puzzle}
				game={game}
				playerColor={playerColor}
				puzzleStatus={puzzleStatus}
				moveFeedback={moveFeedback}
				attemptFailed={attemptFailed}
				handleRetry={!preview && !onPuzzleResultChange ? handleRetry : undefined}
				streak={streak}
				playerRating={playerRating}
				ratingChange={ratingChange}
				retryUsed={retryUsed.current}
				isOwnPuzzle={isOwnPuzzle}
				ownPuzzleInfoText={ownPuzzleInfoText}
			/>

			<div className= "board-wrapper">
				<Chessboard
					options={{
						id: boardId,
						position: game.fen(), // FEN representing current game state
						alphaNotationStyle: { fontSize: 'clamp(0.65rem, 3vw, 1.2rem)' }, // Font size for square notation
						boardOrientation: playerColor === 'w' ? 'white' : 'black', // Board orientation based on player's color
						boardStyle: { borderRadius: '10px'}, // Board style with rounded corners
						onPieceDrag, // Handle piece drag events
						onPieceDragEnd, // Handle piece drag end events
						onMouseOverSquare, // Handle mouse over square events
						onPieceDrop,  // Handle piece drop events
						onSquareClick, // Handle square click events
						canDragPiece,  // Determine if piece can be dragged
						dragActivationDistance : 8,
						dropSquareStyle: {boxShadow: 'none'}, // Remove default style
						numericNotationStyle: { fontSize: 'clamp(0.65rem, 3vw, 1.2rem)' }, // Font size for numeric notation
						squareStyles: getSquareStyles(game, selectedSquare, lastMove, hintSquare, hoveredSquare), // Apply styles to squares
					}}
				/>

				{feedbackMark && (
					<div className="feedback-mark-container" style={getMarkPosition(feedbackMark.square)}>
						<div className={`feedback-mark-${feedbackMark.type}`}>
							{feedbackMark.type === 'right' ? '✓' : feedbackMark.type === 'wrong' ? '✗' : '#'}
						</div>
					</div>
				)}

				<PromotionChooser
					pendingPromotion={pendingPromotion}
					onSelect={completePromotion}
					playerColor={playerColor}
				/>
			</div>
		</div>
	)
})

export default PuzzleBoard