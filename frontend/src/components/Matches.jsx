import { useState, useEffect } from "react"
import "./css/Matches.css"
import { Card, Button } from "react-bootstrap"
import { getUserGames, getUserProfile, saveOwnPuzzles, getAnalyzedGames } from "../services/userService.js"
import { generatePuzzles } from "../utils/puzzleGenerator.js"

const MAX_GAMES_PER_SITE = 25

const Matches = ({ showMessage }) => {
	const [profile, setProfile] = useState(null) // Contains username, lichess and chess.com usernames and email if it has been verified
	const [matches, setMatches] = useState(() => JSON.parse(localStorage.getItem("userGames")) ?? [])
	const [filter, setFilter] = useState("all")
	const [generatingPuzzles, setGeneratingPuzzles] = useState(false)


	// Fetch matches from the backend
	useEffect(() => {
		if (matches.length > 0) {
			return // If matches are already in state, no need to fetch again
		}

		const fetchMatches = async () => {
			try {
				const games = await getUserGames(MAX_GAMES_PER_SITE)
				localStorage.setItem("userGames", JSON.stringify(games)) // Store the fetched games in local storage
				setMatches(games)
			} catch (error) {
				console.error("Error fetching matches:", error)
				showMessage(error.message, true)
			}
		}
		fetchMatches()
	}, [matches.length]) // keeps complaining about missing dependency, dont add it because it causes infinite renders


	useEffect(() => {
		const fetchData = async () => {
			try {
				const data = await getUserProfile()
				setProfile(data)
			} catch (error) {
				console.error("Failed to fetch user profile:", error)
				showMessage(error.message, true)
			}
		}
		fetchData()
	}, [showMessage])


	const processMatches = (matches) => {
		if (matches.length === 0 || !profile) return []

		return matches.map((match) => {
			let outcome
			let ownSide
			let opponent

			if (match.source === "lichess") {
				if (profile.lichess.toLowerCase() === match.white.toLowerCase()) {
					ownSide = "white"
					opponent = match.black
				} else {
					ownSide = "black"
					opponent = match.white
				}
			} else { // match played on chess.com
				if (profile.chessCom.toLowerCase() === match.white.toLowerCase()) {
					ownSide = "white"
					opponent = match.black
				} else {
					ownSide = "black"
					opponent = match.white
				}
			}

			if (match.result === "draw") {
				outcome = "draw"
			} else if (match.result !== ownSide) {
				outcome = "loss"
			} else {
				outcome = "win"
			}

			// Figure out if match was played today, yesterday, or some other day
			let played = new Date(match.playedAt)
			const today = new Date()
			const playedToday = played.toDateString() === today.toDateString()
			const playedYesterday = played.toDateString() === new Date(today.setDate(today.getDate() - 1)).toDateString()
			played = played.toLocaleDateString("fi-FI") // the date of the game

			return {...match, outcome, opponent, ownSide, playedToday, playedYesterday, played}
		})
	}


	const filterMatches = matches => {
		switch (filter) {
			case "all":
				return matches
			case "rapid":
				return matches.filter(match => match.timeClass === "rapid")
			case "blitz":
				return matches.filter(match => match.timeClass === "blitz")
			case "bullet":
				return matches.filter(match => match.timeClass === "bullet")
			case "lichess":
				return matches.filter(match => match.source === "lichess")
			case "chesscom":
				return matches.filter(match => match.source === "chesscom")
			default:
				return matches
		}
	}


	const handleGeneratePuzzles = async () => {
		if (filteredMatches.length === 0) {
			showMessage("No matches available to generate puzzles from.", true)
			return
		}

		setGeneratingPuzzles(true)
		try {

			const analyzedGames = await getAnalyzedGames()
			const analyzedGamesSet = new Set(analyzedGames.map(game => game.gameId))
			const newMatches = filteredMatches.filter(match => !analyzedGamesSet.has(`${match.id}`))

			if (newMatches.length === 0) {
				showMessage("All of these games have already been analyzed.")
				return
			}

			const puzzles = await generatePuzzles(newMatches)
			console.log("Puzzles", puzzles)

			// create a mapping gameId -> how many puzzles from that game
			const mapping = {}
			for (const puzzle of puzzles) {
				if (!Object.hasOwn(mapping, puzzle.gameId)) {
					mapping[puzzle.gameId] = 0
				}
				mapping[puzzle.gameId] += 1
			}

			// add how many puzzles were generated from each match
			const modifiedMatches = matches.map(match => {
				if (Object.hasOwn(mapping, match.id)) {
					return {...match, puzzleCount: mapping[match.id]}
				}
				return match
			})

			localStorage.setItem("userGames", JSON.stringify(modifiedMatches))
			setMatches(modifiedMatches)

			showMessage(`Generated ${puzzles.length} puzzles from ${newMatches.length} games. You can find these on the puzzles page.`)

			// also save the analyzed games so we don't analyze them again
			await saveOwnPuzzles(
				puzzles,
				newMatches.map(match => ({ source: match.source, gameId: match.id })),
			)
		} catch (error) {
			showMessage(error.message, true)
		} finally {
			setGeneratingPuzzles(false)
		}
	}

	const processedMatches = processMatches(matches)
	const filteredMatches = filterMatches(processedMatches)

	return (
		<div className="your-matches">
			<div id="matches-header">
				<h2>Your Recent Matches</h2>
				<p>{filteredMatches.length} games</p>
				{profile && !profile.lichess && !profile.chessCom && <p>To fetch matches, please add your Lichess or Chess.com username in your profile.</p>}
			</div>

			<div id="matches-section">
				<div id="filter-options">
					<button className="matches-btn" onClick={() => setFilter("all")}>All</button>
					<button className="matches-btn" onClick={() => setFilter("rapid")}>Rapid</button>
					<button className="matches-btn" onClick={() => setFilter("blitz")}>Blitz</button>
					<button className="matches-btn" onClick={() => setFilter("bullet")}>Bullet</button>
					<button className="matches-btn" onClick={() => setFilter("lichess")}>Lichess</button>
					<button className="matches-btn" onClick={() => setFilter("chesscom")}>Chess.com</button>
				</div>

				{filteredMatches.length !== 0 &&
					<div id="generate-puzzles-section">
						{generatingPuzzles ? <div>Generating puzzles...</div> : <Button id="generate-puzzles-btn" onClick={handleGeneratePuzzles}>Generate puzzles from {filter}</Button>}
					</div>}

				{renderMatches(filteredMatches)}
			</div>
		</div>
	)
}


