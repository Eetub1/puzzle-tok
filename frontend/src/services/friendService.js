import { getToken, isTokenValid } from "./authService"

const searchUsers = async query => {
	const response = await fetch(`/api/friends/search?query=${encodeURIComponent(query)}`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't find users based on query: ${data.error}`)
	}
	return data
}

// Addressee means to whom the friend invitation is sent to
const sendFriendRequest = async addressee => {
	const response = await fetch(`/api/friends/invitation`, {
		method: "POST",
		body: JSON.stringify({ addressee }),
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't send friend request: ${data.error}`)
	}
	return data
}


const cancelInvite = async addressee => {
	const response = await fetch(`/api/friends/invitation/${addressee}`, {
		method: "DELETE",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't cancel friend request: ${data.error}`)
	}
	return data
}

const removeFriend = async friendId => {
	const response = await fetch(`/api/friends/${friendId}`, {
		method: "DELETE",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't remove friend: ${data.error}`)
	}
	return data
}


const getReceivedInvites = async () => {
	const response = await fetch(`/api/friends/invitation`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't fetch received friend requests: ${data.error}`)
	}
	return data
}


const getFriends = async () => {
	const response = await fetch(`/api/friends`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't fetch friends: ${data.error}`)
	}
	return data
}


const acceptFriendInvite = async requester => {
	const response = await fetch(`/api/friends/invitation/accept`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}` },
		body: JSON.stringify({ requester })
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't accept friend request: ${data.error}`)
	}
	return data
}


const declineFriendInvite = async requester => {
	const response = await fetch(`/api/friends/invitation/decline`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}` },
		body: JSON.stringify({ requester })
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't decline friend request: ${data.error}`)
	}
	return data
}

const sendFriendPuzzle = async details => {

	const response = await fetch(`/api/friends/send_puzzles`, {
		method: "POST",
		headers: { "Content-Type": "application/json",
			"Authorization": `Bearer ${getToken()}`
		},
		body: JSON.stringify(details),
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(`${data.error}`)
	}

	return data
}

const getFriendPuzzlesReceived = async () => {
	const response = await fetch(`/api/friends/get_puzzles_received`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't fetch friends: ${data.error}`)
	}
	return data
}

const getFriendPuzzlesSent = async () => {
	const response = await fetch(`/api/friends/get_puzzles_sent`, {
		method: "GET",
		headers: {
			"Authorization": `Bearer ${getToken()}` }
	})
	const data = await response.json()

	isTokenValid(response.status)

	if (!response.ok) {
		throw new Error(`Couldn't fetch friends: ${data.error}`)
	}
	return data
}

export {
	searchUsers,
	sendFriendRequest,
	cancelInvite,
	getReceivedInvites,
	getFriends,
	acceptFriendInvite,
	declineFriendInvite,
	removeFriend,
	sendFriendPuzzle,
	getFriendPuzzlesReceived,
	getFriendPuzzlesSent
}