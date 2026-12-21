const getDaily = async (signal) => {
	const response = await fetch('/api/puzzles/daily', {
		signal // Pass AbortController signal to fetch
	})
	const data = await response.json()
	//console.log('daily puzzle data:', data)
	return { // Return puzzle data for structure:
		fen : data.puzzle.fen,
		id: data.puzzle.id,
		moves : data.puzzle.solution.join(" ") ,
		lastMove : data.puzzle.lastMove,
		rating : data.puzzle.rating,
		themes : data.puzzle.themes
	}
}

const getNextPuzzle = async (response) => {
	response = await fetch(`/api/puzzles/next`)
	const data = await response.json()
	return { // Return puzzle data for structure:
		fen : data.puzzle.fen,
		id: data.puzzle.id,
		moves : data.puzzle.solution.join(" ") ,
		lastMove : data.puzzle.lastMove,
		rating : data.puzzle.rating,
		themes : data.puzzle.themes
	}
}

const getBatch = async (signal, difficulty, color, failed, theme, opening, user_id) => {

	//console.log('get batch color:', color)
	//console.log('get batch difficulty:', difficulty)
	//console.log('puzze service get batch failed:', failed)

	const query = new URLSearchParams({
		"difficulty": difficulty,
		"color": color,
		"failed": failed,
		"user_id": user_id,
		"theme": theme,
		"opening": opening
	})

	const response = await fetch(`api/puzzles/batch?${query}`, {
		signal, // Pass AbortController signal to fetch
	})

	const data = await response.json()
	//console.log('batch data:', data)
	return data.map(puzzles => ({
		fen: puzzles.puzzle.fen,
		id: puzzles.puzzle.id,
		moves: puzzles.puzzle.solution.join(' '),
		lastMove: puzzles.puzzle.lastMove,
		rating: puzzles.puzzle.rating,
		themes: puzzles.puzzle.themes
	}))
}

const getPuzzleById = async (id, signal) => {
	let response = await fetch(`/api/puzzles/puzzleID/${id}`, { signal })
	const data = await response.json()
	return { // Return puzzle data for structure:
		fen : data.puzzle.fen,
		id: data.puzzle.id,
		moves : data.puzzle.solution.join(" ") ,
		lastMove : data.puzzle.lastMove,
		rating : data.puzzle.rating,
		themes : data.puzzle.themes
	}
}

export { getNextPuzzle, getDaily, getBatch, getPuzzleById }