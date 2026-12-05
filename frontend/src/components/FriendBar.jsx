import { useState, useEffect } from "react"
import { getFriends } from "../services/friendService.js"
import { Button } from "react-bootstrap"

const FriendBar = ({ puzzle_id, showMessage }) => {
	const [friends, setFriends] = useState([])

	const handleSendPuzzle = () => {
		try {
			showMessage('Puzzle sent successfully!')
		} catch (error) {
			showMessage(error.message, true)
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
	},[showMessage])

	return (
		<div>
			<h3 className="friends-title">Friends ({friends.length})</h3>

			{friends.length > 0 ?
				friends.map(friend => (
					<div className="friend-row" key={friend.id}> {friend.username}
						<Button onClick={handleSendPuzzle} className="send-button">Send</Button>
					</div>
				)) :
				<div>No friends yet :(</div>}

		</div>
	)
}

export default FriendBar