const renderMatch = match => {
	const getGameOutcomeElement = outcome => {
		switch (outcome) {
			case "win":
				return <div className="game-result-badge badge bg-success text-white">W</div>
			case "loss":
				return <div className="game-result-badge badge bg-danger text-white">L</div>
			default:
				return <div className="game-result-badge badge bg-secondary text-white">D</div>
		}
	}

	return (
		<Card key={match.id} className="match-card">
			{getGameOutcomeElement(match.outcome)}
			<div className="match-info">
				<div>
					<div>
						<span>As {match.ownSide} | </span>
						<span>{match.timeClass} </span>
						<span>vs. {match.opponent}</span>
					</div>
					<span>{match.source}</span>
					<span> {match.played}</span>
					{match.puzzleCount !== undefined && <span> | {match.puzzleCount} puzzles</span>}
				</div>
				<a href={match.url} target="_blank" rel="noopener noreferrer">link</a>
			</div>
		</Card>
	)
}


const renderMatches = matches => {
	let todayCount = 0
	let yesterdayCount = 0
	let otherCount = 0

	for (const match of matches) {
		if (match.playedToday) todayCount += 1
		if (match.playedYesterday) yesterdayCount += 1
		if (!match.playedToday && !match.playedYesterday) otherCount += 1
	}

	return (
		<div id="matches-container">
			{todayCount > 0 && (
				<div className="matches-group">
					<h4 className="card-date-title">Today</h4>
					{matches.filter(match => match.playedToday).map(match => (
						renderMatch(match)
					))}
				</div>
			)}

			{yesterdayCount > 0 && (
				<div className="matches-group">
					<h4 className="card-date-title">Yesterday</h4>
					{matches.filter(match => match.playedYesterday).map(match => (
						renderMatch(match)
					))}
				</div>
			)}

			{otherCount > 0 && (
				<div className="matches-group">
					<h4 className="card-date-title">Earlier</h4>
					{matches.filter(match => !match.playedToday && !match.playedYesterday).map(match => (
						renderMatch(match)
					))}
				</div>
			)}
		</div>
	)
}

export default Matches