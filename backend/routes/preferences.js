import express, { json } from "express"
import pool from "../db/db.js"
const prefRouter = express.Router()

const updatePreferences = async (user_id, color, difficulty, failed, theme, opening) => {

    const check = await pool.query(`SELECT * FROM preferences WHERE user_id = $1`, [user_id])
    console.log('check:', check.rows)

    if (check.rowCount === 0) {
        const insert_res = await pool.query(`
            INSERT INTO preferences (user_id, color, difficulty, failed, theme, opening)
            VALUES ($1, $2, $3, $4, $5, $6)`,
            [user_id,color, difficulty, failed, theme, opening])

            console.log('insert_res:', insert_res)
    } else {
        const update_res = await pool.query(
            `UPDATE preferences SET color=$2, difficulty=$3, failed=$4, theme=$5, opening=$6  WHERE user_id=$1 `,
            [user_id,color, difficulty, failed, theme, opening],
        )
        console.log('update_res:', update_res)
    }
}

prefRouter.get("/:id", async (req, res) => {
    const user_id = req.params.id
    
    const z = await pool.query(`SELECT * FROM preferences WHERE user_id = $1`, [user_id])

    if (z.rowCount === 0) {
        return res.status(404).json({ error: "Preferences of this user not found" })
    }

    res.status(200).json(JSON.stringify(z.rows[0]))
})

prefRouter.post("/", (req, res) => {
    console.log('post body:',req.body)
    const { user_id, color, difficulty, failed, theme, opening } = req.body ?? {}

    console.log('changed preferences for id',user_id, "color:", color, "failed", failed, "theme",theme, "opening", opening)
    updatePreferences(user_id, color, difficulty, failed, theme, opening)

    return res.status(201).json({ color: color, difficulty: difficulty, failed: failed, theme: theme, opening: opening})
})

export default prefRouter
