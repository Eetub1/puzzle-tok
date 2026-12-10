import express from "express"
import pool from "../db/db.js"
import { authenticateToken } from "../middleware/auth.js"
import { getLichessGames, getChessComGames } from "../utils/games.js"
import { sendVerificationEmail } from "../utils/mail.js"
import { saveFailedPuzzle, getFailedPuzzle, removeFailedPuzzle } from "../controllers/failedPuzzleController.js"
import { getComments, addComment, removeComment } from "../controllers/commentController.js"
import { savePuzzleAttempt } from "../controllers/puzzleAttemptsController.js"

const userRouter = express.Router()

const MAX_GAMES_PER_SITE = 50

userRouter.use(authenticateToken)

userRouter.post("/failed", saveFailedPuzzle)
userRouter.get("/failed", getFailedPuzzle)
userRouter.delete("/failed/:puzzleId", removeFailedPuzzle)

userRouter.get("/comments/:puzzleId", getComments)
userRouter.post("/comments", addComment)
userRouter.delete("/comments/:commentId", removeComment)
userRouter.post("/puzzle-attempts", savePuzzleAttempt)


userRouter.post("/chess-accounts", async (req, res) => {
    const { usernames } = req.body ?? {}

    if (typeof usernames !== "object" || usernames === null) {
        return res.status(400).json({ error: "Usernames must be an object" })
    }

    const { lichess, chessCom } = usernames // one of these is allowed to be empty string

    if (typeof lichess !== "string" || typeof chessCom !== "string") {
        return res.status(400).json({ error: "Lichess and Chess.com usernames must be strings" })
    }

    if (lichess === "" && chessCom === "") {
        return res.status(400).json({ error: "At least one of Lichess or Chess.com username must be provided" })
    }

    try {
        const result = await pool.query(
            `UPDATE users 
             SET lichess_username = $1, 
             chesscom_username = $2 
             WHERE id = $3
             RETURNING lichess_username, chesscom_username`,
            [lichess, chessCom, req.user.id],
        )
        const accounts = result.rows[0]

        if (!accounts) {
            return res.status(404).json({ error: "User not found" })
        }

        return res.json({
            lichess: accounts.lichess_username,
            chessCom: accounts.chesscom_username,
        })
    } catch (error) {
        console.error("Error updating chess accounts:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.get("/profile", async (req, res) => {
    const user = req.user // The user is set into the req object in the middleware

    try {
        const result = await pool.query(`
            SELECT email, email_verified_at, username, lichess_username, chesscom_username
            FROM users
            WHERE id = $1`, 
            [user.id]
        )
        const profile = result.rows[0]
        
        if (!profile) {
            return res.status(404).json({ error: "User not found" })
        }

        const result2 = await pool.query(`
            SELECT COUNT(*) AS total_attempts,
                SUM(CASE WHEN success THEN 1 ELSE 0 END) AS successful_attempts
            FROM puzzle_attempts
            WHERE user_id = $1`, 
            [user.id]
            
        )
        const puzzleStats = result2.rows[0]

        const result3 = await pool.query(`
            SELECT COUNT(*) AS total_attempts,
                SUM(CASE WHEN success THEN 0 ELSE 1 END) AS failed_attempts
            FROM puzzle_attempts
            WHERE user_id = $1`, 
            [user.id]
        )
        const failedAttempts = result3.rows[0]

        const result4 = await pool.query(`
            SELECT COUNT(DISTINCT solved.puzzle_id) AS solved_failed_attempts
            FROM puzzle_attempts AS solved
            WHERE solved.user_id = $1
                AND solved.success = TRUE
                AND EXISTS (
                    SELECT 1
                    FROM puzzle_attempts AS failed
                    WHERE failed.user_id = solved.user_id
                        AND failed.puzzle_id = solved.puzzle_id
                        AND failed.success = FALSE
                        AND (failed.created_at, failed.id) < (solved.created_at, solved.id)
                )`,
            [user.id]
        )
        const solvedFailedAttempts = result4.rows[0]

        const result5 = await pool.query(`
            SELECT puzzle_rating AS best_rating
            FROM puzzle_attempts
            WHERE user_id = $1 AND success = TRUE
            ORDER BY puzzle_rating DESC
            LIMIT 1`,
            [user.id]
        )
        const bestSolvedRating = result5.rows[0]
        
        const result6 = await pool.query(`
            SELECT success
            FROM puzzle_attempts
            WHERE user_id = $1
            ORDER BY created_at, id`,
            [user.id]
        )
        
        let longestStreak = 0
        let currentStreak = 0

        for (const attempt of result6.rows) {
            if (attempt.success) {
                currentStreak++
                if (currentStreak > longestStreak) {
                    longestStreak = currentStreak
                }   
            } else {
                currentStreak = 0
            }
        }

        const playerRating = await pool.query(
            `SELECT puzzle_rating FROM users WHERE id = $1`,
            [user.id]
        )

        return res.json({
            email: profile.email,
            emailVerified: profile.email_verified_at !== null,
            username: profile.username,
            lichess: profile.lichess_username,
            chessCom: profile.chesscom_username,
            
            puzzleStats: {
                totalSolved: puzzleStats.successful_attempts,
                failedAttempts: failedAttempts.failed_attempts,
                solvedFailedAttempts: solvedFailedAttempts.solved_failed_attempts,
                bestSolvedRating: bestSolvedRating?.best_rating ?? 0,
                longestStreak: longestStreak,
                playerRating: playerRating.rows[0]?.puzzle_rating ?? 0,
            },
        })
    } catch (error) {
        console.log("Error retrieving user profile:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.get("/games", async (req, res) => {
    const user = req.user
    let limit = parseInt(req.query.limit) || 10 // Default limit is 10
    if (limit > MAX_GAMES_PER_SITE) limit = MAX_GAMES_PER_SITE
    if (limit < 1) limit = 1

    try {
        const result = await pool.query(`
            SELECT lichess_username, chesscom_username
            FROM users
            WHERE id = $1`, 
            [user.id]
        )
        const accounts = result.rows[0]

        if (!accounts) {
            return res.status(404).json({ error: "User not found" })
        }

        // rename variables
        const { lichess_username: lichessUsername, chesscom_username: chessComUsername } = accounts

        const games = []

        if (lichessUsername) {
            try {
                const lichessGames = await getLichessGames(lichessUsername, limit)
                games.push(...lichessGames)
            } catch (error) {
                return res.status(502).json({ error: error.message })
            }
        }

        if (chessComUsername) {
            try {
                const chessComGames = await getChessComGames(chessComUsername, limit)
                games.push(...chessComGames)
            } catch (error) {
                return res.status(502).json({ error: error.message })
            }
        }

        return res.json(games)
    } catch (error) {
        console.error("Error retrieving user games:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})

userRouter.get("/streak", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT COUNT(*)::int AS streak
             FROM puzzle_attempts AS attempt
             WHERE attempt.user_id = $1 AND attempt.success = true
               AND NOT EXISTS (
                   SELECT 1 FROM puzzle_attempts AS failure
                   WHERE failure.user_id = $1 AND failure.success = false
                     AND (failure.created_at, failure.id) > (attempt.created_at, attempt.id)
               )`,
            [req.user.id],
        )
        return res.json({ streak: result.rows[0].streak })
    } catch (error) {
        console.error("Error retrieving streak:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})

userRouter.post("/resend-verification", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, email, username, email_verified_at
             FROM users
             WHERE id = $1`,
            [req.user.id],
        )
        const userRow = result.rows[0]

        if (!userRow) {
            return res.status(404).json({ error: "User not found" })
        }

        if (userRow.email_verified_at !== null) {
            return res.status(400).json({ error: "Email is already verified" })
        }

        await sendVerificationEmail(userRow)

        return res.json({ message: "Verification email sent" })
    } catch (error) {
        console.error("Error while trying to resend email verification link:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.get("/own-puzzles", async (req, res) => {
    const userId = req.user.id
    const onlyUnsolved = req.query.onlyUnsolved === "true"

    try {
        let result

        if (!onlyUnsolved) { // fetch all own puzzles
            result = await pool.query(`
                SELECT *
                FROM own_puzzles
                WHERE user_id = $1`,
                [userId]
            )
        } else {
            result = await pool.query(`
                SELECT *
                FROM own_puzzles
                WHERE user_id = $1
                AND solved = false
                ORDER BY created_at DESC`,
                [userId]
            )
        }

        return res.json(result.rows.map(row => ({
            id: row.id,
            fen: row.fen,
            lastMove: row.last_move,
            moves: row.best_move,
            playedMove: row.played_move,
            gameId: row.game_id,
            source: row.source,
            createdAt: row.created_at,
        })))
    } catch (error) {
        console.error("Error while trying to fetch own puzzles:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.post("/own-puzzles", async (req, res) => {
    const { puzzles, analyzedGames } = req.body ?? {}

    if (!Array.isArray(analyzedGames)) {
        return res.status(400).json({ error: "Analyzed games must be arrays" })
    }

    if (!Array.isArray(puzzles)) {
        return res.status(400).json({ error: "Puzzles must be arrays" })
    }

    try {
        for (const puzzle of puzzles) {
            await pool.query(
                `INSERT INTO own_puzzles (user_id, source, game_id, move_count, fen, last_move, best_move, played_move)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 ON CONFLICT DO NOTHING`, // if there already exists a puzzle from same game and moveCount, dont raise error
                [req.user.id, puzzle.source, puzzle.gameId, puzzle.moveCount, puzzle.fen, puzzle.lastMove, puzzle.bestMove, puzzle.playedMove],
            )
        }

        for (const game of analyzedGames) {
            await pool.query(`
                INSERT INTO analyzed_games (user_id, source, game_id)
                VALUES ($1, $2, $3)
                ON CONFLICT DO NOTHING`,
                [req.user.id, game.source, game.gameId],
            )
        }

        return res.json({ message: "Puzzles added to the database. You can find these puzzles on the puzzles page" })
    } catch (error) {
        console.error("Error while trying to add own puzzles to database:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.post("/own-puzzles/:id/solved", async (req, res) => {
    const userId = req.user.id
    const puzzleId = req.params.id

    try {
        const result = await pool.query(
            `UPDATE own_puzzles
             SET solved = true
             WHERE id = $1 AND user_id = $2`,
            [puzzleId, userId],
        )

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Puzzle not found" })
        }

        return res.json({ message: "Puzzle marked as solved" })
    } catch (error) {
        console.error("Error marking own puzzle as solved:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})


userRouter.get("/analyzed-games", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT source, game_id
             FROM analyzed_games
             WHERE user_id = $1`,
            [req.user.id],
        )

        const games = result.rows.map(row => ({
            source: row.source,
            gameId: row.game_id,
        }))

        return res.json(games)
    } catch (error) {
        console.error("Error retrieving analyzed games:", error)
        return res.status(500).json({ error: "Internal server error" })
    }
})

export default userRouter