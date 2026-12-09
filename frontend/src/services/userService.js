import { getToken, isTokenValid } from "./authService"

const updateUserChessAccounts = async usernames => {
	const response = await fetch(`/api/user/chess-accounts`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}` },
		body: JSON.stringify({ usernames }),
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Update failed: ${data.error}`)
	}

	return data
}


const getUserProfile = async () => {
	const response = await fetch(`/api/user/profile`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't get profile: ${data.error}`)
	}

	return data
}


const getUserGames = async (limit = 10) => {
	const response = await fetch(`/api/user/games?limit=${limit}`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't get user games: ${data.error}`)
	}

	return data
}

const getStreak = async () => {
	const response = await fetch(`/api/user/streak`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't get streak: ${data.error}`)
	}

	return data.streak
}


const resendEmailVerification = async () => {
	const response = await fetch("/api/user/resend-verification", {
		method: "POST",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Email resend failed: ${data.error}`)
	}

	return data
}

const getComments = async puzzleId => {
	const response = await fetch(`/api/user/comments/${encodeURIComponent(puzzleId)}`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(`Couldn't get comments: ${data.error}`)
	}

	return data
}


const postComment = async (puzzleId, body) => {
	const response = await fetch(`/api/user/comments`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}` },
		body: JSON.stringify({ puzzleId, body }),
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(`Couldn't post comment: ${data.error}`)
	}

	return data
}


const deleteComment = async commentId => {
	const response = await fetch(`/api/user/comments/${commentId}`, {
		method: "DELETE",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})

	if (!response.ok) {
		const data = await response.json()
		throw new Error(`Couldn't delete comment: ${data.error}`)
	}
}


const getAnalyzedGames = async () => {
	const response = await fetch("/api/user/analyzed-games", {
		headers: { "Authorization": `Bearer ${getToken()}` },
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't get analyzed games: ${data.error}`)
	}

	return data
}


const saveOwnPuzzles = async (puzzles, analyzedGames) => {
	const response = await fetch("/api/user/own-puzzles", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}`,
		},
		body: JSON.stringify({ puzzles, analyzedGames }),
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't save puzzles: ${data.error}`)
	}

	return data
}


// If onlyUnsolved is false, fetch all own puzzles. Else fetch unsolved puzzles only
const getOwnPuzzles = async (onlyUnsolved = false) => {
	const response = await fetch(`/api/user/own-puzzles?onlyUnsolved=${onlyUnsolved}`, {
		method: "GET",
		headers: {"Authorization": `Bearer ${getToken()}`,},
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't fetch own puzzles: ${data.error}`)
	}

	return data
}


const markOwnPuzzleSolved = async puzzleId => {
	const response = await fetch(`/api/user/own-puzzles/${puzzleId}/solved`, {
		method: "POST",
		headers: { "Authorization": `Bearer ${getToken()}` },
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't save the puzzle as solved: ${data.error}`)
	}

	return data
}


export {
	updateUserChessAccounts,
	getUserProfile,
	getUserGames,
	getStreak,
	resendEmailVerification,
	getComments,
	postComment,
	deleteComment,
	saveOwnPuzzles,
	getAnalyzedGames,
	getOwnPuzzles,
	markOwnPuzzleSolved,
}