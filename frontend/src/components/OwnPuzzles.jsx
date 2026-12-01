import { useState } from "react"
import PuzzleBoard from "./chessboard/PuzzleBoard.jsx"

const OwnPuzzles = ({ boardRef, showMessage, puzzles }) => {
	const [index, setIndex] = useState(0)

	if (puzzles.length === 0) {
		return <p>No puzzles yet. Generate them from your games on the Your Matches page.</p>
	}

	const puzzle = puzzles[index]

	return (
		<div>
			<p>{puzzles.length} own puzzles</p>

			<PuzzleBoard
				ref={boardRef}
				puzzle={puzzle}
			/>

			<button onClick={() => setIndex(index - 1)} disabled={index === 0}>Previous</button>
			<button onClick={() => setIndex(index + 1)} disabled={index === puzzles.length - 1}>Next</button>
		</div>
	)
}

export default OwnPuzzles