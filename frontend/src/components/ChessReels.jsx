import { useEffect, useRef, useState } from "react"
import Dropdown from "react-bootstrap/Dropdown"
import PuzzleBoard from "./chessboard/PuzzleBoard.jsx"
import ChessBoard from "./chessboard/ChessBoard.jsx"
import Profile from "./Profile.jsx"
import Preferences from "./Preferences.jsx"
import Comments from "./Comments.jsx"
import OwnPuzzles from "./chessboard/OwnPuzzles.jsx"
import "./css/ChessReels.css"
import FriendBar from "./FriendBar.jsx"
import { usePuzzleReels } from "../hooks/usePuzzleReels.js"
import { usePuzzleQueue } from "../hooks/usePuzzleQueue.js"
import { getStreak, getOwnPuzzles } from "../services/userService.js"
import { usePreference } from "../hooks/usePreference.js"
import { getUserProfile } from "../services/userService.js"
// import EvalBar from './chessboard/EvalBar.jsx'
import Matches from "./Matches.jsx"

const ChessReels = ({ handleLogout, showMessage, user_id, username }) => {
	const [menuOpen, setMenuOpen] = useState("DailyPuzzle")
	const {difficulty, color, failed, theme, opening, setDifficulty, setColor, setFailed, setTheme, setOpening} = usePreference(user_id)
	const puzzleQueue = usePuzzleQueue({menuOpen, difficulty, color, failed, theme, opening, user_id})
	const {currentPuzzle, previousPuzzle, nextPuzzle, saveDailyPuzzleState, savePuzzleState} = puzzleQueue
	const [showBottomBar, setShowBottomBar] = useState(true)
	const [{ solved: puzzleSolved, failed: puzzleFailed }, setPuzzleResult] = useState({ solved: false, failed: false })
	const [showScrollControls, setShowScrollControls] = useState(false)
	const [showMoveControls, setShowMoveControls] = useState(true)
	const [playerRating, setPlayerRating] = useState(null)
	const [showFriendBar, setshowFriendBar] = useState(false)
	const [ownPuzzlesView, setOwnPuzzlesView] = useState(null)
	const [ownPuzzles, setOwnPuzzles] = useState(null)

	const handleFriendPress = () => {
		setshowFriendBar(!showFriendBar)
		//console.log('show friend:', showFriendBar)
	}

	const [pressedPref, setPressedPref] = useState(false)

	const boardRef = useRef(null)

	// Functions to handle navigate between puzzle and saving puzzle state
	function handleNextPuzzle() {
		puzzleQueue.handleNextPuzzle(boardRef.current?.getPuzzleState())
	}

	function handlePreviousPuzzle() {
		puzzleQueue.handlePreviousPuzzle(boardRef.current?.getPuzzleState())
	}

	const [streak, setStreak] = useState(0)

	useEffect(() => {
		getStreak().then(setStreak).catch(console.error)
		getUserProfile().then(profile => setPlayerRating(profile.puzzleStats.playerRating)).catch(console.error)
		// TODO: Create dedicated API endpoint to fetch only player rating
	}, [])

	async function handleEnded() {
		try {
			const [newStreak, profile] = await Promise.all([
				getStreak(),
				getUserProfile(), // TODO: Create dedicated API endpoint to fetch only player rating
			])

			setStreak(newStreak)
			setPlayerRating(profile.puzzleStats.playerRating)
		} catch (error) {
			console.error(error)
		}
	}

	const [clearedFen, setClearedFen] = useState(null)
	const [commentsFen, setCommentsFen] = useState(null)
	const puzzleCleared = clearedFen !== null && clearedFen === currentPuzzle?.fen
	const commentsOpen = puzzleCleared && commentsFen === currentPuzzle?.fen

	const {
		isPuzzlesMenu,
		slideIndex,
		transition,
		goNext,
		goPrev,
		handleTrackTransitionEnd,
		handleWheel,
	} = usePuzzleReels({ menuOpen, handleNextPuzzle, handlePreviousPuzzle })

	const handleMenuClick = (clickedOption) => {
		if (menuOpen === "DailyPuzzle" && clickedOption !== menuOpen) { // Save puzzle state when leaving Daily Puzzle menu
			saveDailyPuzzleState(boardRef.current?.getPuzzleState())
		}
		if (menuOpen === "Puzzles" && clickedOption !== menuOpen) { // Save puzzle state when leaving Puzzles menu
			savePuzzleState(boardRef.current?.getPuzzleState())
		}
		setMenuOpen(clickedOption)

		switch (clickedOption) {
			case "OwnPuzzles":
				setShowBottomBar(true)
				setShowScrollControls(false)
				setShowMoveControls(false)
				break
			case "YourMatches":
				setShowBottomBar(false)
				setShowScrollControls(false)
				setShowMoveControls(false)
				break
			case "Puzzles":
				setShowBottomBar(true)
				setShowScrollControls(true)
				setShowMoveControls(true)
				break
			case "Openings":
				setShowBottomBar(false)
				setShowScrollControls(false)
				setShowMoveControls(true)
				break
			case "DailyPuzzle":
				setShowBottomBar(true)
				setShowScrollControls(false)
				setShowMoveControls(true)
				break
			case "Profile":
				setShowBottomBar(false)
				setShowScrollControls(false)
				setShowMoveControls(false)
				break
			default:
				setShowBottomBar(false)
				setShowScrollControls(false)
				setShowMoveControls(false)
		}
	}

	const handleOwnPuzzlesClick = async () => {
		try {
			const data = await getOwnPuzzles(false) // Fetch all own puzzles

			if (data.length === 0) {
				showMessage("No puzzles yet. Generate them from your games on Your Matches page.", true)
				return
			}

			setOwnPuzzlesView("all")

			handleMenuClick("OwnPuzzles")
			setOwnPuzzles(data)
		} catch (error) {
			showMessage(error.message, true)
		}
	}

	const swipeStart = useRef(null)

	function handleTouchStart(event) {
		swipeStart.current = null

		const square = event.target.closest('[data-square]')

		if (
			event.touches.length !== 1 ||
			(event.target.closest('.chessboard-container') &&
				(!square || square.querySelector('[data-piece]')))
		) {
			return
		}

		const { clientX, clientY } = event.touches[0]
		swipeStart.current = { clientX, clientY }
	}

	function handleTouchEnd(event) {
		const start = swipeStart.current
		swipeStart.current = null
		if (!start) return

		const touch = event.changedTouches[0]
		const dx = touch.clientX - start.clientX
		const dy = touch.clientY - start.clientY

		if (Math.abs(dy) < 50 || Math.abs(dy) <= Math.abs(dx)) return

		if (dy < 0) {
			goNext()
		} else {
			goPrev()
		}
	}

	const handleUnfinishedPuzzlesClick = async () => {
		if (ownPuzzlesView === "unfinished") {
			return
		}

		try {
			const data = await getOwnPuzzles(true) // get unsolved puzzles only

			if (data.length === 0) {
				showMessage("No unfinished puzzles. Generate more puzzles from your games on the Your Matches page.", true)
				return
			}

			setOwnPuzzlesView("unfinished")
			setOwnPuzzles(data)
		} catch (error) {
			showMessage(error.message, true)
		}
	}


	const handleShowAllOwnPuzzlesClick = async () => {
		if (ownPuzzlesView === "all") {
			return
		}

		try {
			const data = await getOwnPuzzles(false) // get all own puzzles
			setOwnPuzzlesView("all")
			setOwnPuzzles(data)
		} catch (error) {
			showMessage(error.message, true)
		}
	}


	return (
		<div className="chess-reels">
			<div className="top-bar">
				<Dropdown.Menu show>
					<Dropdown.Item active={menuOpen === "YourMatches"} onClick={() => handleMenuClick("YourMatches")}>Your Matches</Dropdown.Item>
					<Dropdown.Item active={menuOpen === "Puzzles"} onClick={() => handleMenuClick("Puzzles")}>Puzzles</Dropdown.Item>
					<Dropdown.Item active={menuOpen === "Openings"} onClick={() => handleMenuClick("Openings")}>Openings</Dropdown.Item>
					<Dropdown.Item active={menuOpen === "DailyPuzzle"} onClick={() => handleMenuClick("DailyPuzzle")}>Daily Puzzle</Dropdown.Item>
				</Dropdown.Menu>
				<button onClick={() => handleMenuClick("Profile")} className="profile-btn" aria-label="Profile">👤</button>
			</div>

			<div className="content-row">

				{menuOpen === "OwnPuzzles" && <div className="own-puzzles-buttons">
					<button onClick={handleUnfinishedPuzzlesClick} className="unfinished-puzzles-btn">Unfinished Puzzles</button>
					<button onClick={handleShowAllOwnPuzzlesClick} className="all-own-puzzles-btn">All Own Puzzles</button>
				</div>}

				{menuOpen === "Puzzles" && <div className="filter-buttons">
					<button onClick={() => setPressedPref(!pressedPref)} className="pref-btn"> 三  Filters </button>
					{pressedPref === true && <Preferences user_id={user_id} difficulty={difficulty}
						color={color} setDifficulty={setDifficulty} setColor={setColor}
						failed={failed} setFailed={setFailed} theme={theme} setTheme={setTheme} opening={opening} setOpening={setOpening} showMessage={showMessage} puzzleQueue={puzzleQueue}/>}
					<button onClick={handleOwnPuzzlesClick} className="own-puzzles-btn">Your Puzzles</button>
				</div>}

				{isPuzzlesMenu ? (
					<div className="reels-container" onWheel={handleWheel} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} >
						<div
							className={`reels-slides${transition ? " reels-slides-animated" : ""}`}
							style={{ transform: `translateY(-${slideIndex * 100}%)` }}
							onTransitionEnd={handleTrackTransitionEnd}
						>
							<div className="reels-slide">
								{previousPuzzle ? (<PuzzleBoard key={previousPuzzle.fen} puzzle={previousPuzzle} preview={true}/>)
									: (<p>Loading puzzle...</p>)}
							</div>
							<div className="reels-slide">
								{currentPuzzle ? (<PuzzleBoard key={currentPuzzle.fen} ref={boardRef} puzzle={currentPuzzle} preview={false} onEnded={handleEnded} streak={streak} playerRating={playerRating} onCleared={puzzle => setClearedFen(puzzle.fen)} onPuzzleResultChange={setPuzzleResult}/>)
									: (<p>Loading puzzle...</p>)}
							</div>
							<div className="reels-slide">
								{nextPuzzle ? (<PuzzleBoard key={nextPuzzle.fen} puzzle={nextPuzzle} preview={true}/>)
									: (<p>Loading puzzle...</p>)}
							</div>
						</div>
					</div>
				) : (
					<div className={`other-content${menuOpen === "DailyPuzzle" || menuOpen === "Openings" ? " no-reels-content" : ""}`}>
						{menuOpen === "DailyPuzzle" && (currentPuzzle ? <PuzzleBoard key={currentPuzzle.fen} ref={boardRef} puzzle={currentPuzzle} onEnded={handleEnded} streak={streak} playerRating={playerRating} onPuzzleResultChange={setPuzzleResult} /> : <p>Loading puzzle...</p>)}
						{menuOpen === "Openings" && (
							<ChessBoard
								ref={boardRef}
								showEvalBar={true}
								evalScore={0}
								mateIn={null}
							/>
						)}
						{menuOpen === "YourMatches" && <Matches showMessage={showMessage}/>}
						{menuOpen === "Profile" && <Profile showMessage={showMessage} handleLogout={handleLogout} handleMenuClick={handleMenuClick} puzzleQueue={puzzleQueue}/>}
						{menuOpen === "OwnPuzzles" && <OwnPuzzles key={ownPuzzlesView} boardRef={boardRef} ownPuzzles={ownPuzzles} viewState={ownPuzzlesView}></OwnPuzzles>}
					</div>
				)}

				{isPuzzlesMenu && puzzleCleared && commentsOpen && (
					<aside className="comments-panel">
						<Comments puzzleId={currentPuzzle.puzzle?.id ?? currentPuzzle.id}/>
					</aside>
				)}

				{isPuzzlesMenu && puzzleCleared && showFriendBar && (
					<aside className="friends-panel">
						<FriendBar user_id={user_id} puzzle_id={currentPuzzle.puzzle?.id ?? currentPuzzle.id} showMessage={showMessage} username={username}/>
					</aside>
				)}

				{showScrollControls && <div className="scroll-controls">
					<button onClick={() => goPrev()} aria-label="Previous puzzle">▲</button>
					<button onClick={() => goNext()} aria-label="Next puzzle">▼</button>
				</div>}
			</div>

			<div className="bottom-bar">
				{showBottomBar &&
				<div className="action-buttons">
					{(isPuzzlesMenu || menuOpen === "DailyPuzzle") && currentPuzzle && (puzzleSolved || puzzleFailed) && (
						<button className="puzzle-replay-btn" data-failed={puzzleFailed} onClick={() => boardRef.current?.handleRetry()}>
							{puzzleSolved ? '↻ Again' : '↻ Retry'}
						</button>
					)}
					{(!puzzleSolved || menuOpen === "OwnPuzzles") && (
						<>
							<button onClick={() => boardRef.current?.giveHint()} className="hint-btn">💡 Hint</button>
							<button onClick={() => boardRef.current?.giveSolution()} className="solution-btn">Solution</button>
						</>
					)}
					{isPuzzlesMenu && puzzleCleared && puzzleSolved && (
						<>
							<button onClick={() => setCommentsFen(commentsOpen ? null : currentPuzzle.fen)} className="comments-btn">Comments 💬</button>
							<button onClick={handleFriendPress} className="friends-btn">Share ✉️</button>
						</>
					)}
				</div>}

				{showMoveControls &&
				<div className="step-controls">
					<button onClick={() => boardRef?.current?.moveBack()} aria-label="Previous move">◀</button>
					<button onClick={() => boardRef?.current?.moveForward()} aria-label="Next move">▶</button>
				</div>}
			</div>
		</div>
	)
}

export default ChessReels
