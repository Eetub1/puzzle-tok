import { useState, useEffect } from "react"
import {getInitialPreferences} from "../services/preferenceService"

const usePreference = (user_id) => {
	const [difficulty, setDifficulty] = useState("")
	const [color, setColor] = useState("")
	const [failed, setFailed] = useState("")
	const [theme, setTheme] = useState("")
	const [opening, setOpening] = useState("")

	// Fetch initial preferences when site opens
	useEffect(() => {

		const fetch_prefs = async () => {
			try {
				console.log('color',color)

				const init_prefs = await getInitialPreferences(user_id)
				setColor(init_prefs.color)
				setDifficulty(init_prefs.difficulty)
				setFailed(init_prefs.failed)
				setTheme(init_prefs.theme)
				setOpening(init_prefs.opening)
				console.log('init prefs here: ',init_prefs)
			} catch (error) {
				setColor('both')
				setDifficulty('normal')
				setFailed('normal')
				setTheme('')
				setOpening('')
				console.log(error.message)
			}
		}
		fetch_prefs()
	},[])

	return {
		difficulty,
		color,
		failed,
		theme,
		opening,
		setTheme,
		setDifficulty,
		setColor,
		setFailed,
		setOpening
	}

}

export {usePreference}