import { useState } from "react"
import './css/OwnPuzzles.css'
import PuzzleBoard from "./PuzzleBoard.jsx"


// Fisher-Yates shuffle algorithm
const shuffle = array => {
	const result = [...array]

	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		const temp = result[i]
		result[i] = result[j]
		result[j] = temp
	}

	return result
}


const OwnPuzzles = ({ boardRef, ownPuzzles, viewState }) => {
	const [index, setIndex] = useState(0)
	const [puzzles] = useState(viewState === "all" ? shuffle(ownPuzzles) : ownPuzzles) // show all puzzles in random order

	if (puzzles.length === 0) {
		return <p>No puzzles yet. Generate them from your games on the Your Matches page.</p>
	}

	const puzzle = puzzles[index]
	console.log(puzzle)

	let ownPuzzleInfoText
	if (viewState === "unfinished") {
		ownPuzzleInfoText = `Unfinished puzzles ${index + 1} / ${puzzles.length} | You played ${puzzle.playedMove} in this position | ${puzzle.source}`
	} else {
		ownPuzzleInfoText = `All puzzles ${index + 1} / ${puzzles.length} | You played ${puzzle.playedMove} in this position | ${puzzle.source}`
	}

	return (
		<div id="own-puzzleboard">

			<PuzzleBoard
				key={`own-${puzzle.id}`}
				ref={boardRef}
				puzzle={puzzle}
				isOwnPuzzle={true}
				ownPuzzleInfoText={ownPuzzleInfoText}/>

			<div id="own-puzzleboard-buttons">
				<button onClick={() => setIndex(index - 1)} disabled={index === 0}>Prev</button>
				<button onClick={() => setIndex(index + 1)} disabled={index === puzzles.length - 1}>Next</button>
			</div>
		</div>
	)
}

export default OwnPuzzles