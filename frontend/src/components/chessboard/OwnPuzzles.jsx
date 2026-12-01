import { useState } from "react"
import './css/OwnPuzzles.css'
import PuzzleBoard from "./PuzzleBoard.jsx"

const OwnPuzzles = ({ boardRef, showMessage, puzzles }) => {
	const [index, setIndex] = useState(0)

	if (puzzles.length === 0) {
		return <p>No puzzles yet. Generate them from your games on the Your Matches page.</p>
	}

	const puzzle = puzzles[index]
	const ownPuzzleInfoText = `Puzzle ${index + 1} / ${puzzles.length}`

	return (
		<div id="own-puzzleboard">

			<PuzzleBoard
				key={`own-${puzzle.id}`}
				ref={boardRef}
				puzzle={puzzle}
				isOwnPuzzle={true}
				ownPuzzleInfoText={ownPuzzleInfoText}/>

			<button onClick={() => setIndex(index - 1)} disabled={index === 0}>Previous</button>
			<button onClick={() => setIndex(index + 1)} disabled={index === puzzles.length - 1}>Next</button>
		</div>
	)
}

export default OwnPuzzles