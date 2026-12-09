import './css/StatusRow.css'

// Component display status, current turn, move feedback
function StatusRow({ puzzle,
	game,
	playerColor,
	puzzleStatus,
	moveFeedback,
	attemptFailed,
	handleRetry,
	streak,
	playerRating,
	ratingChange,
	retryUsed,
	isOwnPuzzle = false,
	ownPuzzleInfoText }) {

	const isSolved = puzzleStatus === 'solved'

	let resultStatus = 'neutral'
	let resultText = game.turn() === playerColor ? 'Your turn' : 'Opponent turn'
	if (puzzleStatus === 'viewing') {
		resultText = 'Reviewing moves'
	}

	if (!isSolved && moveFeedback === 'right') {
		resultStatus = 'solved'
		resultText = 'Correct'
	} else if (!isSolved && moveFeedback === 'wrong') {
		resultStatus = 'failed'
		resultText = 'Wrong'
	} else if (attemptFailed) {
		resultStatus = 'failed'
		resultText = 'Failed'
	} else if (isSolved) {
		resultStatus = 'solved'
		resultText = '✓ Solved'
	} else if (puzzle.previouslyFailed) {
		resultStatus = 'previously-failed'
		resultText = 'Failed before'
	}

	let ratingChangeText = ''
	if (ratingChange > 0) {
		ratingChangeText += ` (+${ratingChange})`
	} else if (ratingChange < 0) {
		ratingChangeText += ` (${ratingChange})`
	} else {
		ratingChangeText = null
	}


	return (
		<div className="puzzle-status-row">
			<div className= "puzzle-status-row-left">
				{!isOwnPuzzle && <span className='puzzle-status-rating'>🧩: {puzzle.rating}</span>}

				{isOwnPuzzle && <span>{ownPuzzleInfoText}</span>}

				{!isOwnPuzzle && (
					!retryUsed ? (
						<span className={`puzzle-status-player-rating${ratingChange < 0 ? '-decrease' : ratingChange > 0 ? '-increase' : ''}`}>
							👤: {playerRating} {ratingChangeText}
						</span>
					) : <span className='puzzle-status-retry'>Retry · Unrated</span>
				)}

				{streak > 2 && (
					<span className={`puzzle-status-streak${streak > 13 ? '-ultrahigh' : streak > 8 ? '-high' : streak > 5 ? '-medium': '-low'}`}>{streak}🔥</span>
				)}
			</div>
			
			{handleRetry && !isSolved && attemptFailed && (
				<button id="puzzle-retry-button" className='puzzle-retry-button' onClick={handleRetry} aria-label="Retry">↻ Retry</button>
			)}
			{handleRetry && isSolved && (
				<button id={attemptFailed ? "puzzle-retry-button" : "puzzle-retry-button-solved"} className='puzzle-retry-button' onClick={handleRetry} aria-label="Again">↻ Again</button>
			)}
			<span className={`puzzle-status-${resultStatus}`}>{resultText}</span>
		</div>
	)
}
export default StatusRow
