import { useState, useEffect } from "react"
import { getFriends, sendFriendPuzzle } from "../services/friendService.js"
import { Button } from "react-bootstrap"
import "./css/Comments.css"

const FriendBar = ({ user_id, puzzle_id, showMessage, username }) => {
	const [friends, setFriends] = useState([])

	const handleSendPuzzle = async (friend_id, friend_username) => {

		try {
			const data = await sendFriendPuzzle({puzzle_id, user_id, friend_id, friend_username, username})
			//console.log('friendbar jsx data!:', data)
			showMessage('Puzzle sent successfully!')
		} catch (error) {
			showMessage(error.message)
		}
	}

	useEffect(() => {
		const fetchFriendData = async () => {
			try {
				const friends_db = await getFriends()
				setFriends(friends_db)
			} catch (error) {
				showMessage(error.message, true)
			}
		}
		fetchFriendData()
	},[showMessage]) //Maybe shouldn't be here but eslint

	return (
		<div className="send-to-friends-bar">
			<h3 className="friends-title">Friends ({friends.length})</h3>

			{friends.length > 0 ?
				friends.map(friend => (
					<div className="friend-row" key={friend.id}> {friend.username}
						<Button onClick={() => handleSendPuzzle(friend.id, friend.username)} className="send-button">Send</Button>
					</div>
				)) :
				<div>No friends yet :(</div>}

		</div>
	)
}

export default FriendBar