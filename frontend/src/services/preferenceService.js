const prefChange = async (preferences) => {
	const response = await fetch(`/api/user/preferences`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(preferences),
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(`Saving preferences failed: ${data.error}`)
	}

	return data
}

const getInitialPreferences = async (user_id) => {
	const response = await fetch(`/api/user/preferences/${user_id}`, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",},
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error("Failed to fetch preferences")
	}

	return {
		color: data.color,
		difficulty: data.difficulty,
		failed: data.failed,
		theme: data.theme,
		opening: data.opening,
	}
}

export { prefChange, getInitialPreferences }