// Change wanted preference settings
const prefChange = async preferences => {

	//console.log('user id is service',preferences.user_id)
	//console.log('color is service', preferences.color)
	//console.log('difficulty is service', preferences.difficulty)
	//console.log('failed service', preferences.failed)
	// console.log('theme service', preferences.theme)
	// console.log('opening service', preferences.opening)

	const response = await fetch(`/api/user/preferences`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(preferences),
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(`Saving prefences failed: ${data.error}`)
	}

	return data
}

const getInitialPreferences = async (user_id) => {
	const response = await fetch(`/api/user/preferences/${user_id}`)

	const data = response.json()
	//console.log("jason:", data)

	if (!response.ok) {
		throw new Error("Failed to fetch preferences")
	}

	return {
		color : data.color,
		difficulty : data.difficulty,
		failed : data.failed,
		theme : data.theme,
	}
}

export {prefChange, getInitialPreferences}